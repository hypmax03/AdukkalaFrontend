import React from 'react';
import { Search, ArrowRight, UtensilsCrossed } from 'lucide-react';
import type { MenuItem } from '../../types';
import { DietaryMark } from './SwiggyDishAction';

interface SearchSuggestionsDropdownProps {
  id: string;
  isOpen: boolean;
  query: string;
  suggestions: MenuItem[];
  totalMatches: number;
  highlightedIndex: number;
  onHighlightIndex: (idx: number) => void;
  onSelectSuggestion: (item: MenuItem) => void;
  onViewAllResults?: () => void;
  variant?: 'desktop' | 'mobile';
}

export const SearchSuggestionsDropdown: React.FC<SearchSuggestionsDropdownProps> = ({
  id,
  isOpen,
  query,
  suggestions,
  totalMatches,
  highlightedIndex,
  onHighlightIndex,
  onSelectSuggestion,
  onViewAllResults,
  variant = 'desktop'
}) => {
  if (!isOpen) return null;

  const trimmedQuery = query.trim();
  const hasMoreResults = Boolean(trimmedQuery && totalMatches > suggestions.length && onViewAllResults);

  return (
    <div
      id={id}
      role="listbox"
      aria-label="Food search suggestions"
      className={`z-[70] bg-[#F7F4EE] text-[#20201E] rounded-2xl border border-[#B69A63]/50 shadow-[0_20px_48px_rgba(32,32,30,0.32)] overflow-hidden ${
        variant === 'desktop'
          ? 'absolute right-0 top-[calc(100%+8px)] w-[min(92vw,390px)]'
          : 'absolute left-0 right-0 top-[calc(100%+4px)] w-full'
      }`}
    >
      {/* Subtle section header */}
      <div className="px-3.5 py-2 bg-[#EFE9DC] border-b border-[#B69A63]/25 flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#493528]/80 truncate">
          {trimmedQuery ? 'Live Dish Matches' : 'Popular on Adukkala'}
        </span>
        {trimmedQuery && (
          <span className="text-[10px] font-semibold text-[#596B45] shrink-0">
            {totalMatches} {totalMatches === 1 ? 'dish' : 'dishes'}
          </span>
        )}
      </div>

      {/* Empty search state with no popular items or zero search matches */}
      {suggestions.length === 0 ? (
        <div className="px-4 py-6 text-center">
          <div className="w-9 h-9 rounded-full bg-[#493528]/10 text-[#493528] mx-auto mb-2 flex items-center justify-center">
            <Search className="w-4 h-4" />
          </div>
          <p className="text-sm font-semibold text-[#20201E]">No matching dishes found</p>
          <p className="text-xs text-[#493528]/70 mt-1">
            {trimmedQuery
              ? `No menu items matched "${trimmedQuery}". Try a dish name, category, or spice.`
              : 'Menu items are currently being updated.'}
          </p>
        </div>
      ) : (
        <div className="max-h-[min(58vh,380px)] overflow-y-auto divide-y divide-[#493528]/10">
          {suggestions.map((item, idx) => {
            const isHighlighted = idx === highlightedIndex;
            return (
              <button
                key={item.id}
                id={`${id}-option-${idx}`}
                type="button"
                role="option"
                aria-selected={isHighlighted}
                onMouseEnter={() => onHighlightIndex(idx)}
                onMouseDown={(e) => {
                  // Prevent input blur before click registers
                  e.preventDefault();
                }}
                onClick={() => onSelectSuggestion(item)}
                className={`w-full text-left px-3.5 py-2.5 flex items-center gap-3 transition-colors cursor-pointer ${
                  isHighlighted
                    ? 'bg-[#EAE2D3]'
                    : 'bg-[#F7F4EE] hover:bg-[#EFE9DC]'
                }`}
              >
                {/* Dish thumbnail */}
                <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#E7DFCF] border border-[#B69A63]/35 shrink-0 flex items-center justify-center relative">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="lazy"
                      className={`w-full h-full object-cover ${!item.isAvailable ? 'grayscale opacity-65' : ''}`}
                    />
                  ) : (
                    <UtensilsCrossed className="w-4 h-4 text-[#493528]/50" />
                  )}
                </div>

                {/* Dish name, Veg/Non-Veg indicator & category */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <DietaryMark isVeg={item.isVeg} />
                    <span className="text-[13px] font-semibold text-[#20201E] truncate">
                      {item.name}
                    </span>
                    {!item.isAvailable && (
                      <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 shrink-0">
                        Out
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#493528]/70 truncate">
                    <span className="truncate">{item.category}</span>
                    {item.isBestseller && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="text-[#596B45] font-semibold shrink-0">Bestseller</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Price */}
                <div className="shrink-0 text-right pl-1">
                  <span className="text-[13px] font-bold text-[#493528]">₹{item.price}</span>
                </div>
              </button>
            );
          })}

          {hasMoreResults && (
            <button
              id={`${id}-option-${suggestions.length}`}
              type="button"
              role="option"
              aria-selected={highlightedIndex === suggestions.length}
              onMouseEnter={() => onHighlightIndex(suggestions.length)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onViewAllResults}
              className={`w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                highlightedIndex === suggestions.length
                  ? 'bg-[#596B45] text-white'
                  : 'bg-[#EFE9DC] text-[#596B45] hover:bg-[#E5DEC9]'
              }`}
            >
              <span>View all {totalMatches} matching results</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
