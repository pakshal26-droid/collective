import { useState } from 'react';
import { Search, X } from 'lucide-react';

export default function SearchBar({ searchQuery, onSearchChange, matchCount, totalCount }) {
  return (
    <div className="search-section">
      <div className="search-wrapper">
        <Search className="search-icon" />
        <input
          className="search-input"
          type="text"
          placeholder="Search cards..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button className="search-clear" onClick={() => onSearchChange('')}>
            <X size={14} />
          </button>
        )}
      </div>
      {searchQuery && (
        <div className="search-count">
          {matchCount} of {totalCount} cards
        </div>
      )}
    </div>
  );
}
