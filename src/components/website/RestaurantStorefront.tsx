import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { WebsiteConfig, MenuItem, Order } from '../../types';
import { REGIONAL_COLLECTIONS } from '../../data/initialData';
import { openRazorpayModal } from '../../utils/razorpayCheckout';
import confetti from 'canvas-confetti';
import { Reveal } from '../common/Reveal';
import { BrandLogo } from '../common/BrandLogo';
import { MobileHomeStorefront } from '../mobile/MobileHomeStorefront';
import { HomepageHero } from './HomepageHero';
import { DietaryMark, SwiggyAddButton } from '../menu/SwiggyDishAction';
import { FoodRatingBadge } from '../menu/FoodRatingBadge';
import { FoodRatingModal } from '../menu/FoodRatingModal';
import { FoodDetailDialog } from '../menu/FoodDetailDialog';
import { TableOrderDialog } from '../menu/CartCheckoutDialog';
import { MyTableOrdersDialog } from '../menu/MyTableOrdersDialog';
import { MenuDishCard } from '../menu/MenuDishCard';
import {
  buildDisplayCategories,
  filterMenuItems,
  type DietaryFilterType
} from '../../utils/menuFilter';
import { formatTableLabel } from '../../utils/tableDisplay';
import {
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  Sparkles,
  ChefHat,
  UtensilsCrossed,
  ClipboardList,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  X
} from 'lucide-react';

function getResponsiveBatchSize(): number {
  if (typeof window === 'undefined') return 10;
  if (window.innerWidth >= 1280) return 10;
  if (window.innerWidth >= 1024) return 8;
  if (window.innerWidth >= 768) return 6;
  return 4;
}

interface RestaurantStorefrontProps {
  config?: WebsiteConfig;
  showPlatformPortalStrip?: boolean;
  simplifiedDesktop?: boolean;
}

export const RestaurantStorefront: React.FC<RestaurantStorefrontProps> = ({
  config,
  showPlatformPortalStrip = true,
  simplifiedDesktop = false
}) => {
  const {
    authUser,
    posStatus,
    getPermittedRouteForRole,
    websiteConfig,
    categories: categoryObjects,
    menuItems,
    tables,
    orders,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    cartTotal,
    cartTax,
    cartGrandTotal,
    placeOrder,
    initiateRazorpayPayment,
    verifyRazorpayPayment,
    recordRazorpayFailure,
    switchOrderToCounter,
    clearCart,
    showNotificationPopup,
    setActiveOrderId,
    guestProfile,
    myRatings,
    submitFoodRating,
    currentTable,
    setCurrentTable,
    setActiveWorkspace,
    requestedMenuCategory,
    setRequestedMenuCategory,
    requestedCollection,
    setRequestedCollection,
    requestedSearchQuery,
    setRequestedSearchQuery,
    requestedDetailItem,
    setRequestedDetailItem,
    requestedDietary,
    setRequestedDietary
  } = useDemo();
  const cartQuantity = cart.reduce((total, item) => total + item.quantity, 0);
  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );

  const selectedCategory = requestedMenuCategory || 'All';
  const selectedCollection = requestedCollection;
  const dietaryFilter: DietaryFilterType = requestedDietary || 'all';
  const searchQuery = requestedSearchQuery || '';
  const [batchSize, setBatchSize] = useState<number>(() => getResponsiveBatchSize());
  const [extraShownBySection, setExtraShownBySection] = useState<Record<string, number>>({});
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const activeDetailItem = detailItem ?? requestedDetailItem;
  const [ratingTarget, setRatingTarget] = useState<MenuItem | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState<boolean>(false);
  const [myOrdersModalOpen, setMyOrdersModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const syncBatch = () => setBatchSize(getResponsiveBatchSize());
    const mqTablet = window.matchMedia('(min-width: 768px)');
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqLargeDesktop = window.matchMedia('(min-width: 1280px)');
    mqTablet.addEventListener('change', syncBatch);
    mqDesktop.addEventListener('change', syncBatch);
    mqLargeDesktop.addEventListener('change', syncBatch);
    return () => {
      mqTablet.removeEventListener('change', syncBatch);
      mqDesktop.removeEventListener('change', syncBatch);
      mqLargeDesktop.removeEventListener('change', syncBatch);
    };
  }, []);

  const handleExploreMenu = () => {
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const target = document.getElementById(isMobile ? 'home-menu-mobile' : 'home-menu-desktop');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToMenuArea = () => {
    setTimeout(() => handleExploreMenu(), 60);
  };

  const activeConfig = config || websiteConfig;

  const displayCategories = useMemo(
    () => buildDisplayCategories(categoryObjects, menuItems),
    [categoryObjects, menuItems]
  );

  const tableDisplayLabel = formatTableLabel(currentTable);

  const tableOrders = useMemo(
    () => (currentTable ? orders.filter((o) => o.tableNumber === currentTable) : []),
    [orders, currentTable]
  );

  const activeCollectionObj = useMemo(
    () => REGIONAL_COLLECTIONS.find((c) => c.id === selectedCollection) || null,
    [selectedCollection]
  );

  const filteredItems = useMemo(
    () =>
      filterMenuItems(menuItems, {
        selectedCategory,
        selectedCollection,
        dietaryFilter,
        searchQuery
      }),
    [menuItems, selectedCategory, selectedCollection, dietaryFilter, searchQuery]
  );

  const groupedFilteredSections = useMemo(() => {
    if (selectedCategory !== 'All' && !selectedCollection && filteredItems.length > 0) {
      return [[selectedCategory, filteredItems]] as [string, MenuItem[]][];
    }
    const groups = new Map<string, MenuItem[]>();
    filteredItems.forEach((item) => {
      const list = groups.get(item.category) || [];
      list.push(item);
      groups.set(item.category, list);
    });
    return Array.from(groups.entries());
  }, [filteredItems, selectedCategory, selectedCollection]);

  const hasActiveFilter = Boolean(
    searchQuery.trim() ||
      selectedCategory !== 'All' ||
      selectedCollection !== null ||
      dietaryFilter !== 'all'
  );

  const handleSelectCategory = (cat: string) => {
    setRequestedCollection(null);
    setRequestedMenuCategory(cat === 'All' ? null : cat);
    setExtraShownBySection({});
  };

  const handleClearCategory = () => {
    setRequestedCollection(null);
    setRequestedMenuCategory(null);
    setExtraShownBySection({});
  };

  const handleSelectDietary = (diet: DietaryFilterType) => {
    setRequestedDietary(diet === 'all' ? null : diet);
    setExtraShownBySection({});
  };

  const handleSelectCollection = (colId: string | null) => {
    setRequestedMenuCategory(null);
    setRequestedCollection(colId);
    setExtraShownBySection({});
    if (colId) scrollToMenuArea();
  };

  const handleResetFilters = () => {
    setRequestedSearchQuery(null);
    setRequestedMenuCategory(null);
    setRequestedCollection(null);
    setRequestedDietary(null);
    setExtraShownBySection({});
  };

  const handleViewMore = (sectionKey: string) => {
    setExtraShownBySection((prev) => ({
      ...prev,
      [sectionKey]: (prev[sectionKey] || 0) + batchSize
    }));
  };

  const handleShowLess = (sectionKey: string) => {
    setExtraShownBySection((prev) => {
      const next = { ...prev };
      delete next[sectionKey];
      return next;
    });
    const el = sectionRefs.current[sectionKey];
    if (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top < 140) {
        window.scrollTo({
          top: Math.max(0, window.scrollY + rect.top - 130),
          behavior: 'smooth'
        });
      }
    }
  };

  const launchRazorpayForOrder = async (savedOrder: Order): Promise<{ ok: boolean; error?: string }> => {
    const init = await initiateRazorpayPayment(savedOrder.id, savedOrder.publicToken);
    if (!init.ok || !init.razorpayOrderId || !init.keyId) {
      return { ok: false, error: init.error || 'Unable to start online payment.' };
    }

    const orderForCheckout = init.order || savedOrder;
    clearCart();
    setOrderModalOpen(false);
    setActiveOrderId(orderForCheckout.id);
    setActiveWorkspace('tracking');

    try {
      await openRazorpayModal({
        keyId: init.keyId,
        razorpayOrderId: init.razorpayOrderId,
        amount: init.amount || Math.round(orderForCheckout.total * 100),
        currency: init.currency || 'INR',
        orderNumber: orderForCheckout.id,
        tableNumber: orderForCheckout.tableNumber,
        customerName: orderForCheckout.customerName,
        onSuccess: async (rpPayload) => {
          const verified = await verifyRazorpayPayment(orderForCheckout.id, {
            token: orderForCheckout.publicToken,
            ...rpPayload
          });
          if (verified.ok) {
            try {
              confetti({
                particleCount: 70,
                spread: 55,
                origin: { y: 0.65 }
              });
            } catch {
              // confetti fallback
            }
            showNotificationPopup({
              title: 'Payment completed.',
              message: 'Your order has been received.',
              subtext: `Order #${orderForCheckout.id} · Table ${orderForCheckout.tableNumber}`,
              tone: 'success'
            });
          } else {
            showNotificationPopup({
              title: "Payment wasn't completed.",
              message: 'Please try again.',
              subtext: `Order #${orderForCheckout.id} · Table ${orderForCheckout.tableNumber}`,
              tone: 'error',
              primaryAction: {
                label: 'Retry Payment',
                onClick: () => void launchRazorpayForOrder(orderForCheckout)
              },
              secondaryLabel: 'Close'
            });
          }
        },
        onFailure: async (reason) => {
          await recordRazorpayFailure(orderForCheckout.id, orderForCheckout.publicToken, reason);
          showNotificationPopup({
            title: "Payment wasn't completed.",
            message: 'Please try again.',
            subtext: `Order #${orderForCheckout.id} · Table ${orderForCheckout.tableNumber}`,
            tone: 'error',
            primaryAction: {
              label: 'Retry Payment',
              onClick: () => void launchRazorpayForOrder(orderForCheckout)
            },
            secondaryLabel: 'Close'
          });
        },
        onDismiss: async () => {
          await recordRazorpayFailure(
            orderForCheckout.id,
            orderForCheckout.publicToken,
            'cancelled'
          );
          showNotificationPopup({
            title: "Payment wasn't completed.",
            message: 'Please try again.',
            subtext: `Order #${orderForCheckout.id} · Table ${orderForCheckout.tableNumber}`,
            tone: 'warning',
            primaryAction: {
              label: 'Retry Payment',
              onClick: () => void launchRazorpayForOrder(orderForCheckout)
            },
            secondaryLabel: 'Close'
          });
        }
      });
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to open Razorpay Checkout.';
      await recordRazorpayFailure(orderForCheckout.id, orderForCheckout.publicToken, msg);
      showNotificationPopup({
        title: "Payment wasn't completed.",
        message: 'Please try again.',
        subtext: `Order #${orderForCheckout.id} · Table ${orderForCheckout.tableNumber}`,
        tone: 'error',
        primaryAction: {
          label: 'Retry Payment',
          onClick: () => void launchRazorpayForOrder(orderForCheckout)
        },
        secondaryLabel: 'Close'
      });
      return { ok: false, error: msg };
    }
  };

  const handleOrderSubmit = async (payload: {
    paymentMethod: 'PAY_AT_COUNTER' | 'RAZORPAY';
    orderType?: 'dine-in';
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    specialInstructions?: string;
    idempotencyKey?: string;
  }): Promise<{ ok: boolean; error?: string; pendingOrderId?: string; pendingOrderToken?: string }> => {
    if (cart.length === 0) {
      return { ok: false, error: 'Please select at least one dish.' };
    }
    if (isSubmitting) {
      return { ok: false, error: 'Submission in progress.' };
    }
    setIsSubmitting(true);
    const res = await placeOrder({
      paymentMethod: payload.paymentMethod,
      orderType: payload.orderType,
      tableNumber: payload.tableNumber,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      specialInstructions: payload.specialInstructions,
      idempotencyKey: payload.idempotencyKey
    });

    if (!res.ok || !res.orderId || !res.order) {
      setIsSubmitting(false);
      return { ok: false, error: res.error };
    }

    if (payload.paymentMethod === 'RAZORPAY') {
      const rpResult = await launchRazorpayForOrder(res.order);
      setIsSubmitting(false);
      if (!rpResult.ok) {
        return {
          ok: false,
          error: rpResult.error,
          pendingOrderId: res.order.id,
          pendingOrderToken: res.order.publicToken
        };
      }
      return { ok: true };
    }

    setIsSubmitting(false);
    setOrderModalOpen(false);
    setActiveWorkspace('tracking');
    try {
      confetti({
        particleCount: 70,
        spread: 55,
        origin: { y: 0.65 }
      });
    } catch {
      // confetti fallback
    }
    showNotificationPopup({
      title: 'Order placed successfully.',
      message: 'Please pay at the counter.',
      subtext: `Order #${res.order.id} · Table ${res.order.tableNumber}`,
      tone: 'info'
    });
    return { ok: true };
  };

  const handleSwitchPendingToCounter = async (orderId: string, token?: string) => {
    setIsSubmitting(true);
    const res = await switchOrderToCounter(orderId, token);
    setIsSubmitting(false);
    if (res.ok && res.order) {
      setOrderModalOpen(false);
      setActiveWorkspace('tracking');
      showNotificationPopup({
        title: 'Order placed successfully.',
        message: 'Please pay at the counter.',
        subtext: `Order #${res.order.id} · Table ${res.order.tableNumber}`,
        tone: 'info'
      });
    }
    return { ok: res.ok, error: res.error };
  };

  const malabarDishesAll = useMemo(
    () => menuItems.filter((m) => m.category === 'Malabar Specials' && m.isAvailable),
    [menuItems]
  );

  const todaysSpecials = useMemo(
    () => menuItems.filter((m) => m.isTodaySpecial && m.isAvailable).slice(0, 4),
    [menuItems]
  );

  const bestsellingBiryanisAll = useMemo(
    () => menuItems.filter((m) => m.isAvailable && m.name.toLowerCase().includes('biryani')),
    [menuItems]
  );

  const seafoodCollectionAll = useMemo(
    () => menuItems.filter((m) => m.category === 'Kerala Seafood' && m.isAvailable),
    [menuItems]
  );

  const keralaMealsAll = useMemo(
    () => menuItems.filter((m) => m.category === 'Kerala Meals' && m.isAvailable),
    [menuItems]
  );

  const breakfastSpecialsAll = useMemo(
    () => menuItems.filter((m) => m.category === 'Kerala Breakfast' && m.isAvailable),
    [menuItems]
  );

  const snacksAndDessertsAndDrinksAll = useMemo(
    () =>
      menuItems.filter(
        (m) =>
          m.isAvailable &&
          (m.category === 'Snacks & Street Food' ||
            m.category === 'Kerala Desserts' ||
            m.category === 'Beverages')
      ),
    [menuItems]
  );

  const chefRecommendations = useMemo(
    () => menuItems.filter((m) => m.isChefSpecial && m.isAvailable).slice(0, 4),
    [menuItems]
  );

  const customerFavourites = useMemo(
    () => menuItems.filter((m) => m.isBestseller && m.isAvailable).slice(0, 6),
    [menuItems]
  );

  const getCartQty = (id: string) => cart.find((c) => c.menuItem.id === id)?.quantity || 0;

  const renderDishAction = (item: MenuItem) => {
    const qty = getCartQty(item.id);
    return (
      <SwiggyAddButton
        item={item}
        quantity={qty}
        onAdd={() => addToCart(item, 1)}
        onIncrement={() => addToCart(item, 1)}
        onDecrement={() => (qty <= 1 ? removeFromCart(item.id) : updateCartQuantity(item.id, qty - 1))}
      />
    );
  };

  const renderDishCard = (dish: MenuItem) => {
    const qty = getCartQty(dish.id);
    return (
      <MenuDishCard
        key={dish.id}
        item={dish}
        qtyInOrder={qty}
        userRated={myRatings[dish.id]?.rating}
        onAdd={() => addToCart(dish, 1)}
        onIncrement={() => addToCart(dish, 1)}
        onDecrement={() => (qty <= 1 ? removeFromCart(dish.id) : updateCartQuantity(dish.id, qty - 1))}
        onOpenDetail={setDetailItem}
        onRateClick={setRatingTarget}
      />
    );
  };

  const renderSectionPagination = (sectionKey: string, totalCount: number, defaultVisible: number) => {
    const extra = extraShownBySection[sectionKey] || 0;
    const shownCount = Math.min(totalCount, defaultVisible + extra);
    const remaining = totalCount - shownCount;
    const hasMore = remaining > 0;
    const isExpanded = extra > 0 && totalCount > defaultVisible;

    if (!hasMore && !isExpanded) return null;

    return (
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {hasMore && (
          <button
            type="button"
            onClick={() => handleViewMore(sectionKey)}
            className="px-6 py-3 rounded-xl bg-white hover:bg-[#EDE7DC]/70 text-[#20201E] border border-[#E2DBD0] hover:border-[#B69A63] text-[14px] font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
          >
            <span>View More</span>
            <span className="text-[12px] font-mono text-[#77736D]">
              (+{Math.min(batchSize, remaining)} of {remaining})
            </span>
            <ChevronDown className="w-4 h-4 text-[#596B45]" />
          </button>
        )}
        {isExpanded && (
          <button
            type="button"
            onClick={() => handleShowLess(sectionKey)}
            className="px-6 py-3 rounded-xl bg-[#EDE7DC]/80 hover:bg-[#EDE7DC] text-[#493528] border border-[#E2DBD0] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <span>Show Less</span>
            <ChevronUp className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  };

  const malabarVisible = malabarDishesAll.slice(0, 3 + (extraShownBySection['malabar-home'] || 0));
  const biryanisVisible = bestsellingBiryanisAll.slice(0, 4 + (extraShownBySection['biryani-home'] || 0));
  const seafoodVisible = seafoodCollectionAll.slice(0, 3 + (extraShownBySection['seafood-home'] || 0));
  const mealsVisible = keralaMealsAll.slice(0, 3 + (extraShownBySection['meals-home'] || 0));
  const breakfastVisible = breakfastSpecialsAll.slice(0, 3 + (extraShownBySection['breakfast-home'] || 0));
  const snacksDrinksVisible = snacksAndDessertsAndDrinksAll.slice(
    0,
    4 + (extraShownBySection['snacks-home'] || 0)
  );

  return (
    <div className="bg-[#F7F4EE] text-[#20201E]">
      {/* Minimal Editorial Hero Section (mobile-only on simplified desktop landing) */}
      {simplifiedDesktop ? (
        <div className="md:hidden">
          <HomepageHero onExploreMenu={handleExploreMenu} />
        </div>
      ) : (
        <HomepageHero onExploreMenu={handleExploreMenu} />
      )}

      {/* Mobile Home Storefront Menu Discovery & Inline Ordering */}
      <MobileHomeStorefront
        selectedCategory={selectedCategory}
        selectedCollectionTitle={activeCollectionObj?.title || null}
        dietaryFilter={dietaryFilter}
        searchQuery={searchQuery}
        filteredItems={filteredItems}
        hasActiveFilter={hasActiveFilter}
        batchSize={batchSize}
        extraShown={extraShownBySection['mobile-filtered'] || 0}
        onSelectCategory={handleSelectCategory}
        onClearCategory={handleClearCategory}
        onSelectDietary={handleSelectDietary}
        onResetFilters={handleResetFilters}
        onViewMore={() => handleViewMore('mobile-filtered')}
        onShowLess={() => handleShowLess('mobile-filtered')}
        onOpenDetail={setDetailItem}
        onRateItem={setRatingTarget}
      />

      {/* Desktop & Tablet Editorial Storefront */}
      <div className="hidden md:block pb-28">

        {/* 1. RESTAURANT INTRODUCTION */}
        {!simplifiedDesktop && (
        <section className="editorial-section border-b border-[#E2DBD0]">
          <div className="editorial-container">
            <Reveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <div className="type-eyebrow text-[#596B45]">
                    Our Heritage Kitchen · <span className="font-malayalam">അടുക്കള</span>
                  </div>
                  <h2 className="type-section text-[#20201E]">
                    Homemade Kerala warmth, from Malabar coasts to Travancore kitchens.
                  </h2>
                  <p className="type-body text-[#77736D]">
                    In Malayalam, <strong className="font-semibold text-[#493528]">അടുക്കള (Adukkala)</strong> means the hearth of the home—where morning puttu steams in brass cylinders, kudampuli fish curry simmers in seasoned clay chattis, and Kaima rice dum biryanis perfume the courtyard.
                  </p>
                  <p className="type-body text-[#77736D]">
                    Inspired by the culinary traditions of Kozhikode, Thalassery, Kannur, Wayanad, Kochi, Alappuzha, Kottayam, and Thrissur, every recipe honours freshly pressed coconut milk, Tellicherry pepper, and pure coconut oil.
                  </p>

                  <div className="grid grid-cols-3 gap-6 pt-8 border-t border-[#E2DBD0]">
                    <div>
                      <div className="font-display text-3xl sm:text-4xl font-semibold text-[#493528]">7</div>
                      <div className="text-[14px] text-[#77736D] mt-1">Culinary Courses</div>
                    </div>
                    <div>
                      <div className="font-display text-3xl sm:text-4xl font-semibold text-[#493528]">8</div>
                      <div className="text-[14px] text-[#77736D] mt-1">Regional Collections</div>
                    </div>
                    <div>
                      <div className="font-display text-3xl sm:text-4xl font-semibold text-[#493528]">
                        {menuItems.length}
                      </div>
                      <div className="text-[14px] text-[#77736D] mt-1">Authentic Dishes</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6 grid grid-cols-2 gap-5 sm:gap-7 items-start">
                  <div className="overflow-hidden rounded-2xl bg-[#EDE7DC]">
                    <img
                      src="/images/menu/kerala-sadya-banana-leaf.webp"
                      alt="Traditional Kerala Sadya served on a fresh green banana leaf"
                      width={800}
                      height={600}
                      className="w-full h-72 sm:h-96 object-cover hover:scale-105 transition-transform duration-700"
                      loading="lazy"
                    />
                  </div>
                  <div className="overflow-hidden rounded-2xl bg-[#EDE7DC] mt-10 sm:mt-16">
                    <img
                      src="/images/menu/karimeen-pollichathu.webp"
                      alt="Karimeen Pollichathu wrapped in charred banana leaf"
                      width={800}
                      height={600}
                      className="w-full h-72 sm:h-96 object-cover hover:scale-105 transition-transform duration-700"
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
        )}

        {/* 2. MENU BROWSER, SEARCH, FILTERS & POPULAR MALABAR DISHES */}
        <section
          id="home-menu-desktop"
          className={
            simplifiedDesktop
              ? 'py-7 lg:py-9 bg-[#F7F4EE] scroll-mt-24'
              : 'editorial-section bg-[#EDE7DC]/55 border-b border-[#E2DBD0] scroll-mt-24'
          }
        >
          <div
            className={
              simplifiedDesktop
                ? 'w-full max-w-[1400px] mx-auto px-4 md:px-8 lg:px-10 space-y-7 lg:space-y-8'
                : 'editorial-container space-y-10'
            }
          >
            {/* Integrated Dine-In Menu Controls */}
            <div className="bg-white rounded-xl border border-[#E2DBD0] shadow-[0_1px_4px_rgba(32,32,30,0.04)] p-5 lg:p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                {simplifiedDesktop ? (
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h1 className="font-display text-[26px] lg:text-[30px] font-semibold text-[#20201E] leading-none">
                      Menu
                    </h1>
                    <span className="text-[13px] text-[#77736D]">
                      {tableDisplayLabel
                        ? `Ordering for ${tableDisplayLabel} · Freshly prepared to order`
                        : 'Authentic Kerala dishes · Freshly prepared to order'}
                    </span>
                  </div>
                ) : (
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#596B45] font-semibold">
                    ADUKKALA Dine-In Kitchen Menu
                  </div>
                )}

                <div className="flex items-center gap-2.5 shrink-0">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-3 py-2 rounded-lg border border-[#E2DBD0] hover:border-[#B69A63] text-[13px] font-medium text-[#493528] bg-[#F7F4EE] hover:bg-[#EDE7DC] transition-colors whitespace-nowrap"
                    >
                      Clear Filters
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setMyOrdersModalOpen(true)}
                    className="px-4 py-2 rounded-lg bg-[#20201E] hover:bg-[#596B45] text-[#F7F4EE] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>
                      What I Ordered{tableOrders.length > 0 ? ` (${tableOrders.length})` : ''}
                    </span>
                  </button>
                </div>
              </div>

              {/* Categories Heading (Left) + Veg / Non-Veg Filter (Right) on Same Row */}
              <div className="pt-4 border-t border-[#E2DBD0]/80 space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-[#E2DBD0] pb-2.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="font-display text-[20px] font-semibold text-[#20201E]">
                      Categories
                    </h2>
                    {selectedCategory !== 'All' && !selectedCollection && (
                      <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-0.5 rounded-full bg-[#596B45]/12 border border-[#596B45]/35 text-[12px] font-semibold text-[#20201E]">
                        <span>{selectedCategory}</span>
                        <button
                          type="button"
                          onClick={handleClearCategory}
                          aria-label={`Clear ${selectedCategory} category`}
                          title="Clear selected category"
                          className="w-5 h-5 rounded-full inline-flex items-center justify-center text-[#493528] hover:bg-[#596B45] hover:text-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45] transition-colors"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                  </div>

                  <div
                    role="group"
                    aria-label="Filter menu by Veg or Non-Veg"
                    className="flex items-center gap-4"
                  >
                    <button
                      type="button"
                      aria-pressed={dietaryFilter === 'veg'}
                      onClick={() =>
                        handleSelectDietary(dietaryFilter === 'veg' ? 'all' : 'veg')
                      }
                      className={`text-[14px] font-semibold inline-flex items-center gap-1.5 pb-1 border-b-2 transition-colors ${
                        dietaryFilter === 'veg'
                          ? 'border-[#596B45] text-[#20201E]'
                          : 'border-transparent text-[#77736D] hover:text-[#20201E]'
                      }`}
                    >
                      <DietaryMark isVeg={true} />
                      <span>Veg</span>
                    </button>

                    <span aria-hidden="true" className="h-4 w-px bg-[#E2DBD0]" />

                    <button
                      type="button"
                      aria-pressed={dietaryFilter === 'non-veg'}
                      onClick={() =>
                        handleSelectDietary(dietaryFilter === 'non-veg' ? 'all' : 'non-veg')
                      }
                      className={`text-[14px] font-semibold inline-flex items-center gap-1.5 pb-1 border-b-2 transition-colors ${
                        dietaryFilter === 'non-veg'
                          ? 'border-[#596B45] text-[#20201E]'
                          : 'border-transparent text-[#77736D] hover:text-[#20201E]'
                      }`}
                    >
                      <DietaryMark isVeg={false} />
                      <span>Non-Veg</span>
                    </button>
                  </div>
                </div>

                {/* Food Categories Below Header (No pill-style toggles) */}
                {!posStatus.posOpen && !isOperationsUser && (
                  <div
                    role="status"
                    className="p-4 rounded-xl bg-[#20201E] text-[#F7F4EE] border border-[#B69A63]/40 text-[14px] font-medium text-center"
                  >
                    Restaurant ordering is currently closed. Please check back later.
                  </div>
                )}

                <div className="grid grid-cols-4 xl:grid-cols-8 gap-2.5 lg:gap-3">
                  {displayCategories.map((cat) => {
                    const active = selectedCategory === cat.value && !selectedCollection;
                    return (
                      <div
                        key={cat.value}
                        className={`flex items-center rounded-xl border transition-colors ${
                          active
                            ? 'border-[#596B45] bg-[#596B45]/10 text-[#20201E]'
                            : 'border-[#E2DBD0] bg-[#F7F4EE]/70 hover:bg-[#EDE7DC]/70 text-[#20201E]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectCategory(active ? 'All' : cat.value)}
                          className="flex-1 min-w-0 flex items-center gap-2.5 p-2 text-left rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45]"
                        >
                          <img
                            src={cat.bannerImage}
                            alt={cat.label}
                            width={800}
                            height={600}
                            loading="lazy"
                            className="w-9 h-9 rounded-lg object-cover shrink-0 bg-[#EDE7DC]"
                          />
                          <span className="text-[13px] font-semibold leading-tight truncate">
                            {cat.label}
                          </span>
                        </button>
                        {active && (
                          <button
                            type="button"
                            onClick={handleClearCategory}
                            aria-label={`Clear ${cat.label} category`}
                            title="Clear category"
                            className="mr-1.5 w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 text-[#493528] hover:bg-[#596B45] hover:text-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45] transition-colors"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {hasActiveFilter || simplifiedDesktop ? (
              <div className="space-y-10">
                {activeCollectionObj && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-[#E2DBD0]">
                    <div>
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#596B45] font-semibold">
                        Regional Collection · {activeCollectionObj.regionTag}
                      </span>
                      <h2 className="type-card text-[#20201E]">{activeCollectionObj.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="btn-editorial-secondary py-2 px-4 text-[13px]"
                    >
                      Show Full Homepage
                    </button>
                  </div>
                )}

                {filteredItems.length === 0 ? (
                  <div className="text-center py-16 bg-white rounded-2xl border border-[#E2DBD0] p-8 space-y-4">
                    <SlidersHorizontal className="w-10 h-10 text-[#B69A63] mx-auto" />
                    <h2 className="type-section text-[#20201E]">No items found</h2>
                    <p className="type-body text-[#77736D] max-w-md mx-auto">
                      Try clearing your search or selecting another category or dietary filter.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="btn-editorial-dark mt-2"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  groupedFilteredSections.map(([categoryName, items]) => {
                    const isSearching = searchQuery.trim().length > 0;
                    const key = `filtered-${categoryName}`;
                    const extra = extraShownBySection[key] || 0;
                    const limit = isSearching ? items.length : batchSize + extra;
                    const visibleItems = items.slice(0, limit);
                    const remaining = items.length - visibleItems.length;
                    const hasMore = !isSearching && remaining > 0;
                    const isExpanded = !isSearching && extra > 0 && items.length > batchSize;

                    return (
                      <section
                        key={categoryName}
                        ref={(el) => {
                          sectionRefs.current[key] = el;
                        }}
                        aria-labelledby={`cat-${categoryName}`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2DBD0] pb-2.5 mb-4 lg:mb-5">
                          <div className="flex items-center gap-2.5">
                            <h2
                              id={`cat-${categoryName}`}
                              className="font-display text-[24px] lg:text-[28px] font-semibold tracking-tight text-[#20201E]"
                            >
                              {categoryName}
                            </h2>
                            {selectedCategory === categoryName && !selectedCollection && (
                              <button
                                type="button"
                                onClick={handleClearCategory}
                                aria-label={`Clear ${categoryName} category`}
                                title="Clear selected category"
                                className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-[#EDE7DC] border border-[#E2DBD0] text-[#493528] hover:bg-[#596B45] hover:border-[#596B45] hover:text-[#F7F4EE] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#596B45] transition-colors"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                          <span className="text-[12px] uppercase tracking-[0.12em] text-[#77736D] font-medium">
                            {isSearching
                              ? `${items.length} ${items.length === 1 ? 'Match' : 'Matches'}`
                              : `Showing ${visibleItems.length} of ${items.length}`}
                          </span>
                        </div>

                        <div
                          className={
                            simplifiedDesktop
                              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-5 items-stretch'
                              : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 lg:gap-5 items-stretch'
                          }
                        >
                          {visibleItems.map(renderDishCard)}
                        </div>

                        {(hasMore || isExpanded) && (
                          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                            {hasMore && (
                              <button
                                type="button"
                                onClick={() => handleViewMore(key)}
                                className="px-6 py-3 rounded-xl bg-white hover:bg-[#EDE7DC]/70 text-[#20201E] border border-[#E2DBD0] hover:border-[#B69A63] text-[14px] font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
                              >
                                <span>View More</span>
                                <span className="text-[12px] font-mono text-[#77736D]">
                                  (+{Math.min(batchSize, remaining)} of {remaining})
                                </span>
                                <ChevronDown className="w-4 h-4 text-[#596B45]" />
                              </button>
                            )}
                            {isExpanded && (
                              <button
                                type="button"
                                onClick={() => handleShowLess(key)}
                                className="px-6 py-3 rounded-xl bg-[#EDE7DC]/80 hover:bg-[#EDE7DC] text-[#493528] border border-[#E2DBD0] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                              >
                                <span>Show Less</span>
                                <ChevronUp className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </section>
                    );
                  })
                )}
              </div>
            ) : (
              <Reveal>
                <div
                  ref={(el) => {
                    sectionRefs.current['malabar-home'] = el;
                  }}
                >
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div className="space-y-2.5">
                      <div className="type-eyebrow text-[#596B45]">
                        Kozhikode &amp; Thalassery · <span className="font-malayalam">മലബാർ</span>
                      </div>
                      <h2 className="type-section text-[#20201E]">Popular Malabar Dishes</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('Malabar Specials')}
                      className="btn-editorial-secondary self-start md:self-auto"
                    >
                      <span>Explore Malabar Specials</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:gap-8">
                    {malabarVisible.map(renderDishCard)}
                  </div>
                  {renderSectionPagination('malabar-home', malabarDishesAll.length, 3)}
                </div>
              </Reveal>
            )}
          </div>
        </section>

        {!simplifiedDesktop && !hasActiveFilter && (
          <>
        {/* 3. TODAY'S SPECIAL */}
        <section className="editorial-section bg-[#493528] text-[#F7F4EE]">
          <div className="editorial-container">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div className="space-y-2.5">
                  <div className="type-eyebrow text-[#B69A63]">From Today’s Adukkala Hearth</div>
                  <h2 className="type-section text-[#F7F4EE]">Today’s Special</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectDietary('special');
                    scrollToMenuArea();
                  }}
                  className="inline-flex items-center gap-2 px-7 py-4 rounded-xl border border-[#B69A63]/50 hover:bg-[#B69A63] hover:text-[#20201E] text-[#F7F4EE] text-[15px] font-semibold transition-colors self-start md:self-auto"
                >
                  <span>View All Specials</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {todaysSpecials.map((dish) => {
                  const qty = getCartQty(dish.id);
                  return (
                    <article
                      key={dish.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                        setDetailItem(dish);
                      }}
                      className="bg-[#20201E]/50 border border-white/10 rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between cursor-pointer hover:border-[#B69A63]/50 transition-colors"
                    >
                      <div className="flex items-center gap-5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setDetailItem(dish)}
                          className="shrink-0"
                          aria-label={`View details for ${dish.name}`}
                        >
                          <img
                            src={dish.image}
                            alt={dish.name}
                            width={800}
                            height={600}
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover"
                            loading="lazy"
                          />
                        </button>
                        <div className="min-w-0 space-y-2">
                          <span className="text-[13px] text-[#B69A63] font-semibold">
                            {dish.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => setDetailItem(dish)}
                            className="text-left block"
                          >
                            <h3 className="type-card text-[#F7F4EE] hover:text-[#B69A63] transition-colors">
                              {dish.name}
                            </h3>
                          </button>
                          <FoodRatingBadge
                            item={dish}
                            compact
                            userRated={myRatings[dish.id]?.rating}
                            onRateClick={setRatingTarget}
                          />
                        </div>
                      </div>
                      <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 shrink-0">
                        <span className="font-mono type-price text-[#B69A63]">₹{dish.price}</span>
                        <SwiggyAddButton
                          item={dish}
                          quantity={qty}
                          size="sm"
                          onAdd={() => addToCart(dish, 1)}
                          onIncrement={() => addToCart(dish, 1)}
                          onDecrement={() =>
                            qty <= 1 ? removeFromCart(dish.id) : updateCartQuantity(dish.id, qty - 1)
                          }
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 4. BESTSELLING BIRYANIS */}
        <section
          ref={(el) => {
            sectionRefs.current['biryani-home'] = el;
          }}
          className="editorial-section border-b border-[#E2DBD0]"
        >
          <div className="editorial-container">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div className="space-y-2.5">
                  <div className="type-eyebrow text-[#596B45]">Jeerakasala Kaima Rice</div>
                  <h2 className="type-section text-[#20201E]">Bestselling Biryanis</h2>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCollection('thalassery-biryani')}
                  className="btn-editorial-secondary self-start md:self-auto"
                >
                  <span>Thalassery Collection</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6">
                {biryanisVisible.map(renderDishCard)}
              </div>
              {renderSectionPagination('biryani-home', bestsellingBiryanisAll.length, 4)}
            </Reveal>
          </div>
        </section>

        {/* 5. FRESH SEAFOOD COLLECTION */}
        <section
          ref={(el) => {
            sectionRefs.current['seafood-home'] = el;
          }}
          className="editorial-section bg-[#EDE7DC]/55 border-b border-[#E2DBD0]"
        >
          <div className="editorial-container">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div className="space-y-2.5">
                  <div className="type-eyebrow text-[#596B45]">Alappuzha Backwaters &amp; Coast</div>
                  <h2 className="type-section text-[#20201E]">Fresh Seafood Collection</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    handleSelectCategory('Kerala Seafood');
                    scrollToMenuArea();
                  }}
                  className="btn-editorial-secondary self-start md:self-auto"
                >
                  <span>All Kerala Seafood</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:gap-8">
                {seafoodVisible.map(renderDishCard)}
              </div>
              {renderSectionPagination('seafood-home', seafoodCollectionAll.length, 3)}
            </Reveal>
          </div>
        </section>

        {/* 6. TRADITIONAL KERALA MEALS & 7. KERALA BREAKFAST SPECIALS */}
        <section className="editorial-section border-b border-[#E2DBD0]">
          <div className="editorial-container space-y-20">
            <Reveal>
              <div
                ref={(el) => {
                  sectionRefs.current['meals-home'] = el;
                }}
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                  <div className="space-y-2.5">
                    <div className="type-eyebrow text-[#596B45]">
                      Banana Leaf &amp; Matta Rice · <span className="font-malayalam">ഊണ് &amp; സദ്യ</span>
                    </div>
                    <h2 className="type-section text-[#20201E]">Traditional Kerala Meals</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectCategory('Kerala Meals');
                      scrollToMenuArea();
                    }}
                    className="btn-editorial-secondary self-start md:self-auto"
                  >
                    <span>Explore Kerala Meals</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:gap-8">
                  {mealsVisible.map(renderDishCard)}
                </div>
                {renderSectionPagination('meals-home', keralaMealsAll.length, 3)}
              </div>
            </Reveal>

            <Reveal>
              <div
                ref={(el) => {
                  sectionRefs.current['breakfast-home'] = el;
                }}
                className="pt-8 border-t border-[#E2DBD0]"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                  <div className="space-y-2.5">
                    <div className="type-eyebrow text-[#596B45]">
                      Morning Hearth · <span className="font-malayalam">പ്രഭാതഭക്ഷണം</span>
                    </div>
                    <h2 className="type-section text-[#20201E]">Kerala Breakfast Specials</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectCategory('Kerala Breakfast');
                      scrollToMenuArea();
                    }}
                    className="btn-editorial-secondary self-start md:self-auto"
                  >
                    <span>Full Breakfast Menu</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-6 lg:gap-8">
                  {breakfastVisible.map(renderDishCard)}
                </div>
                {renderSectionPagination('breakfast-home', breakfastSpecialsAll.length, 3)}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 8. SNACKS, DESSERTS & BEVERAGES + REGIONAL COLLECTIONS */}
        <section className="editorial-section bg-[#EDE7DC]/45 border-b border-[#E2DBD0]">
          <div className="editorial-container space-y-20">
            <Reveal>
              <div
                ref={(el) => {
                  sectionRefs.current['snacks-home'] = el;
                }}
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                  <div className="space-y-2.5">
                    <div className="type-eyebrow text-[#596B45]">Chayakada, Payasam &amp; Drinks</div>
                    <h2 className="type-section text-[#20201E]">Snacks, Desserts &amp; Beverages</h2>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Snacks & Street Food');
                        scrollToMenuArea();
                      }}
                      className="btn-editorial-secondary"
                    >
                      <span>Snacks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Kerala Desserts');
                        scrollToMenuArea();
                      }}
                      className="btn-editorial-secondary"
                    >
                      <span>Desserts</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Beverages');
                        scrollToMenuArea();
                      }}
                      className="btn-editorial-secondary"
                    >
                      <span>Beverages</span>
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6">
                  {snacksDrinksVisible.map(renderDishCard)}
                </div>
                {renderSectionPagination('snacks-home', snacksAndDessertsAndDrinksAll.length, 4)}
              </div>
            </Reveal>

            {/* 8 Regional Collections Showcase */}
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                <div className="type-eyebrow text-[#596B45]">Curated Regional Menus</div>
                <h2 className="type-section text-[#20201E]">Regional Food Collections</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {REGIONAL_COLLECTIONS.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => handleSelectCollection(col.id)}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden text-left bg-[#20201E]"
                  >
                    <img
                      src={col.bannerImage}
                      alt={`${col.title} — ${col.regionTag}`}
                      width={800}
                      height={600}
                      className="w-full h-full object-cover opacity-70 group-hover:scale-105 transition-transform duration-700"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#20201E] via-[#20201E]/45 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 space-y-1">
                      <div className="font-malayalam text-[14px] text-[#B69A63] font-medium">
                        {col.malayalamTitle}
                      </div>
                      <div className="type-card text-[#F7F4EE] flex items-center justify-between gap-2">
                        <span>{col.title}</span>
                        <ArrowRight className="w-4 h-4 text-[#B69A63] shrink-0" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 9. CHEF'S RECOMMENDATIONS & 10. CUSTOMER FAVOURITES */}
        <section className="editorial-section border-b border-[#E2DBD0]">
          <div className="editorial-container grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            <div className="lg:col-span-7">
              <Reveal>
                <div className="mb-10 space-y-2.5">
                  <div className="type-eyebrow text-[#596B45]">Most Ordered</div>
                  <h2 className="type-section text-[#20201E]">Customer Favourites</h2>
                </div>

                <div className="divide-y divide-[#E2DBD0] border-t border-b border-[#E2DBD0]">
                  {customerFavourites.map((item) => (
                    <div
                      key={item.id}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest('button, a, input, select')) return;
                        setDetailItem(item);
                      }}
                      className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 cursor-pointer"
                    >
                      <div className="flex items-start sm:items-center gap-5 min-w-0">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="shrink-0"
                          aria-label={`View details for ${item.name}`}
                        >
                          <img
                            src={item.image}
                            alt={item.name}
                            width={800}
                            height={600}
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover bg-[#EDE7DC]"
                            loading="lazy"
                          />
                        </button>
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <DietaryMark isVeg={item.isVeg} />
                            <button
                              type="button"
                              onClick={() => setDetailItem(item)}
                              className="text-left"
                            >
                              <h3 className="type-card text-[#20201E] hover:text-[#596B45] transition-colors">
                                {item.name}
                              </h3>
                            </button>
                          </div>
                          <div>
                            <FoodRatingBadge
                              item={item}
                              userRated={myRatings[item.id]?.rating}
                              onRateClick={setRatingTarget}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0 pt-2 sm:pt-0">
                        <span className="font-mono type-price text-[#493528]">₹{item.price}</span>
                        {renderDishAction(item)}
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            <div className="lg:col-span-5">
              <Reveal delayMs={100}>
                <div className="bg-[#493528] text-[#F7F4EE] rounded-2xl p-7 sm:p-9 space-y-7 sticky top-28">
                  <div className="flex items-center justify-between border-b border-white/15 pb-5">
                    <div className="space-y-1">
                      <div className="text-[13px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold">
                        Chef’s Table Picks
                      </div>
                      <h2 className="font-display text-3xl font-semibold">
                        Chef’s Recommendations
                      </h2>
                    </div>
                    <ChefHat className="w-7 h-7 text-[#B69A63]" />
                  </div>

                  <div className="space-y-6">
                    {chefRecommendations.map((item) => {
                      const qty = getCartQty(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-4 pb-6 border-b border-white/15 last:border-0 last:pb-0"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="flex items-center gap-2">
                              <Sparkles className="w-4 h-4 text-[#B69A63] shrink-0" />
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className="text-left"
                              >
                                <span className="font-display text-[20px] font-medium text-[#F7F4EE] leading-snug hover:text-[#B69A63] transition-colors">
                                  {item.name}
                                </span>
                              </button>
                            </div>
                            <FoodRatingBadge
                              item={item}
                              compact
                              userRated={myRatings[item.id]?.rating}
                              onRateClick={setRatingTarget}
                            />
                          </div>
                          <div className="text-right shrink-0 space-y-2.5">
                            <div className="font-mono text-[18px] text-[#B69A63] font-semibold">
                              ₹{item.price}
                            </div>
                            <SwiggyAddButton
                              item={item}
                              quantity={qty}
                              size="sm"
                              onAdd={() => addToCart(item, 1)}
                              onIncrement={() => addToCart(item, 1)}
                              onDecrement={() =>
                                qty <= 1
                                  ? removeFromCart(item.id)
                                  : updateCartQuantity(item.id, qty - 1)
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleExploreMenu}
                    className="btn-editorial-primary w-full"
                  >
                    <span>Explore Complete Menu</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
          </>
        )}

        {!simplifiedDesktop && (
          <>
        {/* 11. RESTAURANT GALLERY */}
        <section className="editorial-section border-b border-[#E2DBD0]">
          <div className="editorial-container">
            <Reveal>
              <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
                <div className="type-eyebrow text-[#596B45]">
                  From the Banana Leaf · <span className="font-malayalam">അടുക്കള ദൃശ്യങ്ങൾ</span>
                </div>
                <h2 className="type-section text-[#20201E]">Restaurant Gallery</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
                <div className="sm:col-span-2 aspect-[16/10] rounded-2xl overflow-hidden bg-[#EDE7DC]">
                  <img
                    src="/images/hero-kerala-feast.webp"
                    alt="ADUKKALA traditional Kerala dining spread on banana leaf"
                    width={1600}
                    height={900}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                </div>
                <div className="aspect-[4/3] lg:aspect-auto rounded-2xl overflow-hidden bg-[#EDE7DC]">
                  <img
                    src="/images/menu/appam-chicken-stew.webp"
                    alt="Lacy Kerala appam and coconut milk chicken stew"
                    width={800}
                    height={600}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                </div>
                <div className="aspect-[4/3] lg:aspect-auto rounded-2xl overflow-hidden bg-[#EDE7DC]">
                  <img
                    src="/images/menu/palada-pradhaman.webp"
                    alt="Traditional Kerala Palada Pradhaman payasam"
                    width={800}
                    height={600}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                    loading="lazy"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 12. CUSTOMER TESTIMONIALS (Culinary Heritage Notes — configurable without fabricated ratings) */}
        <section className="editorial-section bg-[#20201E] text-[#F7F4EE]">
          <div className="editorial-container">
            <Reveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
                <div className="space-y-3">
                  <div className="type-eyebrow text-[#B69A63]">Hospitality &amp; Tradition</div>
                  <h2 className="type-section text-[#F7F4EE]">Guest Voices &amp; Culinary Notes</h2>
                </div>
                <p className="text-[15px] text-[#A9A39A] max-w-md">
                  Genuine guest reviews can be published here once connected to your live venue profile.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-9">
                <article className="p-7 sm:p-9 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-6">
                  <p className="font-display text-[22px] sm:text-[24px] italic leading-relaxed text-[#EDE7DC]">
                    “Kaima short-grain rice, caramelized shallots, and slow-dum spices—true Malabar biryani needs patience, never shortcuts.”
                  </p>
                  <div className="text-[15px] text-[#B69A63] border-t border-white/10 pt-4">
                    Kozhikode &amp; Thalassery Kitchen Craft
                  </div>
                </article>

                <article className="p-7 sm:p-9 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-6">
                  <p className="font-display text-[22px] sm:text-[24px] italic leading-relaxed text-[#EDE7DC]">
                    “Backwater karimeen wrapped in plantain leaf and fish curry simmered in earthen chattis with smoked kudampuli.”
                  </p>
                  <div className="text-[15px] text-[#B69A63] border-t border-white/10 pt-4">
                    Alappuzha &amp; Kottayam Coastal Tradition
                  </div>
                </article>

                <article className="p-7 sm:p-9 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col justify-between gap-6">
                  <p className="font-display text-[22px] sm:text-[24px] italic leading-relaxed text-[#EDE7DC]">
                    “From crisp pazhampori and sulaimani at dusk to ceremonial banana-leaf Sadya with palada pradhaman.”
                  </p>
                  <div className="text-[15px] text-[#B69A63] border-t border-white/10 pt-4">
                    നാടിന്റെ രുചി, സ്നേഹത്തോടെ · ADUKKALA
                  </div>
                </article>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 13. RESTAURANT LOCATION & OPENING HOURS */}
        <section className="editorial-section bg-[#EDE7DC]/45">
          <div className="editorial-container">
            <Reveal>
              <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 p-7 sm:p-10 lg:p-14 space-y-7">
                  <div className="space-y-2.5">
                    <div className="type-eyebrow text-[#596B45]">Location &amp; Dining Details</div>
                    <h2 className="type-section text-[#20201E]">Visit ADUKKALA &amp; Opening Hours</h2>
                  </div>

                  <div className="space-y-6 type-body text-[#77736D]">
                    <div className="flex items-start gap-4">
                      <MapPin className="w-5 h-5 text-[#596B45] shrink-0 mt-1" />
                      <div>
                        <div className="font-semibold text-[#20201E]">Restaurant Address</div>
                        <p className="mt-1">{activeConfig.address}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <Clock className="w-5 h-5 text-[#596B45] shrink-0 mt-1" />
                      <div>
                        <div className="font-semibold text-[#20201E]">Opening Hours</div>
                        <p className="mt-1">{activeConfig.openingHours}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <Phone className="w-5 h-5 text-[#596B45] shrink-0 mt-1" />
                      <div>
                        <div className="font-semibold text-[#20201E]">Telephone &amp; Enquiries</div>
                        <p className="mt-1 font-mono text-[#20201E]">{activeConfig.phone}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-[#493528] text-[#F7F4EE] p-7 sm:p-10 lg:p-14 flex flex-col justify-between gap-8">
                  <div className="space-y-4">
                    <div className="text-[13px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold">
                      Dine-In Ordering · Table {currentTable}
                    </div>
                    <h3 className="font-display text-3xl sm:text-4xl font-medium">
                      Order Directly From Your Table
                    </h3>
                    <p className="text-[16px] text-[#EDE7DC]/85 leading-relaxed">
                      Browse all Kerala culinary sections, customize dishes, add kitchen instructions, and send your order straight to our chefs without leaving your seat.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <button
                      type="button"
                      onClick={handleExploreMenu}
                      className="btn-editorial-primary w-full"
                    >
                      <UtensilsCrossed className="w-5 h-5" />
                      <span>{isOperationsUser ? 'Browse Menu Catalog' : 'Browse & Order From Menu'}</span>
                    </button>
                    {isOperationsUser && authUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          const dest = getPermittedRouteForRole(authUser.role);
                          setActiveWorkspace(dest.workspace, dest.ownerTab);
                        }}
                        className="w-full py-4 px-7 rounded-[10px] border border-white/25 hover:bg-white/10 text-[#F7F4EE] text-[15px] font-medium flex items-center justify-center gap-2.5 transition-colors"
                      >
                        <MessageCircle className="w-5 h-5 text-[#B69A63]" />
                        <span>Open Operations Dashboard</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('tracking')}
                        className="w-full py-4 px-7 rounded-[10px] border border-white/25 hover:bg-white/10 text-[#F7F4EE] text-[15px] font-medium flex items-center justify-center gap-2.5 transition-colors"
                      >
                        <MessageCircle className="w-5 h-5 text-[#B69A63]" />
                        <span>Track Order &amp; Table Concierge</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Operations Quick Strip */}
        {showPlatformPortalStrip && (
          <section className="py-10 bg-[#EDE7DC] border-t border-[#E2DBD0]">
            <div className="editorial-container flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="text-[15px] text-[#77736D]">
                <strong className="text-[#20201E] font-semibold">Hospitality Operations:</strong>{' '}
                Switch between customer ordering, waiter service station, admin dashboard, and table QR standees.
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('waiter')}
                  className="px-5 py-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-[15px] font-medium text-[#20201E] transition-colors"
                >
                  Service Station
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('owner')}
                  className="px-5 py-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-[15px] font-medium text-[#20201E] transition-colors"
                >
                  Admin Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('qr')}
                  className="px-5 py-3 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-[15px] font-medium text-[#20201E] transition-colors"
                >
                  QR Standees
                </button>
              </div>
            </div>
          </section>
        )}

        {/* 14. PREMIUM FOOTER */}
        <footer className="bg-[#20201E] text-[#D6D0C4] pt-20 pb-14 border-t border-white/10">
          <div className="editorial-container">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-white/10">
              <div className="md:col-span-5 space-y-5">
                <BrandLogo tone="light" size="lg" showTagline />
                <p className="font-malayalam text-[16px] text-[#B69A63]">
                  {activeConfig.malayalamTagline}
                </p>
                <p className="text-[15px] text-[#A9A39A] max-w-md leading-relaxed">
                  Authentic Kerala dining featuring traditional Sadya, Malabar dum biryanis, backwater seafood, and homemade snacks.
                </p>
              </div>

              <div className="md:col-span-3 space-y-4 text-[15px]">
                <div className="text-[13px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold">
                  Explore Menu
                </div>
                <ul className="space-y-3">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Malabar Specials');
                        scrollToMenuArea();
                      }}
                      className="hover:text-[#F7F4EE] transition-colors"
                    >
                      Malabar Specials
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Kerala Seafood');
                        scrollToMenuArea();
                      }}
                      className="hover:text-[#F7F4EE] transition-colors"
                    >
                      Kerala Seafood
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory('Kerala Meals');
                        scrollToMenuArea();
                      }}
                      className="hover:text-[#F7F4EE] transition-colors"
                    >
                      Kerala Sadya &amp; Meals
                    </button>
                  </li>
                  <li>
                    {isOperationsUser && authUser ? (
                      <button
                        type="button"
                        onClick={() => {
                          const dest = getPermittedRouteForRole(authUser.role);
                          setActiveWorkspace(dest.workspace, dest.ownerTab);
                        }}
                        className="hover:text-[#F7F4EE] transition-colors"
                      >
                        Operations Dashboard
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('tracking')}
                        className="hover:text-[#F7F4EE] transition-colors"
                      >
                        Order Concierge
                      </button>
                    )}
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-3.5 text-[15px]">
                <div className="text-[13px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold">
                  Location &amp; Hours
                </div>
                <p className="text-[#A9A39A] leading-relaxed">{activeConfig.address}</p>
                <p className="text-[#A9A39A]">{activeConfig.openingHours}</p>
                <p className="font-mono text-[#F7F4EE] text-[15px]">{activeConfig.phone}</p>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] text-[#9E988E]">
              <span>© 2026 ADUKKALA | അടുക്കള. All rights reserved.</span>
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('waiter')}
                  className="hover:text-[#F7F4EE] transition-colors"
                >
                  Staff Terminal
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('owner')}
                  className="hover:text-[#F7F4EE] transition-colors"
                >
                  Admin Dashboard
                </button>
              </div>
            </div>
          </div>
        </footer>
          </>
        )}
      </div>

      {/* Floating View Order bar on Homepage (Customers & Public Guests Only) */}
      {!isOperationsUser && cartQuantity > 0 && (
        <div className="fixed bottom-[70px] left-3 right-3 lg:bottom-5 lg:left-5 lg:right-5 max-w-2xl mx-auto z-30">
          <div className="bg-[#20201E] text-[#F7F4EE] p-3.5 sm:p-5 rounded-2xl shadow-2xl border border-[#B69A63]/45 flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#B69A63] text-[#20201E] flex items-center justify-center font-bold relative shrink-0">
                <UtensilsCrossed className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="absolute -top-1.5 -right-1.5 bg-[#596B45] text-[#F7F4EE] text-[11px] font-mono font-bold w-5 h-5 rounded-full flex items-center justify-center border border-[#20201E]">
                  {cartQuantity}
                </span>
              </div>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-[12px] text-[#B69A63] uppercase tracking-[0.12em] font-semibold truncate">
                  {tableDisplayLabel ? `${tableDisplayLabel} · Selected` : 'Selected Order'}
                </div>
                <div className="text-[16px] sm:text-[20px] font-mono font-semibold text-[#F7F4EE]">
                  ₹{cartGrandTotal.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {tableOrders.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMyOrdersModalOpen(true)}
                  className="px-3 py-2.5 rounded-[10px] bg-white/10 hover:bg-white/20 text-[#F7F4EE] text-[12px] sm:text-[13px] font-semibold whitespace-nowrap"
                >
                  Ordered ({tableOrders.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setOrderModalOpen(true)}
                className="btn-editorial-primary btn-editorial-compact shrink-0"
              >
                <span>View Order</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <FoodDetailDialog
        key={`detail-${activeDetailItem?.id ?? 'closed'}`}
        item={activeDetailItem}
        allItems={menuItems}
        userRated={activeDetailItem ? myRatings[activeDetailItem.id]?.rating : undefined}
        onRateItem={(dish) => setRatingTarget(dish)}
        onClose={() => {
          setDetailItem(null);
          setRequestedDetailItem(null);
        }}
        onAddToCart={(item, qty, notes) => addToCart(item, qty, notes)}
        onSelectRelated={(rel) => {
          setDetailItem(rel);
          setRequestedDetailItem(null);
        }}
      />

      <FoodRatingModal
        key={`storefront-rate-${ratingTarget?.id ?? 'closed'}`}
        item={ratingTarget}
        existingRating={ratingTarget ? myRatings[ratingTarget.id] : undefined}
        onClose={() => setRatingTarget(null)}
        onSubmit={submitFoodRating}
      />

      {!isOperationsUser && (
        <>
          <MyTableOrdersDialog
            open={myOrdersModalOpen}
            onClose={() => setMyOrdersModalOpen(false)}
            currentTable={currentTable}
            tableOrders={tableOrders}
            onTrackOrder={(orderId) => {
              setActiveOrderId(orderId);
              setMyOrdersModalOpen(false);
              setActiveWorkspace('tracking');
            }}
          />

          <TableOrderDialog
            key={`home-order-${orderModalOpen ? 'open' : 'closed'}`}
            open={orderModalOpen}
            onClose={() => setOrderModalOpen(false)}
            cart={cart}
            currentTable={currentTable}
            tables={tables}
            onChangeTable={setCurrentTable}
            onAddItem={(item, qty) => addToCart(item, qty)}
            onUpdateQty={updateCartQuantity}
            onRemoveItem={removeFromCart}
            cartTotal={cartTotal}
            cartTax={cartTax}
            cartGrandTotal={cartGrandTotal}
            guestProfile={guestProfile}
            menuItems={menuItems}
            onSubmitOrder={handleOrderSubmit}
            onSwitchPendingToCounter={handleSwitchPendingToCounter}
            isSubmitting={isSubmitting}
          />
        </>
      )}
    </div>
  );
};
