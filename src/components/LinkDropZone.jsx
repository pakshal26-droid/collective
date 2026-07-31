import { useState, useRef, useCallback } from 'react';
import { LinkIcon } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';

export default function LinkDropZone({ onCardAdd, onCardUpdate, authToken }) {
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const isValidUrl = (str) => {
    try {
      const url = new URL(str.startsWith('http') ? str : `https://${str}`);
      return url.hostname.includes('.');
    } catch {
      return false;
    }
  };

  const addLink = useCallback(async (rawUrl) => {
    const url = rawUrl.trim();
    if (!url || !isValidUrl(url)) {
      setError('Please enter a valid URL');
      setTimeout(() => setError(''), 2000);
      return;
    }

    const fullUrl = url.startsWith('http') ? url : `https://${url}`;
    setIsLoading(true);
    setError('');
    setInputValue('');

    try {
      // Unfurl the link
      const unfurlRes = await fetch(`${API_BASE}/api/unfurl`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({ url: fullUrl }),
      });
      const metadata = await unfurlRes.json();

      // Create card with metadata
      const card = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        ...metadata,
        tags: [],
        summary: '',
        isTagging: true,
        position: {
          x: 100 + Math.random() * 400,
          y: 100 + Math.random() * 400,
        },
        createdAt: Date.now(),
      };

      onCardAdd(card);

      // Trigger AI tagging in background
      fetch(`${API_BASE}/api/tag`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: metadata.title,
          description: metadata.description,
          url: metadata.url,
        }),
      })
        .then(res => res.json())
        .then(tagData => {
          onCardUpdate(card.id, {
            tags: tagData.tags || [],
            summary: tagData.summary || '',
            isTagging: false,
          });
        })
        .catch(() => {
          onCardUpdate(card.id, {
            isTagging: false,
          });
        });

    } catch (err) {
      console.error('Failed to add link:', err);
      setError('Failed to fetch link. Is the server running?');
      setTimeout(() => setError(''), 3000);
    } finally {
      setIsLoading(false);
    }
  }, [onCardAdd]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addLink(inputValue);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const text = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('text/uri-list');
    if (text && isValidUrl(text)) {
      addLink(text);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handlePaste = (e) => {
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && isValidUrl(pastedText)) {
      e.preventDefault();
      addLink(pastedText);
    }
  };

  return (
    <div className="drop-zone-section">
      <div
        className={`drop-zone ${isDragOver ? 'drag-over' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.focus()}
      >
        {isLoading ? (
          <div className="link-input-loading">
            <div className="spinner" />
            <span>Fetching link...</span>
          </div>
        ) : (
          <>
            <LinkIcon className="drop-zone-icon" />
            <div className="drop-zone-text">Drop area for links</div>
            <div className="drop-zone-hint">Paste a URL or drag a link here</div>
            <div className="link-input-wrapper">
              <input
                ref={inputRef}
                className="link-input"
                type="text"
                placeholder="Paste URL and press Enter"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
              />
            </div>
            {error && (
              <div style={{ fontSize: 12, color: '#ef4444', marginTop: 4 }}>{error}</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
