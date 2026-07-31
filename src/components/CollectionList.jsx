import { useState, useRef, useEffect } from 'react';
import { Plus, Trash2, Layers, MoreHorizontal, Pencil } from 'lucide-react';

const COLLECTION_COLORS = [
  '#8B5CF6', '#3B82F6', '#10B981', '#F59E0B',
  '#EF4444', '#EC4899', '#06B6D4', '#6366F1',
];

export default function CollectionList({
  collections,
  activeCollectionId,
  onSelectCollection,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  cardCounts,
  totalCount,
}) {
  const [isCreating, setIsCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [menuOpenId, setMenuOpenId] = useState(null);
  const createInputRef = useRef(null);
  const editInputRef = useRef(null);

  useEffect(() => {
    if (isCreating && createInputRef.current) {
      createInputRef.current.focus();
    }
  }, [isCreating]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  // Close menu when clicking outside
  useEffect(() => {
    if (!menuOpenId) return;
    const handler = () => setMenuOpenId(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [menuOpenId]);

  const handleCreate = () => {
    if (newName.trim()) {
      const color = COLLECTION_COLORS[collections.length % COLLECTION_COLORS.length];
      onCreateCollection({ name: newName.trim(), color });
      setNewName('');
    }
    setIsCreating(false);
  };

  const handleCreateKeyDown = (e) => {
    if (e.key === 'Enter') handleCreate();
    if (e.key === 'Escape') {
      setIsCreating(false);
      setNewName('');
    }
  };

  const handleRename = (id) => {
    if (editValue.trim()) {
      onRenameCollection(id, editValue.trim());
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleRenameKeyDown = (e, id) => {
    if (e.key === 'Enter') handleRename(id);
    if (e.key === 'Escape') {
      setEditingId(null);
      setEditValue('');
    }
  };

  const startRename = (collection) => {
    setMenuOpenId(null);
    setEditingId(collection.id);
    setEditValue(collection.name);
  };

  const handleDelete = (e, id) => {
    e.stopPropagation();
    setMenuOpenId(null);
    onDeleteCollection(id);
  };

  const toggleMenu = (e, id) => {
    e.stopPropagation();
    setMenuOpenId(prev => (prev === id ? null : id));
  };

  return (
    <div className="collection-list">
      <div className="collection-header">
        <span className="collection-header-label">Collections</span>
        <button
          className="collection-add-btn"
          onClick={() => setIsCreating(true)}
          title="New collection"
        >
          <Plus size={14} />
        </button>
      </div>

      {/* All Cards */}
      <button
        className={`collection-item ${activeCollectionId === null ? 'active' : ''}`}
        onClick={() => onSelectCollection(null)}
      >
        <Layers size={14} className="collection-item-icon" />
        <span className="collection-name">All Cards</span>
        <span className="collection-count">{totalCount}</span>
      </button>

      {/* Collection items */}
      {collections.map(col => (
        <div key={col.id} className="collection-item-wrapper">
          <button
            className={`collection-item ${activeCollectionId === col.id ? 'active' : ''}`}
            onClick={() => onSelectCollection(col.id)}
          >
            <span className="collection-dot" style={{ background: col.color }} />
            {editingId === col.id ? (
              <input
                ref={editInputRef}
                className="collection-edit-input"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={() => handleRename(col.id)}
                onKeyDown={(e) => handleRenameKeyDown(e, col.id)}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span className="collection-name">{col.name}</span>
            )}
            <span className="collection-count">{cardCounts[col.id] || 0}</span>
            <button
              className="collection-menu-btn"
              onClick={(e) => toggleMenu(e, col.id)}
              title="Options"
            >
              <MoreHorizontal size={14} />
            </button>
          </button>

          {/* Context menu */}
          {menuOpenId === col.id && (
            <div className="collection-context-menu">
              <button onClick={() => startRename(col)}>
                <Pencil size={12} />
                Rename
              </button>
              <button className="collection-context-danger" onClick={(e) => handleDelete(e, col.id)}>
                <Trash2 size={12} />
                Delete
              </button>
            </div>
          )}
        </div>
      ))}

      {/* Create input */}
      {isCreating && (
        <div className="collection-create-row">
          <span
            className="collection-dot"
            style={{ background: COLLECTION_COLORS[collections.length % COLLECTION_COLORS.length] }}
          />
          <input
            ref={createInputRef}
            className="collection-create-input"
            placeholder="Collection name..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={handleCreateKeyDown}
            onBlur={handleCreate}
          />
        </div>
      )}
    </div>
  );
}
