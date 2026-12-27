import { useReducer, useCallback, useState, useEffect, useRef, useMemo } from 'react';
import { Layers, LogOut, StickyNote } from 'lucide-react';
import Canvas from './components/Canvas';
import SearchBar from './components/SearchBar';
import LinkDropZone from './components/LinkDropZone';
import SummaryDrawer from './components/SummaryDrawer';
import CollectionList from './components/CollectionList';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import { supabase } from './utils/supabase';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3001';

function cardsReducer(state, action) {
  switch (action.type) {
    case 'LOAD':
      return action.cards;
    case 'ADD':
      return [...state, action.card];
    case 'MERGE': {
      // Merge server cards — add new ones, don't overwrite local ones
      const existingIds = new Set(state.map(c => c.id));
      const newCards = action.cards.filter(c => !existingIds.has(c.id));
      return newCards.length > 0 ? [...state, ...newCards] : state;
    }
    case 'UPDATE':
      return state.map(c => c.id === action.id ? { ...c, ...action.updates } : c);
    case 'UPDATE_POSITION':
      return state.map(c =>
        c.id === action.id ? { ...c, position: action.position } : c
      );
    case 'UPDATE_TAGS':
      return state.map(c =>
        c.id === action.id ? { ...c, tags: action.tags } : c
      );
    case 'DELETE':
      return state.filter(c => c.id !== action.id);
    default:
      return state;
  }
}

export default function App() {
  const [cards, dispatch] = useReducer(cardsReducer, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCardId, setActiveCardId] = useState(null);
  const [summaryState, setSummaryState] = useState({ status: 'idle', data: null });
  const [session, setSession] = useState(null);
  const [graphMode, setGraphMode] = useState(false);
  const [connections, setConnections] = useState([]);
  const [collections, setCollections] = useState([]);
  const [activeCollectionId, setActiveCollectionId] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const initialLoadDone = useRef(false);

  // Load cards and connections from server on mount
  useEffect(() => {
    if (!session) return;
    fetch(`${API_BASE}/api/cards`, {
      headers: { 'Authorization': `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(serverCards => {
        if (serverCards.length > 0) {
          dispatch({ type: 'LOAD', cards: serverCards });
        }
        initialLoadDone.current = true;
      })
      .catch(() => {
        initialLoadDone.current = true;
      });

    fetch(`${API_BASE}/api/connections`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(setConnections)
      .catch(() => {});

    // Load collections
    fetch(`${API_BASE}/api/collections`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setCollections(data);
      })
      .catch(() => {});
  }, [session]);

  // Poll server every 5s for new cards (from Telegram automation)
  useEffect(() => {
    if (!session) return;
    const interval = setInterval(() => {
      if (!initialLoadDone.current) return;
      fetch(`${API_BASE}/api/cards`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` },
      })
        .then(r => r.json())
        .then(serverCards => {
          dispatch({ type: 'MERGE', cards: serverCards });
        })
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [session]);

  // Auth session management
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleCardAdd = useCallback((cardInput) => {
    const card = cardInput.id
      ? { ...cardInput, collection_id: cardInput.collection_id ?? activeCollectionId }
      : {
          ...cardInput,
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          createdAt: Date.now(),
          userId: session?.user?.id,
          collection_id: cardInput.collection_id ?? activeCollectionId,
        };
    dispatch({ type: 'ADD', card });
    // Save card object to server (not save-link which re-unfurls)
    fetch(`${API_BASE}/api/cards`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(card),
    }).catch(() => {});
    return card;
  }, [session, activeCollectionId]);

  const handleCardUpdate = useCallback((id, updates) => {
    dispatch({ type: 'UPDATE', id, updates });
    // Sync to server
    fetch(`${API_BASE}/api/cards/${id}`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ ...updates, userId: session?.user?.id }),
    }).catch(() => {});
  }, [session]);

  const handleDelete = useCallback((id) => {
    dispatch({ type: 'DELETE', id });
    // Sync to server
    fetch(`${API_BASE}/api/cards/${id}`, { 
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${session.access_token}` },
    }).catch(() => {});
  }, [session]);

  const handlePositionChange = useCallback((id, position) => {
    dispatch({ type: 'UPDATE_POSITION', id, position });
    // Sync position to server
    fetch(`${API_BASE}/api/cards/${id}`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ position, userId: session?.user?.id }),
    }).catch(() => {});
  }, [session]);

  const handleTagUpdate = useCallback((id, tags) => {
    dispatch({ type: 'UPDATE_TAGS', id, tags });
    fetch(`${API_BASE}/api/cards/${id}`, {
      method: 'PATCH',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ tags, userId: session?.user?.id }),
    }).catch(() => {});
  }, [session]);

  const selectedCard = cards.find(c => c.id === activeCardId) || null;

  const requestSummary = useCallback(async (card) => {
    if (!card?.id || !card?.url) return;
    setSummaryState({ status: 'loading', data: null });

    try {
      const response = await fetch(`${API_BASE}/api/summarise`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ url: card.url, cardId: card.id }),
      });

      if (!response.ok) {
        throw new Error(`Summarise failed with status ${response.status}`);
      }

      const data = await response.json();
      setSummaryState({ status: 'success', data });
      dispatch({ type: 'UPDATE', id: card.id, updates: { summary: data } });
    } catch {
      setSummaryState({ status: 'error', data: null });
    }
  }, [session]);

  const handleCardClick = useCallback((card) => {
    setActiveCardId(card.id);
    // Notes open in edit mode and ideas show their own outline — no summary fetch needed
    if (card.type === 'note' || card.type === 'idea') {
      setSummaryState({ status: 'idle', data: null });
      return;
    }
    if (card.summary && typeof card.summary === 'object' && card.summary.keyPoints?.length > 0) {
      setSummaryState({ status: 'success', data: card.summary });
      return;
    }
    void requestSummary(card);
  }, [requestSummary]);

  const handleDrawerClose = useCallback(() => {
    setActiveCardId(null);
    setSummaryState({ status: 'idle', data: null });
  }, []);

  const handleSummaryRetry = useCallback(() => {
    if (!selectedCard) return;
    void requestSummary(selectedCard);
  }, [requestSummary, selectedCard]);

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  // ============ NOTE HANDLERS ============
  const handleNoteCreate = useCallback(() => {
    const noteId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const note = {
      id: noteId,
      type: 'note',
      title: 'Untitled Note',
      description: '',
      tags: [],
      summary: '',
      isTagging: false,
      source: 'manual',
      platform: null,
      image: null,
      url: null,
      collection_id: activeCollectionId,
      position: {
        x: 100 + Math.random() * 400,
        y: 100 + Math.random() * 400,
      },
      createdAt: Date.now(),
      userId: session?.user?.id,
    };
    dispatch({ type: 'ADD', card: note });
    // Save to server
    fetch(`${API_BASE}/api/cards`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(note),
    }).catch(() => {});
    // Open drawer in edit mode
    setActiveCardId(noteId);
    setSummaryState({ status: 'idle', data: null });
  }, [session, activeCollectionId]);

  const handleNoteUpdate = useCallback((id, updates) => {
    dispatch({ type: 'UPDATE', id, updates });
    // Sync to server
    fetch(`${API_BASE}/api/cards/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ ...updates, userId: session?.user?.id }),
    }).catch(() => {});
    // Auto-tag the note content in background
    const noteText = updates.description || '';
    if (noteText.trim().length > 10) {
      dispatch({ type: 'UPDATE', id, updates: { isTagging: true } });
      fetch(`${API_BASE}/api/tag`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title: updates.title || '',
          description: noteText,
          url: '',
        }),
      })
        .then(r => r.json())
        .then(tagData => {
          const newTags = tagData.tags || [];
          dispatch({ type: 'UPDATE', id, updates: { tags: newTags, isTagging: false } });
          // Sync tags to server
          fetch(`${API_BASE}/api/cards/${id}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${session.access_token}`,
            },
            body: JSON.stringify({ tags: newTags, userId: session?.user?.id }),
          }).catch(() => {});
        })
        .catch(() => {
          dispatch({ type: 'UPDATE', id, updates: { isTagging: false } });
        });
    }
  }, [session]);

  // Collection filtering
  const collectionCards = useMemo(() => {
    if (activeCollectionId === null) return cards;
    return cards.filter(c => c.collection_id === activeCollectionId);
  }, [cards, activeCollectionId]);

  const cardCounts = useMemo(() => {
    const counts = {};
    cards.forEach(c => {
      const key = c.collection_id || null;
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [cards]);

  // Collection CRUD handlers
  const handleCreateCollection = useCallback(({ name, color }) => {
    const collection = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name,
      color,
      sort_order: collections.length,
    };
    setCollections(prev => [...prev, collection]);
    // Persist to server
    fetch(`${API_BASE}/api/collections`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(collection),
    }).catch(() => {});
  }, [collections.length, session]);

  const handleRenameCollection = useCallback((id, name) => {
    setCollections(prev => prev.map(c => c.id === id ? { ...c, name } : c));
    fetch(`${API_BASE}/api/collections/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ name }),
    }).catch(() => {});
  }, [session]);

  const handleDeleteCollection = useCallback((id) => {
    setCollections(prev => prev.filter(c => c.id !== id));
    // Cards in this collection become uncategorized
    cards.forEach(card => {
      if (card.collection_id === id) {
        dispatch({ type: 'UPDATE', id: card.id, updates: { collection_id: null } });
      }
    });
    if (activeCollectionId === id) setActiveCollectionId(null);
    fetch(`${API_BASE}/api/collections/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${session.access_token}` },
    }).catch(() => {});
  }, [cards, activeCollectionId, session]);

  const matchCount = searchQuery
    ? collectionCards.filter(c => {
      const q = searchQuery.toLowerCase();
      return (
        c.title?.toLowerCase().includes(q) ||
        c.description?.toLowerCase().includes(q) ||
        (typeof c.summary === 'string'
          ? c.summary.toLowerCase().includes(q)
          : c.summary?.summary?.toLowerCase?.().includes(q) === true) ||
        c.platform?.toLowerCase().includes(q) ||
        c.tags?.some(t => t.toLowerCase().includes(q))
      );
    }).length
    : collectionCards.length;

  return (
    <>
      {session ? (
        <>
          <aside className="sidebar">
            <div className="sidebar-header">
              <div className="sidebar-logo">
                <Layers />
                Locker Room
              </div>
              <button
                type="button"
                className="sidebar-signout-btn"
                onClick={handleSignOut}
                title="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </div>

            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              matchCount={matchCount}
              totalCount={collectionCards.length}
            />

            <CollectionList
              collections={collections}
              activeCollectionId={activeCollectionId}
              onSelectCollection={setActiveCollectionId}
              onCreateCollection={handleCreateCollection}
              onRenameCollection={handleRenameCollection}
              onDeleteCollection={handleDeleteCollection}
              cardCounts={cardCounts}
              totalCount={cards.length}
            />

            <button
              type="button"
              className="sidebar-new-note-btn"
              onClick={handleNoteCreate}
            >
              <StickyNote size={16} />
              New Note
            </button>

            <LinkDropZone onCardAdd={handleCardAdd} onCardUpdate={handleCardUpdate} authToken={session?.access_token} />
          </aside>

          <Canvas
            cards={collectionCards}
            searchQuery={searchQuery}
            onPositionChange={handlePositionChange}
            onTagUpdate={handleTagUpdate}
            onDelete={handleDelete}
            onCardClick={handleCardClick}
            onCreateIdeaCard={handleCardAdd}
            graphMode={graphMode}
            connections={connections}
            onToggleGraph={() => setGraphMode(g => !g)}
            authToken={session?.access_token}
            activeCollectionId={activeCollectionId}
          />
          <SummaryDrawer
            isOpen={!!selectedCard}
            card={selectedCard}
            summaryState={summaryState}
            onClose={handleDrawerClose}
            onRetry={handleSummaryRetry}
            onNoteUpdate={handleNoteUpdate}
          />
        </>
      ) : (
        <>
          <LandingPage
            onOpenAuth={({ mode }) => {
              setAuthMode(mode || 'signin');
              setShowAuthModal(true);
            }}
          />
          {showAuthModal && (
            <Auth
              initialMode={authMode}
              onClose={() => setShowAuthModal(false)}
              onAuthSuccess={() => setShowAuthModal(false)}
            />
          )}
        </>
      )}
    </>
  );
}
