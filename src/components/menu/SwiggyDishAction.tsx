import React from 'react';
import type { MenuItem } from '../../types';
import { useDemo } from '../../context/DemoContext';
import { Plus, Minus } from 'lucide-react';

interface DietaryMarkProps {
  isVeg: boolean;
}

export const DietaryMark: React.FC<DietaryMarkProps> = ({ isVeg }) => (
  <span
    className={`w-4 h-4 rounded-[4px] border-[1.5px] inline-flex items-center justify-center shrink-0 bg-white ${
      isVeg ? 'border-[#1BA672]' : 'border-[#E43B4F]'
    }`}
    title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    aria-label={isVeg ? 'Vegetarian dish' : 'Non-vegetarian dish'}
  >
    {isVeg ? (
      <span className="w-2 h-2 rounded-full bg-[#1BA672]" />
    ) : (
      <span
        className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[7px] border-l-transparent border-r-transparent border-b-[#E43B4F]"
        aria-hidden="true"
      />
    )}
  </span>
);

interface SwiggyAddButtonProps {
  item: MenuItem;
  quantity: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onCustomize?: () => void;
  size?: 'sm' | 'md';
  floating?: boolean;
  showCustomisable?: boolean;
}

export const SwiggyAddButton: React.FC<SwiggyAddButtonProps> = ({
  item,
  quantity,
  onAdd,
  onIncrement,
  onDecrement,
  onCustomize,
  size = 'md',
  floating = false,
  showCustomisable = false
}) => {
  const { authUser, posStatus } = useDemo();
  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );

  const pillDimensions =
    size === 'sm'
      ? 'min-w-[86px] sm:min-w-[98px] h-8 sm:h-9 text-[12px] sm:text-[13px]'
      : 'min-w-[104px] sm:min-w-[116px] h-9 sm:h-10 text-[13px] sm:text-[14px]';

  const wrapperClass = floating ? '-mt-4 relative z-10 flex flex-col items-center' : 'flex flex-col items-center';

  if (isOperationsUser) {
    return (
      <div className={wrapperClass} onClick={(e) => e.stopPropagation()}>
        <div
          className={`${pillDimensions} px-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[#77736D] font-medium inline-flex items-center justify-center shadow-sm whitespace-nowrap`}
        >
          {item.isAvailable ? 'Available' : 'Out of Stock'}
        </div>
      </div>
    );
  }

  if (!posStatus.posOpen) {
    return (
      <div className={wrapperClass} onClick={(e) => e.stopPropagation()}>
        <div
          className={`${pillDimensions} px-3 rounded-xl bg-[#EDE7DC] border border-[#E2DBD0] text-[#493528] font-semibold inline-flex items-center justify-center shadow-sm whitespace-nowrap`}
        >
          Closed
        </div>
      </div>
    );
  }

  if (!item.isAvailable) {
    return (
      <div className={wrapperClass}>
        <div
          className={`${pillDimensions} px-3 rounded-xl bg-[#EDE7DC] border border-rose-200/80 text-rose-800 font-semibold inline-flex items-center justify-center shadow-sm whitespace-nowrap`}
        >
          Out of Stock
        </div>
      </div>
    );
  }

  return (
    <div
      className={wrapperClass}
      onClick={(e) => e.stopPropagation()}
    >
      {quantity > 0 ? (
        <div
          className={`${pillDimensions} px-1.5 rounded-xl bg-white border border-[#1BA672]/55 shadow-[0_4px_14px_rgba(23,23,21,0.14)] text-[#1BA672] font-bold inline-flex items-center justify-between`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDecrement();
            }}
            aria-label={`Decrease quantity for ${item.name}`}
            className="w-7 h-7 rounded-lg hover:bg-[#1BA672]/10 active:bg-[#1BA672]/20 inline-flex items-center justify-center transition-colors"
          >
            <Minus className="w-3.5 h-3.5 stroke-[2.75]" />
          </button>
          <span className="font-mono text-[14px] font-extrabold text-[#1BA672] px-1 min-w-[20px] text-center">
            {quantity}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onIncrement();
            }}
            aria-label={`Increase quantity for ${item.name}`}
            className="w-7 h-7 rounded-lg hover:bg-[#1BA672]/10 active:bg-[#1BA672]/20 inline-flex items-center justify-center transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAdd();
          }}
          aria-label={`Add ${item.name} to order`}
          className={`${pillDimensions} px-4 rounded-xl bg-white hover:bg-[#F3FBF6] active:scale-[0.98] border border-[#D4E2D8] shadow-[0_4px_14px_rgba(23,23,21,0.12)] text-[#1BA672] font-extrabold tracking-wide uppercase inline-flex items-center justify-center gap-1 transition-all`}
        >
          <span>ADD</span>
          <Plus className="w-3.5 h-3.5 stroke-[2.75] -mt-1" />
        </button>
      )}

      {showCustomisable && onCustomize && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onCustomize();
          }}
          className="mt-1 text-[11px] font-medium text-[#77736D] hover:text-[#20201E] transition-colors"
        >
          Customisable
        </button>
      )}
    </div>
  );
};
