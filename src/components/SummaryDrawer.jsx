import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';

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
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const summary = summaryState?.data;

  return (
    <>
      <div
        className={`summary-overlay ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />
      <aside className={`summary-drawer ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen}>
        <div className="summary-drawer-header">
          <h3>Deep Summary</h3>
          <button type="button" className="summary-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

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
      </aside>
    </>
  );
}
