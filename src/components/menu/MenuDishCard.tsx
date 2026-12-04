import React from 'react';
import type { MenuItem } from '../../types';
import { DietaryMark, SwiggyAddButton } from './SwiggyDishAction';
import { FoodRatingBadge } from './FoodRatingBadge';
import { Sparkles } from 'lucide-react';

interface MenuDishCardProps {
  item: MenuItem;
  qtyInOrder: number;
  userRated?: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onOpenDetail: (item: MenuItem) => void;
  onRateClick: (item: MenuItem) => void;
}

export const MenuDishCard: React.FC<MenuDishCardProps> = ({
  item,
  qtyInOrder,
  userRated,
  onAdd,
  onIncrement,
  onDecrement,
  onOpenDetail,
  onRateClick
}) => {
  return (
    <article
      className={`group min-w-0 h-full bg-white rounded-2xl md:rounded-xl border border-[#E2DBD0] overflow-hidden flex flex-col shadow-[0_1px_3px_rgba(32,32,30,0.04)] md:shadow-[0_2px_8px_rgba(32,32,30,0.04)] md:hover:shadow-[0_10px_24px_rgba(32,32,30,0.08)] md:hover:-translate-y-0.5 transition-all duration-200 hover:border-[#B69A63] ${
        !item.isAvailable ? 'opacity-70 bg-[#EDE7DC]/45' : ''
      }`}
    >
      <div className="flex flex-col items-center pb-1 shrink-0">
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="relative w-full aspect-[4/3] overflow-hidden bg-[#EDE7DC] block"
          aria-label={`View details for ${item.name}`}
        >
          <img
            src={item.image}
            alt={`${item.name} — ${item.category} at ADUKKALA`}
            width={800}
            height={600}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          {item.isBestseller && (
            <span className="absolute top-2 left-2 text-[10px] sm:text-[11px] font-bold text-[#EE741F] bg-[#FFF3E8]/95 backdrop-blur-sm border border-[#EE741F]/30 px-1.5 sm:px-2 py-0.5 rounded-md shadow-sm">
              Bestseller
            </span>
          )}
          {!item.isBestseller && item.isChefSpecial && (
            <span className="absolute top-2 left-2 text-[10px] sm:text-[11px] font-semibold bg-[#20201E]/85 text-[#F7F4EE] px-1.5 sm:px-2 py-0.5 rounded-md inline-flex items-center gap-1 shadow-sm">
              <Sparkles className="w-2.5 h-2.5 text-[#B69A63]" />
              Chef’s Pick
            </span>
          )}
        </button>

        <SwiggyAddButton
          item={item}
          quantity={qtyInOrder}
          size="sm"
          floating
          onAdd={onAdd}
          onIncrement={onIncrement}
          onDecrement={onDecrement}
        />
      </div>

      <div className="px-2.5 sm:px-4 pt-1.5 md:pt-2 pb-2.5 md:pb-3 flex-1 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <DietaryMark isVeg={item.isVeg} />
          <span className="text-[11px] sm:text-[12px] text-[#77736D] truncate">
            {item.prepTimeMinutes}m{item.region ? ` · ${item.region}` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="text-left group/title block w-full md:min-h-[3.6rem]"
        >
          <h3 className="font-display text-[14px] sm:text-[16px] xl:text-[16.5px] font-semibold text-[#20201E] leading-snug break-words line-clamp-2 group-hover/title:text-[#596B45] transition-colors">
            {item.name}
          </h3>
          {item.malayalamName && (
            <div className="font-malayalam text-[11px] sm:text-[12px] text-[#596B45] mt-0.5 leading-tight truncate">
              {item.malayalamName}
            </div>
          )}
        </button>

        {item.description && (
          <div className="hidden md:block md:min-h-[2.35rem]">
            <p className="text-[12.5px] leading-[1.45] text-[#77736D] line-clamp-2">
              {item.description}
            </p>
          </div>
        )}

        <div className="mt-auto pt-0.5">
          <FoodRatingBadge
            item={item}
            compact
            userRated={userRated}
            onRateClick={onRateClick}
          />
        </div>
      </div>

      <div className="px-2.5 sm:px-4 py-2 sm:py-2.5 border-t border-[#E2DBD0]/70 md:bg-[#FAF8F4]/70 flex items-center justify-between gap-1.5 shrink-0">
        <span className="font-mono text-[14px] sm:text-[16px] xl:text-[17px] font-bold text-[#20201E]">
          ₹{item.price}
        </span>
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="text-[11px] sm:text-[12px] font-semibold text-[#596B45] hover:text-[#493528] hover:underline whitespace-nowrap"
        >
          Customisable
        </button>
      </div>
    </article>
  );
};
