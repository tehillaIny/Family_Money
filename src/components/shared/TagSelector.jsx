import React, { useState, useEffect } from 'react';
import { X, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { useData } from '@/hooks/useData.jsx';

const TagSelector = ({ value, onChange, compact = false }) => {
  const { transactions } = useData();
  const [allTags, setAllTags] = useState(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const [newTag, setNewTag] = useState('');

  // Get all unique tags from transactions
  useEffect(() => {
    const tags = new Set();
    transactions.forEach(t => {
      if (t.tags) {
        t.tags.forEach(tag => tags.add(tag));
      }
    });
    setAllTags(tags);
  }, [transactions]);

  const handleAddTag = (tag) => {
    const currentTags = value.split(',').map(t => t.trim()).filter(Boolean);
    if (!currentTags.includes(tag)) {
      const newTags = [...currentTags, tag];
      onChange(newTags.join(', '));
    }
  };

  const handleCreateTag = () => {
    if (newTag.trim()) {
      const currentTags = value.split(',').map(t => t.trim()).filter(Boolean);
      if (!currentTags.includes(newTag.trim())) {
        const newTags = [...currentTags, newTag.trim()];
        onChange(newTags.join(', '));
      }
      setNewTag('');
      setIsAdding(false);
    }
  };

  const currentTags = value.split(',').map(t => t.trim()).filter(Boolean);
  const availableTags = Array.from(allTags).filter(tag => !currentTags.includes(tag));

  return (
    <div className={compact ? 'space-y-1' : 'space-y-2'}>
      <div className={`flex flex-wrap items-center ${compact ? 'gap-1' : 'gap-2'}`}>
        {currentTags.map(tag => (
          <span
            key={tag}
            className="flex shrink-0 items-center gap-1 rounded-full bg-primary/20 px-2 py-1 text-xs text-primary"
          >
            {tag}
            <button
              type="button"
              onClick={() => {
                const newTags = currentTags.filter(t => t !== tag);
                onChange(newTags.join(', '));
              }}
              aria-label={`הסר תגית ${tag}`}
              className="flex h-6 w-6 items-center justify-center hover:text-primary/80"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {!isAdding && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={`shrink-0 px-2 text-xs ${compact ? 'h-8' : 'h-6'}`}
            onClick={() => setIsAdding(true)}
          >
            <Plus className="h-3 w-3 mr-1" />
            הוסף תגית
          </Button>
        )}
      </div>

      {isAdding && (
        <div className="flex gap-2">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="תגית חדשה"
            className="h-8 text-sm"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCreateTag();
              }
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 shrink-0"
            onClick={() => setIsAdding(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      {!isAdding && availableTags.length > 0 && (
        <div className={`mt-1 flex flex-wrap ${compact ? 'gap-1' : 'gap-2'}`}>
          {availableTags.map(tag => (
            <Button
              key={tag}
              type="button"
              variant="outline"
              size="sm"
              className={`shrink-0 px-2 text-xs ${compact ? 'h-8' : 'h-6'}`}
              onClick={() => handleAddTag(tag)}
            >
              {tag}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
};

export default TagSelector; 