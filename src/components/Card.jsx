import { useState, memo, useRef, useCallback } from 'react';
import { useDrag } from '../utils/useDrag';
import { getPlatformConfig } from '../utils/platforms';
import {
  ExternalLink,
  Play,
  Heart,
  MessageCircle,
  Repeat2,
  ArrowUp,
  X,
  ImageOff,
  StickyNote,
} from 'lucide-react';

function areCardPropsEqual(prev, next) {
  // Position is handled by DOM ref — skip re-render for position-only changes
  if (prev.isFaded !== next.isFaded) return false;
  if (prev.onPositionChange !== next.onPositionChange) return false;
  if (prev.onTagUpdate !== next.onTagUpdate) return false;
  if (prev.onDelete !== next.onDelete) return false;
  if (prev.onCardClick !== next.onCardClick) return false;
  if (prev.isSelected !== next.isSelected) return false;
  if (prev.dragDisabled !== next.dragDisabled) return false;
  if (prev.interactionMode !== next.interactionMode) return false;
  if (prev.overridePosition !== next.overridePosition) return false;
  if (prev.canvasZoom !== next.canvasZoom) return false;
  const pc = prev.card, nc = next.card;
  if (pc.id !== nc.id) return false;
  if (pc.title !== nc.title) return false;
  if (pc.description !== nc.description) return false;
  if (pc.image !== nc.image) return false;
  if (pc.platform !== nc.platform) return false;
  if (pc.summary !== nc.summary) return false;
  if (pc.isTagging !== nc.isTagging) return false;
  if (pc.tags !== nc.tags) return false;
  // position changes are fine — DOM is already up to date
  return true;
}

const Card = memo(function Card({
  card,
  overridePosition,
  onPositionChange,
  onTagUpdate,
  onDelete,
  onCardClick,
  isFaded,
  isSelected,
  dragDisabled,
  interactionMode,
  canvasZoom,
}) {
  const [editingTag, setEditingTag] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [imgError, setImgError] = useState(false);
  const platform = getPlatformConfig(card.platform);
  const PlatformIcon = platform.icon;
  const cardRef = useRef(null);
  const pointerDownRef = useRef({ x: 0, y: 0 });
  const cardSummaryText = typeof card.summary === 'string' ? card.summary : card.summary?.summary;

  const { handleMouseDown } = useDrag({
    initialPosition: overridePosition ?? card.position,
    onDragEnd: useCallback((pos) => onPositionChange(card.id, pos), [card.id, onPositionChange]),
    nodeRef: cardRef,
    disabled: dragDisabled,
    zoomRef: canvasZoom,
  });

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

  const getDomain = (url) => {
    try {
      return new URL(url).hostname.replace('www.', '');
    } catch {
      return url;
    }
  };

  const handleLinkClick = (e) => {
    e.stopPropagation();
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    onDelete(card.id);
  };

  const handleImgError = () => {
    setImgError(true);
  };

  const handleCardMouseDownCapture = (e) => {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleCardClick = (e) => {
    if (e.target.closest('input, button')) return;
    if (interactionMode === 'normal' && e.target.closest('a')) return;
    if (interactionMode !== 'normal' && e.target.closest('a')) {
      e.preventDefault();
      e.stopPropagation();
    }
    const dx = Math.abs(e.clientX - pointerDownRef.current.x);
    const dy = Math.abs(e.clientY - pointerDownRef.current.y);
    if (dx > 6 || dy > 6) return;
    onCardClick?.(card);
  };

  const handleCardMouseUp = (e) => {
    if (interactionMode !== 'normal') return;
    handleCardClick(e);
  };

  // Reusable image with fallback
  const CardImage = ({ className, style, showPlayBtn }) => {
    if (!card.image || imgError) {
      return (
        <div className="card-image-fallback" style={style}>
          <ImageOff size={28} />
          <span>{getDomain(card.url)}</span>
        </div>
      );
    }
    return (
      <div style={{ position: 'relative', ...style }}>
        <img
          src={card.image}
          alt=""
          className={className || 'card-image'}
          style={style}
          loading="lazy"
          onError={handleImgError}
          referrerPolicy="no-referrer"
        />
        {showPlayBtn && (
          <div className="youtube-play-btn">
            <Play size={20} fill="white" />
          </div>
        )}
      </div>
    );
  };

  // Basic markdown → HTML (bold, italic, inline code, links)
  const renderMarkdown = (text) => {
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
    html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>');
    // Line breaks
    html = html.replace(/\n/g, '<br/>');
    return html;
  };

  // Render card body based on platform
  const renderCardContent = () => {
    if (card.type === 'idea') {
      return renderIdeaCard();
    }
    if (card.type === 'note') {
      return renderNoteCard();
    }
    switch (card.platform) {
      case 'YouTube':
        return renderYouTubeCard();
      case 'X':
        return renderXCard();
      case 'Reddit':
        return renderRedditCard();
      default:
        return renderDefaultCard();
    }
  };

  const renderNoteCard = () => {
    const body = card.description || '';
    // First line = title, rest = body preview
    const lines = body.split('\n');
    const noteTitle = card.title || lines[0] || 'Untitled Note';
    const bodyPreview = lines.slice(card.title ? 0 : 1).join('\n').trim();

    return (
      <div className="card-body">
        <span className="card-note-badge"><StickyNote size={10} /> Note</span>
        <div className="card-title">{noteTitle}</div>
        {bodyPreview ? (
          <div
            className="card-note-body"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(bodyPreview) }}
          />
        ) : (
          <div className="card-note-empty">Empty note — click to edit</div>
        )}
        {renderTags()}
      </div>
    );
  };

  const renderIdeaCard = () => (
    <div className="card-body">
      <span className="card-ai-badge">AI idea</span>
      <div className="card-title">{card.title}</div>
      {card.format && <div className="card-idea-format">{card.format}</div>}
      {card.angle && <div className="card-description">{card.angle}</div>}
      {Array.isArray(card.outline) && card.outline.length > 0 && (
        <ul className="card-idea-outline">
          {card.outline.slice(0, 4).map((item, idx) => <li key={`${item}-${idx}`}>{item}</li>)}
        </ul>
      )}
      {renderTags()}
    </div>
  );

  const renderYouTubeCard = () => (
    <>
      <CardImage showPlayBtn />
      <div className="card-body">
        <div className="card-platform-row">
          <PlatformIcon className="card-platform-icon" style={{ color: platform.color }} />
          <span className="card-platform-name" style={{ color: platform.color }}>
            {card.siteName || platform.name}
          </span>
        </div>
        <div className="card-title">
          <a href={card.url} target="_blank" rel="noopener noreferrer" onClick={handleLinkClick}>
            {card.title}
          </a>
        </div>
        {cardSummaryText && <div className="card-summary">{cardSummaryText}</div>}
        {renderTags()}
      </div>
    </>
  );

  const renderXCard = () => (
    <>
      <div className="card-body">
        <div className="card-platform-row">
          <PlatformIcon className="card-platform-icon" style={{ color: platform.color }} />
          <span className="card-platform-name">{card.siteName || 'X'}</span>
          <a
            href={card.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{ marginLeft: 'auto', fontSize: 11, color: '#1d9bf0', textDecoration: 'none' }}
            onClick={handleLinkClick}
          >
            View on X
          </a>
        </div>
        <div className="card-title">
          <a href={card.url} target="_blank" rel="noopener noreferrer" onClick={handleLinkClick}>
            {card.title}
          </a>
        </div>
        {card.description && (
          <div className="card-tweet-text">{card.description}</div>
        )}
        {card.image && !imgError && (
          <img
            src={card.image}
            alt=""
            className="card-image"
            style={{ borderRadius: 8, marginBottom: 8 }}
            loading="lazy"
            onError={handleImgError}
            referrerPolicy="no-referrer"
          />
        )}
        {cardSummaryText && <div className="card-summary">{cardSummaryText}</div>}
        <div className="card-tweet-meta">
          <span><Heart size={13} /> </span>
          <span><MessageCircle size={13} /> </span>
          <span><Repeat2 size={13} /> </span>
        </div>
        {renderTags()}
      </div>
    </>
  );

  const renderRedditCard = () => (
    <>
      <div className="card-body">
        <div className="card-platform-row">
          <PlatformIcon className="card-platform-icon" style={{ color: platform.color }} />
          <span className="card-platform-name" style={{ color: platform.color }}>
            {card.siteName || 'Reddit'}
          </span>
        </div>
        <div className="card-title">
          <a href={card.url} target="_blank" rel="noopener noreferrer" onClick={handleLinkClick}>
            {card.title}
          </a>
        </div>
        {card.description && (
          <div className="card-reddit-body">{card.description}</div>
        )}
        {card.image && !imgError && (
          <img
            src={card.image}
            alt=""
            className="card-image"
            style={{ borderRadius: 8, marginBottom: 8 }}
            loading="lazy"
            onError={handleImgError}
            referrerPolicy="no-referrer"
          />
        )}
        {cardSummaryText && <div className="card-summary">{cardSummaryText}</div>}
        <div className="card-reddit-footer">
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <ArrowUp size={13} /> Upvote
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <MessageCircle size={13} /> Comments
          </span>
        </div>
        {renderTags()}
      </div>
    </>
  );

  const renderDefaultCard = () => (
    <>
      <CardImage />
      <div className="card-body">
        <div className="card-platform-row">
          <PlatformIcon className="card-platform-icon" style={{ color: platform.color }} />
          <span className="card-platform-name">{card.siteName || platform.name}</span>
        </div>
        <div className="card-title">
          <a href={card.url} target="_blank" rel="noopener noreferrer" onClick={handleLinkClick}>
            {card.title}
          </a>
        </div>
        {card.description && <div className="card-description">{card.description}</div>}
        {cardSummaryText && <div className="card-summary">{cardSummaryText}</div>}
        <div className="card-url">
          <ExternalLink size={10} />
          <a href={card.url} target="_blank" rel="noopener noreferrer" onClick={handleLinkClick}>
            {getDomain(card.url)}
          </a>
        </div>
        {renderTags()}
      </div>
    </>
  );

  const renderTags = () => (
    <div className="card-tags">
      {card.isTagging ? (
        <span className="card-tag card-tag-loading">tagging...</span>
      ) : (
        card.tags?.map((tag, idx) => (
          editingTag === idx ? (
            <input
              key={idx}
              className="card-tag-editing"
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

  return (
    <div
      ref={cardRef}
      data-card-id={card.id}
      className={`card card-${card.platform?.toLowerCase()} ${card.type === 'idea' ? 'card-idea' : ''} ${card.type === 'note' ? 'card-note' : ''} ${isFaded ? 'card-faded' : ''} ${isSelected ? 'card-selected' : ''}`}
      style={{ left: (overridePosition ?? card.position).x, top: (overridePosition ?? card.position).y }}
      onMouseDownCapture={handleCardMouseDownCapture}
      onMouseDown={handleMouseDown}
      onMouseUp={handleCardMouseUp}
      onClick={handleCardClick}
    >
      <div className="card-accent" style={{ background: card.type === 'note' ? '#14b8a6' : platform.color }} />
      <button
        className="card-delete-btn"
        onClick={handleDeleteClick}
        title="Delete card"
      >
        <X size={14} />
      </button>
      {renderCardContent()}
    </div>
  );
}, areCardPropsEqual);

export default Card;
