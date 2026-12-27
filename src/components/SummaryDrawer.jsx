import { useEffect, useState, useRef, useCallback } from 'react';
import { ExternalLink, X, StickyNote } from 'lucide-react';

function DrawerSkeleton() {
  return (
    <div className="summary-skeleton">
      <div className="summary-skeleton-line summary-skeleton-title" />
      <div className="summary-skeleton-line" />
      <div className="summary-skeleton-line summary-skeleton-wide" />
      <div className="summary-skeleton-block" />
      <div className="summary-skeleton-line" />
      <div className="summary-skeleton-line summary-skeleton-wide" />
      <div className="summary-skeleton-tags">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export default function SummaryDrawer({
  isOpen,
  card,
  summaryState,
  onClose,
  onRetry,
  onNoteUpdate,
}) {
  const [noteText, setNoteText] = useState('');
  const textareaRef = useRef(null);
  const lastSavedRef = useRef('');

  const isNoteMode = card?.type === 'note';
  const isIdeaMode = card?.type === 'idea';

  // Sync textarea when the card changes
  useEffect(() => {
    if (isNoteMode && card) {
      const text = card.description || '';
      setNoteText(text);
      lastSavedRef.current = text;
    }
  }, [isNoteMode, card?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-focus textarea when drawer opens for a note
  useEffect(() => {
    if (isOpen && isNoteMode && textareaRef.current) {
      // Slight delay so the drawer slide animation doesn't interfere
      const timer = setTimeout(() => textareaRef.current?.focus(), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isNoteMode]);

  const saveNote = useCallback(() => {
    if (!card || !isNoteMode || !onNoteUpdate) return;
    if (noteText === lastSavedRef.current) return; // No changes

    // Extract title from first line
    const lines = noteText.split('\n');
    const title = lines[0]?.trim() || 'Untitled Note';

    onNoteUpdate(card.id, {
      description: noteText,
      title,
    });
    lastSavedRef.current = noteText;
  }, [card, isNoteMode, noteText, onNoteUpdate]);

  // Escape key to close
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        // Save before closing if note changed
        if (isNoteMode) saveNote();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, isNoteMode, saveNote]);

  // Save on blur of textarea
  const handleBlur = useCallback(() => {
    saveNote();
  }, [saveNote]);

  // Save when drawer closes
  const handleClose = useCallback(() => {
    if (isNoteMode) saveNote();
    onClose();
  }, [isNoteMode, saveNote, onClose]);

  const summary = summaryState?.data;

  return (
    <>
      <div
        className={`summary-overlay ${isOpen ? 'open' : ''}`}
        onClick={handleClose}
      />
      <aside className={`summary-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
        <div className="summary-drawer-header">
          <h3>{isNoteMode ? 'Edit Note' : isIdeaMode ? 'AI Idea' : 'Deep Summary'}</h3>
          <button type="button" className="summary-close-btn" onClick={handleClose}>
            <X size={16} />
          </button>
        </div>

        {/* ===== NOTE EDITOR MODE ===== */}
        {isNoteMode && card && (
          <>
            <div className="note-editor">
              <textarea
                ref={textareaRef}
                className="note-editor-textarea"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                onBlur={handleBlur}
                placeholder="Start writing your note...&#10;&#10;First line becomes the title.&#10;Supports **bold**, *italic*, `code`, and - lists."
              />
              <div className="note-editor-hint">
                Markdown: <strong>**bold**</strong> · <em>*italic*</em> · <code>`code`</code> · - lists
              </div>
            </div>

            {/* Tags (if auto-tagged) */}
            {card.tags?.length > 0 && !card.isTagging && (
              <div className="summary-content">
                <div className="summary-section">
                  <h4>AI Tags</h4>
                  <div className="summary-tags">
                    {card.tags.map((tag, idx) => (
                      <span key={`${tag}-${idx}`} className="summary-tag">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            )}
            {card.isTagging && (
              <div className="summary-content">
                <div className="summary-section">
                  <h4>AI Tags</h4>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Generating tags...</p>
                </div>
              </div>
            )}

            {/* AI Summary for long notes (if available) */}
            {typeof card.summary === 'object' && card.summary?.keyPoints?.length > 0 && (
              <div className="summary-content" style={{ paddingTop: 0 }}>
                <div className="note-editor-divider" />
                <div className="summary-section">
                  <h4>AI Summary</h4>
                  <p className="summary-paragraph">{card.summary.summary}</p>
                </div>
                <div className="summary-section">
                  <h4>Key Points</h4>
                  <ul>
                    {card.summary.keyPoints.map((point, idx) => (
                      <li key={`${point}-${idx}`}>{point}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </>
        )}

        {/* ===== IDEA MODE ===== */}
        {isIdeaMode && (
          <div className="summary-content">
            {card.format && <span className="summary-read-time">{card.format}</span>}
            <div className="summary-card-title">{card.title}</div>
            {card.angle && (
              <div className="summary-section">
                <h4>Angle</h4>
                <p className="summary-paragraph">{card.angle}</p>
              </div>
            )}
            {card.outline?.length > 0 && (
              <div className="summary-section">
                <h4>Outline</h4>
                <ul>
                  {card.outline.map((point, idx) => (
                    <li key={`${point}-${idx}`}>{point}</li>
                  ))}
                </ul>
              </div>
            )}
            {card.tags?.length > 0 && (
              <div className="summary-section">
                <h4>Tags</h4>
                <div className="summary-tags">
                  {card.tags.map((tag, idx) => (
                    <span key={`${tag}-${idx}`} className="summary-tag">{tag}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===== SUMMARY MODE (existing behavior) ===== */}
        {!isNoteMode && !isIdeaMode && (
          <>
            {card && (
              <div className="summary-card-head">
                {card.image ? (
                  <img src={card.image} alt="" referrerPolicy="no-referrer" />
                ) : (
                  <div className="summary-card-image-fallback">No image</div>
                )}
                <div className="summary-card-title">{card.title || card.url}</div>
              </div>
            )}

            {summaryState?.status === 'loading' && <DrawerSkeleton />}

            {summaryState?.status === 'error' && (
              <div className="summary-error">
                <p>Couldn&apos;t load summary</p>
                <button type="button" onClick={onRetry}>Retry</button>
              </div>
            )}

            {summaryState?.status === 'success' && summary && (
              <div className="summary-content">
                <span className="summary-read-time">{summary.readTime || 1} min read</span>
                <p className="summary-paragraph">{summary.summary}</p>

                <div className="summary-section">
                  <h4>Key Points</h4>
                  <ul>
                    {summary.keyPoints?.map((point, idx) => (
                      <li key={`${point}-${idx}`}>{point}</li>
                    ))}
                  </ul>
                </div>

                <div className="summary-section">
                  <h4>Deep Tags</h4>
                  <div className="summary-tags">
                    {summary.deepTags?.map((tag, idx) => (
                      <span key={`${tag}-${idx}`} className="summary-tag">{tag}</span>
                    ))}
                  </div>
                </div>

                {card?.url && (
                  <a
                    href={card.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="summary-open-link"
                  >
                    <ExternalLink size={14} />
                    Open link
                  </a>
                )}
              </div>
            )}
          </>
        )}
      </aside>
    </>
  );
}
