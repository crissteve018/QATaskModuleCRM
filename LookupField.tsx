import { useState, useRef, useEffect } from 'react';
import { Search, X, Loader2, ChevronDown } from 'lucide-react';

interface LookupItem {
  id: string;
  name: string;
  description?: string;
  module?: string | null;
}

interface LookupFieldProps {
  label: string;
  value: LookupItem | null;
  onChange: (item: LookupItem | null) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  fetchItems: (searchQuery: string) => Promise<LookupItem[]>;
  filterByModule?: string | null; // Filter items by module
  hint?: string;
  required?: boolean;
  id?: string;
  onOpen?: () => void; // Called when dropdown opens
}

export default function LookupField({
  label,
  value,
  onChange,
  placeholder = 'Search...',
  icon,
  fetchItems,
  filterByModule,
  hint,
  required = false,
  id,
  onOpen
}: LookupFieldProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<LookupItem[]>([]);
  const [allItems, setAllItems] = useState<LookupItem[]>([]); // Cache all items
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Reset when value is cleared externally (e.g., when Module changes)
  useEffect(() => {
    if (value === null) {
      setSearchQuery('');
      setIsOpen(false);
    }
  }, [value]);

  // Reset cache when fetchItems function changes (different module/source)
  useEffect(() => {
    setAllItems([]);
    setItems([]);
  }, [fetchItems]);

  // Fetch all items when dropdown opens
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const results = await fetchItems('');
        setAllItems(results);
        setItems(results);
      } catch (error) {
        console.error('Failed to fetch lookup items:', error);
        setAllItems([]);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen && allItems.length === 0) {
      fetchData();
    }
  }, [isOpen, fetchItems, allItems.length]);

  // Filter items client-side when search query or module filter changes
  useEffect(() => {
    let filtered = allItems;
    
    // Filter by module if specified
    if (filterByModule && filterByModule !== '-None-') {
      filtered = filtered.filter(item => item.module === filterByModule);
    }
    
    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item => 
        item.name.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    }
    
    setItems(filtered);
  }, [searchQuery, allItems, filterByModule]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
        setAllItems([]); // Clear cache to refetch on next open
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: LookupItem) => {
    onChange(item);
    setIsOpen(false);
    setSearchQuery('');
    setAllItems([]); // Clear cache
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setSearchQuery('');
  };

  const handleInputClick = () => {
    setIsOpen(true);
    onOpen?.();
    setSearchQuery(''); // Clear search when opening
    inputRef.current?.focus();
  };

  return (
    <div className="form-group" id={id}>
      <label className="form-label">
        {icon && <span style={{ marginRight: 6, verticalAlign: 'middle' }}>{icon}</span>}
        {label}
        {required && <span className="required"> *</span>}
      </label>
      <div className={`lookup-field-wrapper ${isOpen ? 'open' : ''}`} ref={wrapperRef} tabIndex={0}>
        <div 
          className={`lookup-field-input ${focused ? 'focused' : ''} ${isOpen ? 'open' : ''}`}
          onClick={handleInputClick}
        >
          {!isOpen && value ? (
            <div className="lookup-selected">
              <span className="lookup-selected-name">{value.name}</span>
              <button 
                type="button" 
                className="lookup-clear-btn"
                onClick={handleClear}
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <>
              <Search size={16} className="lookup-search-icon" />
              <input
                ref={inputRef}
                type="text"
                className="lookup-input"
                placeholder={placeholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => {
                  setFocused(true);
                  setIsOpen(true);
                  onOpen?.();
                  setSearchQuery(''); // Clear search when focusing
                }}
                onBlur={() => setFocused(false)}
              />
              {loading ? (
                <Loader2 size={16} className="lookup-loading spin" />
              ) : (
                <ChevronDown size={16} className={`lookup-chevron ${isOpen ? 'open' : ''}`} />
              )}
            </>
          )}
        </div>

        {isOpen && (
          <div className="lookup-dropdown">
            {loading ? (
              <div className="lookup-loading-state">
                <Loader2 size={20} className="spin" />
                <span>Searching...</span>
              </div>
            ) : items.length === 0 ? (
              <div className="lookup-empty-state">
                {searchQuery ? `No results for "${searchQuery}"` : 'No items found'}
              </div>
            ) : (
              <div className="lookup-items">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className={`lookup-item ${value?.id === item.id ? 'selected' : ''}`}
                    onClick={() => handleSelect(item)}
                  >
                    <span className="lookup-item-name">{item.name}</span>
                    {item.description && (
                      <span className="lookup-item-desc">{item.description}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {hint && <span className="form-hint">{hint}</span>}
    </div>
  );
}
