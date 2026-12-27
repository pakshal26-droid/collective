import { useState, memo } from 'react';
import { ExternalLink, Play, Sparkles, StickyNote, X } from 'lucide-react';
import { getPlatformConfig } from '../utils/platforms';

const getDomain = (url) => {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
};

// Basic markdown → HTML (bold, italic, inline code, links)
function renderMarkdown(text) {
  if (!text) return '';
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>');
  // Wrap consecutive <li> in <ul>
  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, (list) => `<ul>${list.replace(/\n/g, '')}</ul>`);
  // Line breaks
  html = html.replace(/\n/g, '<br/>');
  return html;
}

/** Full card shown on the canvas. Position and dragging belong to React Flow. */
function Card({ data, selected }) {
  const { card, onTagUpdate, onDelete } = data;
  const [editingTag, setEditingTag] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [failedImage, setFailedImage] = useState(null);
  const platform = getPlatformConfig(card.platform);
  const PlatformIcon = platform.icon;
  const summaryText = typeof card.summary === 'string' ? card.summary : card.summary?.summary;
  const isIdea = card.type === 'idea';
  const isNote = card.type === 'note';

  const startEditTag = (idx) => {
    setEditingTag(idx);
    setEditValue(card.tags[idx]);
  };

  const saveTag = () => {
    if (editingTag !== null && editValue.trim()) {
      const newTags = [...card.tags];
      newTags[editingTag] = editValue.trim();
      onTagUpdate(card.id, newTags);
    }
    setEditingTag(null);
    setEditValue('');
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') saveTag();
    if (e.key === 'Escape') {
      setEditingTag(null);
      setEditValue('');
    }
  };

  const renderNote = () => {
    // The first line of a note is its title, so don't repeat it in the preview
    const [firstLine, ...rest] = (card.description || '').split('\n');
    const title = card.title || firstLine || 'Untitled Note';
    const preview = (firstLine.trim() === title ? rest.join('\n') : card.description || '').trim();

    return (
      <>
        <div className="card-source" style={{ color: '#0d9488' }}><StickyNote size={13} /> Note</div>
        <div className="card-title">{title}</div>
        {preview && (
          <div className="card-note-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(preview) }} />
        )}
        {!card.description && <div className="card-note-empty">Empty note — click to edit</div>}
      </>
    );
  };

  const renderIdea = () => (
    <>
      <div className="card-source" style={{ color: '#6a3fe0' }}>
        <Sparkles size={13} /> {card.format ? `${card.format} idea` : 'AI idea'}
      </div>
      <div className="card-title">{card.title}</div>
      {card.angle && <div className="card-description">{card.angle}</div>}
      {Array.isArray(card.outline) && card.outline.length > 0 && (
        <ul className="card-idea-outline">
          {card.outline.slice(0, 4).map((item, idx) => <li key={`${item}-${idx}`}>{item}</li>)}
        </ul>
      )}
    </>
  );

  const renderLink = () => {
    // For posts the text is the content; elsewhere the AI summary reads better
    const isPost = card.platform === 'X' || card.platform === 'Reddit';
    const text = isPost ? card.description || summaryText : summaryText || card.description;

    return (
      <>
        <div className="card-source">
          <PlatformIcon size={13} style={{ color: platform.color }} />
          {card.siteName || card.site_name || platform.name}
        </div>
        <div className="card-title">
          <a href={card.url} target="_blank" rel="noopener noreferrer" draggable={false}>
            {card.title || card.url}
            <ExternalLink size={11} className="card-title-icon" />
          </a>
        </div>
        {text && <div className={isPost ? 'card-post-text' : 'card-description'}>{text}</div>}
        {!isPost && card.url && <div className="card-url">{getDomain(card.url)}</div>}
      </>
    );
  };

  const renderTags = () => (
    <div className="card-tags">
      {card.isTagging ? (
        <span className="card-tag card-tag-loading">tagging...</span>
      ) : (
        card.tags?.map((tag, idx) => (
          editingTag === idx ? (
            <input
              key={idx}
              className="card-tag-editing nodrag"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onBlur={saveTag}
              onKeyDown={handleTagKeyDown}
              autoFocus
            />
          ) : (
            <span
              key={idx}
              className="card-tag"
              onDoubleClick={() => startEditTag(idx)}
              title="Double-click to edit"
            >
              {tag}
            </span>
          )
        ))
      )}
    </div>
  );

  const hasImage = !isIdea && !isNote && card.image && failedImage !== card.image;
  const hasTags = card.isTagging || card.tags?.length > 0;

  return (
    <div
      data-card-id={card.id}
      className={`card ${isIdea ? 'card-idea' : ''} ${isNote ? 'card-note' : ''} ${selected ? 'card-selected' : ''}`}
    >
      <button className="card-delete-btn nodrag" onClick={() => onDelete(card.id)} title="Delete card">
        <X size={14} />
      </button>
      {hasImage && (
        <div className="card-media">
          <img
            src={card.image}
            alt=""
            loading="lazy"
            draggable={false}
            onError={() => setFailedImage(card.image)}
            referrerPolicy="no-referrer"
          />
          {card.platform === 'YouTube' && (
            <div className="youtube-play-btn"><Play size={16} fill="white" /></div>
          )}
        </div>
      )}
      <div className="card-body">
        {isIdea ? renderIdea() : isNote ? renderNote() : renderLink()}
        {hasTags && renderTags()}
      </div>
    </div>
  );
}

export default memo(Card);
