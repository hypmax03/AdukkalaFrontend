import React from 'react';
import type { MenuItem } from '../../types';
import { Star } from 'lucide-react';

interface FoodRatingBadgeProps {
  item: MenuItem;
  onRateClick: (item: MenuItem) => void;
  userRated?: number;
  compact?: boolean;
}

export const FoodRatingBadge: React.FC<FoodRatingBadgeProps> = ({
  item,
  onRateClick,
  userRated,
  compact = false
}) => {
  const count = item.ratingCount ?? 0;
  const avg = item.averageRating ?? 0;
  const hasRatings = count > 0 && avg > 0;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onRateClick(item);
      }}
      aria-label={
        hasRatings
          ? `Rated ${avg.toFixed(1)} out of 5 from ${count} ratings. Tap to rate ${item.name}`
          : `Not rated yet. Tap to rate ${item.name}`
      }
      className={`inline-flex items-center gap-1 rounded-lg border transition-colors text-left ${
        compact
          ? 'px-1.5 py-1 text-[11px] sm:text-[12px]'
          : 'px-2 py-1 text-[12px] sm:text-[13px]'
      } ${
        hasRatings
          ? 'bg-[#FFF9ED] border-[#E7CFA0] hover:border-[#B69A63] text-[#20201E]'
          : 'bg-[#F7F4EE] border-[#E2DBD0] hover:border-[#B69A63] text-[#77736D] hover:text-[#20201E]'
      }`}
    >
      <Star
        className={`w-3.5 h-3.5 shrink-0 ${
          hasRatings
            ? 'text-[#D99B26] fill-[#D99B26]'
            : 'text-[#B69A63]'
        }`}
      />
      {hasRatings ? (
        <span className="inline-flex items-baseline gap-1 min-w-0 truncate">
          <span className="font-mono font-bold text-[#20201E]">{avg.toFixed(1)}</span>
          <span className="text-[#77736D] truncate">
            ({count}
            <span className="hidden sm:inline"> {count === 1 ? 'rating' : 'ratings'}</span>)
          </span>
          {userRated && (
            <span className="hidden md:inline text-[10px] font-semibold text-[#596B45] ml-0.5">
              · You: {userRated}★
            </span>
          )}
        </span>
      ) : (
        <span className="font-medium truncate">Not rated yet</span>
      )}
    </button>
  );
};
