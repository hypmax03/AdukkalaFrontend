import React from 'react';
import { useDemo } from '../../context/DemoContext';
import type { MenuItem } from '../../types';
import { DietaryMark, SwiggyAddButton } from '../menu/SwiggyDishAction';
import { FoodRatingBadge } from '../menu/FoodRatingBadge';
import { MenuDishCard } from '../menu/MenuDishCard';
import {
  buildDisplayCategories,
  type DietaryFilterType
} from '../../utils/menuFilter';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  X
} from 'lucide-react';

interface MobileHomeStorefrontProps {
  selectedCategory: string;
  selectedCollectionTitle: string | null;
  dietaryFilter: DietaryFilterType;
  searchQuery: string;
  filteredItems: MenuItem[];
  hasActiveFilter: boolean;
  batchSize: number;
  extraShown: number;
  onSelectCategory: (cat: string) => void;
  onClearCategory: () => void;
  onSelectDietary: (diet: DietaryFilterType) => void;
  onResetFilters: () => void;
  onViewMore: () => void;
  onShowLess: () => void;
  onOpenDetail: (item: MenuItem) => void;
  onRateItem: (item: MenuItem) => void;
}

export const MobileHomeStorefront: React.FC<MobileHomeStorefrontProps> = ({
  selectedCategory,
  selectedCollectionTitle,
  dietaryFilter,
  searchQuery,
  filteredItems,
  hasActiveFilter,
  batchSize,
  extraShown,
  onSelectCategory,
  onClearCategory,
  onSelectDietary,
  onResetFilters,
  onViewMore,
  onShowLess,
  onOpenDetail,
  onRateItem
}) => {
  const {
    categories,
    menuItems,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    myRatings
  } = useDemo();

  const popularDishes = menuItems
    .filter((m) => m.isAvailable && (m.isBestseller || m.isChefSpecial))
    .slice(0, 6);

  const specialHighlight =
    menuItems.find((m) => m.isAvailable && m.isTodaySpecial) ||
    menuItems.find((m) => m.isAvailable && m.isChefSpecial) ||
    menuItems[0];

  const bestSellingList = menuItems.filter((m) => m.isAvailable && m.isBestseller).slice(0, 5);

  const getCartQty = (id: string) => cart.find((c) => c.menuItem.id === id)?.quantity || 0;

  const displayCategories = React.useMemo(
    () => buildDisplayCategories(categories, menuItems),
    [categories, menuItems]
  );

  const isSearching = searchQuery.trim().length > 0;
  const visibleLimit = isSearching ? filteredItems.length : batchSize + extraShown;
  const visibleFilteredItems = filteredItems.slice(0, visibleLimit);
  const remainingCount = filteredItems.length - visibleFilteredItems.length;
  const hasMore = !isSearching && remainingCount > 0;
  const isExpanded = !isSearching && extraShown > 0 && filteredItems.length > batchSize;

  return (
    <div
      id="home-menu-mobile"
      className="md:hidden bg-[#F7F4EE] text-[#20201E] px-4 pt-5 pb-36 space-y-5 scroll-mt-20"
    >
      {/* 1. Categories Heading (Left) + Veg / Non-Veg Filter (Right) on Same Row */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 border-b border-[#E2DBD0] pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-[18px] font-semibold text-[#20201E] shrink-0">
              Categories
            </h2>
            {selectedCategory !== 'All' && !selectedCollectionTitle && (
              <span className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-[#596B45]/12 border border-[#596B45]/35 text-[11px] font-semibold text-[#20201E] max-w-[140px]">
                <span className="truncate">{selectedCategory}</span>
                <button
                  type="button"
                  onClick={onClearCategory}
                  aria-label={`Clear ${selectedCategory} category`}
                  className="w-5 h-5 rounded-full inline-flex items-center justify-center shrink-0 text-[#493528] active:bg-[#596B45] active:text-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter menu by Veg or Non-Veg"
            className="flex items-center gap-3.5"
          >
            <button
              type="button"
              aria-pressed={dietaryFilter === 'veg'}
              onClick={() => onSelectDietary(dietaryFilter === 'veg' ? 'all' : 'veg')}
              className={`text-[13px] font-semibold inline-flex items-center gap-1.5 pb-1 border-b-2 transition-colors ${
                dietaryFilter === 'veg'
                  ? 'border-[#596B45] text-[#20201E]'
                  : 'border-transparent text-[#77736D]'
              }`}
            >
              <DietaryMark isVeg={true} />
              <span>Veg</span>
            </button>

            <span aria-hidden="true" className="h-3.5 w-px bg-[#E2DBD0]" />

            <button
              type="button"
              aria-pressed={dietaryFilter === 'non-veg'}
              onClick={() => onSelectDietary(dietaryFilter === 'non-veg' ? 'all' : 'non-veg')}
              className={`text-[13px] font-semibold inline-flex items-center gap-1.5 pb-1 border-b-2 transition-colors ${
                dietaryFilter === 'non-veg'
                  ? 'border-[#596B45] text-[#20201E]'
                  : 'border-transparent text-[#77736D]'
              }`}
            >
              <DietaryMark isVeg={false} />
              <span>Non-Veg</span>
            </button>
          </div>
        </div>

        {/* Food Categories Below Header (No pill-style toggles) */}
        <div className="flex items-start gap-3 overflow-x-auto pb-1 scrollbar-none">
          {displayCategories.map((cat) => {
            const active = selectedCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => onSelectCategory(active ? 'All' : cat.value)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-16 text-center"
              >
                <div
                  className={`w-16 h-16 rounded-2xl overflow-hidden bg-[#EDE7DC] border p-1 transition-colors ${
                    active ? 'border-[#596B45] ring-2 ring-[#596B45]/25' : 'border-[#E2DBD0]'
                  }`}
                >
                  <img
                    src={cat.bannerImage}
                    alt={cat.label}
                    width={800}
                    height={600}
                    loading="lazy"
                    className="w-full h-full object-cover rounded-xl"
                  />
                </div>
                <span
                  className={`text-[11px] leading-tight truncate w-full ${
                    active ? 'font-bold text-[#596B45]' : 'font-medium text-[#20201E]'
                  }`}
                >
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Filtered / Searched Menu Grid directly on Homepage */}
      {hasActiveFilter ? (
        <section
          aria-labelledby={selectedCategory !== 'All' ? `cat-${selectedCategory}` : undefined}
          className="space-y-4"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E2DBD0] pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2
                id={selectedCategory !== 'All' ? `cat-${selectedCategory}` : undefined}
                className="font-display text-[18px] font-semibold text-[#20201E] truncate"
              >
                {selectedCollectionTitle ||
                  (selectedCategory !== 'All' ? selectedCategory : 'Menu Selection')}
              </h2>
              {selectedCategory !== 'All' && !selectedCollectionTitle && (
                <button
                  type="button"
                  onClick={onClearCategory}
                  aria-label={`Clear ${selectedCategory} category`}
                  className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 bg-[#EDE7DC] border border-[#E2DBD0] text-[#493528] active:bg-[#596B45] active:text-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45]"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <span className="text-[11px] uppercase tracking-[0.12em] text-[#77736D] font-medium">
              {isSearching
                ? `${filteredItems.length} ${filteredItems.length === 1 ? 'Match' : 'Matches'}`
                : `Showing ${visibleFilteredItems.length} of ${filteredItems.length}`}
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E2DBD0] p-6 text-center space-y-3">
              <SlidersHorizontal className="w-8 h-8 text-[#B69A63] mx-auto" />
              <h3 className="font-display text-[18px] font-semibold text-[#20201E]">No items found</h3>
              <p className="text-[13px] text-[#77736D]">
                Try another search term or clear active filters.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 rounded-xl bg-[#20201E] text-[#F7F4EE] text-[13px] font-medium"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {visibleFilteredItems.map((item) => {
                  const qty = getCartQty(item.id);
                  return (
                    <MenuDishCard
                      key={item.id}
                      item={item}
                      qtyInOrder={qty}
                      userRated={myRatings[item.id]?.rating}
                      onAdd={() => addToCart(item, 1)}
                      onIncrement={() => addToCart(item, 1)}
                      onDecrement={() =>
                        qty <= 1 ? removeFromCart(item.id) : updateCartQuantity(item.id, qty - 1)
                      }
                      onOpenDetail={onOpenDetail}
                      onRateClick={onRateItem}
                    />
                  );
                })}
              </div>

              {(hasMore || isExpanded) && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {hasMore && (
                    <button
                      type="button"
                      onClick={onViewMore}
                      className="px-4 py-2.5 rounded-xl bg-white border border-[#E2DBD0] text-[#20201E] text-[13px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>View More</span>
                      <span className="text-[11px] font-mono text-[#77736D]">
                        (+{Math.min(batchSize, remainingCount)})
                      </span>
                      <ChevronDown className="w-4 h-4 text-[#596B45]" />
                    </button>
                  )}
                  {isExpanded && (
                    <button
                      type="button"
                      onClick={onShowLess}
                      className="px-4 py-2.5 rounded-xl bg-[#EDE7DC] border border-[#E2DBD0] text-[#493528] text-[13px] font-semibold inline-flex items-center gap-1.5"
                    >
                      <span>Show Less</span>
                      <ChevronUp className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <>
          {/* 3. Popular Dishes Horizontal Card Row */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[#20201E]">Popular Dishes</h2>
              <button
                type="button"
                onClick={() => onSelectDietary('bestseller')}
                className="text-[12px] font-semibold text-[#596B45] hover:underline"
              >
                View all
              </button>
            </div>

            <div className="flex items-stretch gap-3 overflow-x-auto pb-1 scrollbar-none">
              {popularDishes.map((dish: MenuItem) => {
                const qty = getCartQty(dish.id);
                return (
                  <article
                    key={dish.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                      onOpenDetail(dish);
                    }}
                    className="w-[152px] shrink-0 bg-white rounded-2xl border border-[#E2DBD0] p-2.5 flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="flex flex-col items-center pb-1">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(dish)}
                          className="w-full block"
                          aria-label={`View details for ${dish.name}`}
                        >
                          <img
                            src={dish.image}
                            alt={dish.name}
                            width={800}
                            height={600}
                            loading="lazy"
                            className="w-full aspect-[4/3] object-cover rounded-xl bg-[#EDE7DC]"
                          />
                        </button>
                        <SwiggyAddButton
                          item={dish}
                          quantity={qty}
                          size="sm"
                          floating
                          onAdd={() => addToCart(dish, 1)}
                          onIncrement={() => addToCart(dish, 1)}
                          onDecrement={() =>
                            qty <= 1 ? removeFromCart(dish.id) : updateCartQuantity(dish.id, qty - 1)
                          }
                        />
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <DietaryMark isVeg={dish.isVeg} />
                        <span className="font-mono text-[13px] font-bold text-[#20201E]">
                          ₹{dish.price}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(dish)}
                        className="text-left block w-full"
                      >
                        <h3 className="text-[13px] font-semibold text-[#20201E] leading-snug line-clamp-2 mt-1">
                          {dish.name}
                        </h3>
                      </button>
                      <div className="mt-1.5">
                        <FoodRatingBadge
                          item={dish}
                          compact
                          userRated={myRatings[dish.id]?.rating}
                          onRateClick={onRateItem}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 4. Today's Special Banner Card */}
          {specialHighlight && (
            <section className="space-y-3">
              <h2 className="font-display text-[18px] font-semibold text-[#20201E]">Today’s Special</h2>
              <div
                onClick={(e) => {
                  if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                  onOpenDetail(specialHighlight);
                }}
                className="bg-white rounded-2xl border border-[#E2DBD0] p-3.5 flex items-center gap-3.5 cursor-pointer"
              >
                <button
                  type="button"
                  onClick={() => onOpenDetail(specialHighlight)}
                  className="shrink-0"
                  aria-label={`View details for ${specialHighlight.name}`}
                >
                  <img
                    src={specialHighlight.image}
                    alt={specialHighlight.name}
                    width={800}
                    height={600}
                    loading="lazy"
                    className="w-24 h-24 rounded-xl object-cover bg-[#EDE7DC]"
                  />
                </button>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] font-semibold text-[#493528]">
                    <Sparkles className="w-3 h-3 text-[#B69A63]" />
                    <span>Chef Recommended</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(specialHighlight)}
                    className="text-left block w-full"
                  >
                    <h3 className="font-display text-[16px] font-semibold text-[#20201E] leading-tight truncate">
                      {specialHighlight.name}
                    </h3>
                  </button>
                  <div>
                    <FoodRatingBadge
                      item={specialHighlight}
                      compact
                      userRated={myRatings[specialHighlight.id]?.rating}
                      onRateClick={onRateItem}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="font-mono text-[15px] font-bold text-[#20201E]">
                      ₹{specialHighlight.price}
                    </span>
                    <SwiggyAddButton
                      item={specialHighlight}
                      quantity={getCartQty(specialHighlight.id)}
                      size="sm"
                      onAdd={() => addToCart(specialHighlight, 1)}
                      onIncrement={() => addToCart(specialHighlight, 1)}
                      onDecrement={() =>
                        getCartQty(specialHighlight.id) <= 1
                          ? removeFromCart(specialHighlight.id)
                          : updateCartQuantity(specialHighlight.id, getCartQty(specialHighlight.id) - 1)
                      }
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 5. Best Selling Swiggy-Style List Cards */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[#20201E]">Best Selling</h2>
              <button
                type="button"
                onClick={() => onSelectDietary('bestseller')}
                className="text-[12px] font-semibold text-[#596B45] hover:underline"
              >
                View all
              </button>
            </div>

            <div className="space-y-3">
              {bestSellingList.map((dish) => {
                const qty = getCartQty(dish.id);
                return (
                  <div
                    key={dish.id}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                      onOpenDetail(dish);
                    }}
                    className="bg-white rounded-2xl border border-[#E2DBD0] p-3.5 flex items-start justify-between gap-3.5 cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <DietaryMark isVeg={dish.isVeg} />
                        {dish.isBestseller && (
                          <span className="text-[10px] font-bold text-[#EE741F] bg-[#FFF3E8] px-1.5 py-0.5 rounded">
                            Bestseller
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenDetail(dish)}
                        className="text-left block w-full"
                      >
                        <h3 className="text-[14px] font-semibold text-[#20201E] leading-snug line-clamp-2">
                          {dish.name}
                        </h3>
                      </button>
                      <div className="font-mono text-[14px] font-bold text-[#20201E]">
                        ₹{dish.price}
                      </div>
                      <div>
                        <FoodRatingBadge
                          item={dish}
                          compact
                          userRated={myRatings[dish.id]?.rating}
                          onRateClick={onRateItem}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-center pb-1">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(dish)}
                        className="block"
                        aria-label={`View details for ${dish.name}`}
                      >
                        <img
                          src={dish.image}
                          alt={dish.name}
                          width={800}
                          height={600}
                          loading="lazy"
                          className="w-24 h-24 rounded-2xl object-cover bg-[#EDE7DC] shadow-sm"
                        />
                      </button>
                      <SwiggyAddButton
                        item={dish}
                        quantity={qty}
                        size="sm"
                        floating
                        onAdd={() => addToCart(dish, 1)}
                        onIncrement={() => addToCart(dish, 1)}
                        onDecrement={() =>
                          qty <= 1 ? removeFromCart(dish.id) : updateCartQuantity(dish.id, qty - 1)
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
