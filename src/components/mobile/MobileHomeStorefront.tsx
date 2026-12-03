import React from 'react';
import { useDemo } from '../../context/DemoContext';
import type { MenuItem } from '../../types';
import { DietaryMark, SwiggyAddButton } from '../menu/SwiggyDishAction';
import { FoodRatingBadge } from '../menu/FoodRatingBadge';
import { MenuDishCard } from '../menu/MenuDishCard';
import type { DietaryFilterType } from '../../utils/menuFilter';
import { formatTableLabel } from '../../utils/tableDisplay';
import {
  Search,
  Sparkles,
  QrCode,
  ClipboardList,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal
} from 'lucide-react';

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  'Kerala Breakfast': 'Breakfast',
  'Malabar Specials': 'Malabar',
  'Kerala Seafood': 'Seafood',
  'Kerala Meals': 'Sadya',
  'Snacks & Street Food': 'Snacks',
  'Kerala Desserts': 'Desserts',
  Beverages: 'Drinks',
  Biriyani: 'Biriyani',
  Starters: 'Starters',
  Grills: 'Grills',
  'Main Course': 'Main Course'
};

interface MobileHomeStorefrontProps {
  categoriesList: string[];
  selectedCategory: string;
  selectedCollectionTitle: string | null;
  dietaryFilter: DietaryFilterType;
  searchQuery: string;
  filteredItems: MenuItem[];
  hasActiveFilter: boolean;
  batchSize: number;
  extraShown: number;
  onSearchChange: (q: string) => void;
  onSelectCategory: (cat: string) => void;
  onSelectDietary: (diet: DietaryFilterType) => void;
  onResetFilters: () => void;
  onViewMore: () => void;
  onShowLess: () => void;
  onOpenDetail: (item: MenuItem) => void;
  onRateItem: (item: MenuItem) => void;
  onOpenMyOrders: () => void;
  tableOrderCount: number;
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
  onSearchChange,
  onSelectCategory,
  onSelectDietary,
  onResetFilters,
  onViewMore,
  onShowLess,
  onOpenDetail,
  onRateItem,
  onOpenMyOrders,
  tableOrderCount
}) => {
  const {
    categories,
    menuItems,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    myRatings,
    currentTable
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

  const isSearching = searchQuery.trim().length > 0;
  const tableDisplayLabel = formatTableLabel(currentTable);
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
      {/* Compact Table Strip + What I Ordered */}
      <div className="bg-white rounded-2xl border border-[#E2DBD0] px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <QrCode className="w-4 h-4 text-[#596B45] shrink-0" />
          <span className="text-[12px] font-semibold text-[#20201E] truncate">
            {tableDisplayLabel ? `Ordering for ${tableDisplayLabel}` : 'Select your dining table'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenMyOrders}
          className="px-2.5 py-1.5 rounded-lg bg-[#20201E] text-[#F7F4EE] text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>My Orders{tableOrderCount > 0 ? ` (${tableOrderCount})` : ''}</span>
        </button>
      </div>

      {/* 1. Pill Search Bar */}
      <form
        onSubmit={(e) => e.preventDefault()}
        className="flex items-center gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#77736D] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search biryani, appam, sadya..."
            aria-label="Search Kerala dishes"
            className="w-full pl-9 pr-14 py-2.5 rounded-full bg-white border border-[#E2DBD0] text-[13px] text-[#20201E] placeholder:text-[#77736D] focus:border-[#596B45] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#596B45]"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Veg / Non-Veg Filter above Food Categories */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E2DBD0]">
        <div
          role="tablist"
          aria-label="Filter menu by Veg or Non-Veg"
          className="flex items-center gap-5"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Veg', isVeg: true },
              { id: 'non-veg', label: 'Non-Veg', isVeg: false }
            ] as { id: DietaryFilterType; label: string; isVeg?: boolean }[]
          ).map((opt) => {
            const active = dietaryFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDietary(opt.id)}
                className={`pb-2.5 -mb-px border-b-2 text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'border-[#596B45] text-[#20201E]'
                    : 'border-transparent text-[#77736D]'
                }`}
              >
                {opt.isVeg !== undefined && <DietaryMark isVeg={opt.isVeg} />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={onResetFilters}
            className="pb-2.5 text-[12px] font-semibold text-[#596B45] hover:underline shrink-0"
          >
            Reset
          </button>
        )}
      </div>

      {/* 2. Categories Square Icon Strip (No pill-style toggles) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[18px] font-semibold text-[#20201E]">Categories</h2>
          {!hasActiveFilter && (
            <button
              type="button"
              onClick={() => onSelectCategory(categories[0]?.name || 'Kerala Breakfast')}
              className="text-[12px] font-semibold text-[#596B45] hover:underline"
            >
              Browse menu
            </button>
          )}
        </div>

        <div className="flex items-start gap-3 overflow-x-auto pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className="flex flex-col items-center gap-1.5 shrink-0 w-16 text-center"
          >
            <div
              className={`w-16 h-16 rounded-2xl overflow-hidden bg-[#EDE7DC] border p-1 transition-colors ${
                selectedCategory === 'All'
                  ? 'border-[#596B45] ring-2 ring-[#596B45]/25'
                  : 'border-[#E2DBD0]'
              }`}
            >
              <img
                src="/images/menu/kerala-sadya-banana-leaf.webp"
                alt="All Menu"
                width={800}
                height={600}
                loading="lazy"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <span
              className={`text-[11px] leading-tight truncate w-full ${
                selectedCategory === 'All' ? 'font-bold text-[#596B45]' : 'font-medium text-[#20201E]'
              }`}
            >
              All
            </span>
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(active ? 'All' : cat.name)}
                className="flex flex-col items-center gap-1.5 shrink-0 w-16 text-center"
              >
                <div
                  className={`w-16 h-16 rounded-2xl overflow-hidden bg-[#EDE7DC] border p-1 transition-colors ${
                    active ? 'border-[#596B45] ring-2 ring-[#596B45]/25' : 'border-[#E2DBD0]'
                  }`}
                >
                  <img
                    src={cat.bannerImage}
                    alt={cat.name}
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
                  {SHORT_CATEGORY_LABELS[cat.name] || cat.name}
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
            <h2
              id={selectedCategory !== 'All' ? `cat-${selectedCategory}` : undefined}
              className="font-display text-[18px] font-semibold text-[#20201E]"
            >
              {selectedCollectionTitle ||
                (selectedCategory !== 'All' ? selectedCategory : 'Menu Selection')}
            </h2>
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
                    className="w-[152px] shrink-0 bg-white rounded-2xl border border-[#E2DBD0] p-2.5 flex flex-col justify-between gap-2"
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
              <div className="bg-white rounded-2xl border border-[#E2DBD0] p-3.5 flex items-center gap-3.5">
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
                    className="bg-white rounded-2xl border border-[#E2DBD0] p-3.5 flex items-start justify-between gap-3.5"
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
