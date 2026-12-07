import React, { useState, useMemo, useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Order, MenuItem, OwnerTabType, UserRole, PaginatedOrdersResponse } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import { BrandLogo } from '../common/BrandLogo';
import { PaymentManager } from '../payments/PaymentManager';
import { AnalyticsPanel } from './AnalyticsPanel';
import { PosClosingModal } from './PosClosingModal';
import { SettlementHistoryPanel } from './SettlementHistoryPanel';
import {
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  getPaymentStatusToneClass,
  isPaymentPaid
} from '../../utils/paymentDisplay';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  QrCode,
  CreditCard,
  Settings,
  Search,
  Check,
  Edit2,
  Users,
  BarChart3,
  ArrowUpRight,
  XCircle,
  Plus,
  Trash2,
  Star,
  Upload,
  Sparkles,
  FolderPlus,
  ShieldCheck,
  BellRing,
  AlertCircle,
  Phone,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  History,
  FileText,
  Lock,
  Power
} from 'lucide-react';

function getPaginationPageItems(currentPage: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = Array.from(pages)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  const items: Array<number | 'ellipsis'> = [];
  for (let i = 0; i < sorted.length; i += 1) {
    const num = sorted[i];
    if (i > 0 && num - sorted[i - 1] > 1) {
      items.push('ellipsis');
    }
    items.push(num);
  }
  return items;
}

const DEFAULT_NEW_DISH: Omit<MenuItem, 'id'> = {
  name: '',
  malayalamName: '',
  description: '',
  price: 220,
  category: 'Kerala Meals',
  image: '/images/menu/kozhikode-chicken-biryani.webp',
  classification: 'Veg',
  isVeg: true,
  isAvailable: true,
  isBestseller: false,
  isChefSpecial: false,
  isTodaySpecial: false,
  region: 'Malabar',
  isSpicy: false,
  prepTimeMinutes: 18,
  calories: 420
};

export const OwnerDashboard: React.FC = () => {
  const {
    authUser,
    ownerTab,
    setOwnerTab,
    staffUsers,
    loadStaffUsers,
    createStaffUser,
    toggleStaffUserStatus,
    updateStaffUserRole,
    foodReviews,
    loadFoodReviews,
    deleteFoodReview,
    orders,
    ordersRealtimeVersion,
    fetchPaginatedOrders,
    menuItems,
    categories,
    addCategory,
    deleteCategory,
    tables,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleItemAvailability,
    toggleItemBestseller,
    updateMenuItemPrice,
    seedMenuCatalog,
    updateOrderStatus,
    updatePaymentStatus,
    setActiveWorkspace,
    websiteConfig,
    updateWebsiteConfig,
    staffCalls,
    acknowledgeStaffCall,
    resolveStaffCall,
    posStatus,
    posDashboard,
    settlementPreview,
    settlementPreviewLoading,
    loadPosDashboard,
    loadSettlementPreview,
    closePosSession,
    reopenPosSession,
    showToast
  } = useDemo();

  const activeTab = ownerTab;
  const setActiveTab = setOwnerTab;

  const [newUserForm, setNewUserForm] = useState<{
    name: string;
    email: string;
    phone: string;
    password: string;
    role: UserRole;
  }>({ name: '', email: '', phone: '', password: '', role: 'staff' });
  const [createUserError, setCreateUserError] = useState<string | null>(null);
  const [orderSectionTab, setOrderSectionTab] = useState<'active' | 'history'>('active');
  const [historyStatusFilter, setHistoryStatusFilter] = useState<
    'all' | 'accepted' | 'ready' | 'served' | 'cancelled'
  >('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState<string>('');
  const [expandedGuestKey, setExpandedGuestKey] = useState<string | null>(null);
  const [isPosClosingOpen, setIsPosClosingOpen] = useState<boolean>(false);
  const [isReopeningPos, setIsReopeningPos] = useState<boolean>(false);
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [recentOrderSearch, setRecentOrderSearch] = useState<string>('');
  const [debouncedRecentSearch, setDebouncedRecentSearch] = useState<string>('');
  const [recentPage, setRecentPage] = useState<number>(1);
  const [recentOrdersState, setRecentOrdersState] = useState<PaginatedOrdersResponse>({
    orders: [],
    currentPage: 1,
    totalPages: 0,
    totalOrders: 0,
    limit: 10
  });
  const [recentOrdersLoading, setRecentOrdersLoading] = useState<boolean>(false);
  const [expandedRecentOrderIds, setExpandedRecentOrderIds] = useState<string[]>([]);

  useEffect(() => {
    if (authUser && (authUser.role === 'admin' || authUser.role === 'manager')) {
      void loadPosDashboard();
    }
  }, [authUser, orders.length, loadPosDashboard]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedRecentSearch(recentOrderSearch.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [recentOrderSearch]);

  useEffect(() => {
    if (
      activeTab !== 'overview' ||
      !authUser ||
      !['admin', 'manager', 'staff'].includes(authUser.role)
    ) {
      return;
    }

    const controller = new AbortController();
    let active = true;
    setRecentOrdersLoading(true);

    void fetchPaginatedOrders({
      page: recentPage,
      limit: 10,
      payment: orderPaymentFilter,
      search: debouncedRecentSearch,
      signal: controller.signal
    })
      .then((res) => {
        if (!active) return;
        const deduped = Array.from(new Map((res.orders || []).map((o) => [o.id, o])).values());
        setRecentOrdersState({
          orders: deduped,
          currentPage: res.currentPage || 1,
          totalPages: res.totalPages || 0,
          totalOrders: res.totalOrders || 0,
          limit: res.limit || 10
        });
      })
      .catch(() => {
        // Ignore aborted or transient fetch failures cleanly
      })
      .finally(() => {
        if (active) {
          setRecentOrdersLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    activeTab,
    authUser,
    recentPage,
    orderPaymentFilter,
    debouncedRecentSearch,
    ordersRealtimeVersion,
    fetchPaginatedOrders
  ]);

  useEffect(() => {
    if (activeTab === 'users' && authUser?.role === 'admin') {
      void loadStaffUsers();
    }
    if (
      activeTab === 'reviews' &&
      (authUser?.role === 'admin' || authUser?.role === 'manager')
    ) {
      void loadFoodReviews();
    }
  }, [activeTab, authUser?.role, loadStaffUsers, loadFoodReviews]);

  const [reviewSearch, setReviewSearch] = useState<string>('');
  const [reviewStarFilter, setReviewStarFilter] = useState<'all' | '5' | '4' | '3' | 'low'>('all');

  const [menuSearch, setMenuSearch] = useState<string>('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<string>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingPriceItem, setEditingPriceItem] = useState<{ id: string; price: number } | null>(null);

  const [isDishModalOpen, setIsDishModalOpen] = useState<boolean>(false);
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishForm, setDishForm] = useState<Omit<MenuItem, 'id'>>(DEFAULT_NEW_DISH);
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [newCategoryDesc, setNewCategoryDesc] = useState<string>('');
  const [showCategoryPanel, setShowCategoryPanel] = useState<boolean>(false);
  const [isSavingDish, setIsSavingDish] = useState<boolean>(false);
  const [isAddingCategory, setIsAddingCategory] = useState<boolean>(false);
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);
  const [isSavingSettings, setIsSavingSettings] = useState<boolean>(false);

  const [settingsDraft, setSettingsDraft] = useState<Partial<typeof websiteConfig>>({});

  const settingsForm = {
    restaurantName: settingsDraft.restaurantName ?? websiteConfig.restaurantName,
    malayalamTagline: settingsDraft.malayalamTagline ?? websiteConfig.malayalamTagline,
    phone: settingsDraft.phone ?? websiteConfig.phone,
    whatsapp: settingsDraft.whatsapp ?? websiteConfig.whatsapp,
    email: settingsDraft.email ?? websiteConfig.email,
    openingHours: settingsDraft.openingHours ?? websiteConfig.openingHours,
    address: settingsDraft.address ?? websiteConfig.address,
    deliveryAreas: settingsDraft.deliveryAreas ?? websiteConfig.deliveryAreas,
    priceRange: settingsDraft.priceRange ?? websiteConfig.priceRange
  };

  const setSettingsForm = (updater: Partial<typeof settingsForm>) => {
    setSettingsDraft((prev) => ({ ...prev, ...updater }));
  };

  const activeNonCancelledOrders = orders.filter(
    (o) => o.status !== 'CANCELLED' && o.status !== 'rejected'
  );
  const totalOrdersCount = activeNonCancelledOrders.length;
  const paidOrders = orders.filter((o) => isPaymentPaid(o.paymentStatus));
  const totalCollectedRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const activeTablesCount = tables.filter((t) =>
    orders.some(
      (o) =>
        o.tableNumber === t.id &&
        o.status !== 'served' &&
        o.status !== 'rejected' &&
        o.status !== 'CANCELLED'
    )
  ).length;

  const menuCategories = useMemo(
    () => [
      'All',
      ...Array.from(
        new Set([...categories.map((c) => c.name), ...menuItems.map((m) => m.category)])
      )
    ],
    [categories, menuItems]
  );

  const openCreateDish = () => {
    setEditingDishId(null);
    setDishForm({
      ...DEFAULT_NEW_DISH,
      category: categories[0]?.name || 'Kerala Meals'
    });
    setIsDishModalOpen(true);
  };

  const openEditDish = (item: MenuItem) => {
    setEditingDishId(item.id);
    setDishForm({
      name: item.name,
      malayalamName: item.malayalamName || '',
      description: item.description,
      price: item.price,
      category: item.category,
      image: item.image,
      classification: item.classification || (item.isVeg ? 'Veg' : 'Non-Veg'),
      isVeg: item.classification ? item.classification === 'Veg' : item.isVeg,
      isAvailable: item.isAvailable,
      isBestseller: Boolean(item.isBestseller),
      isChefSpecial: Boolean(item.isChefSpecial),
      isTodaySpecial: Boolean(item.isTodaySpecial),
      region: item.region || 'Kerala',
      isSpicy: Boolean(item.isSpicy),
      prepTimeMinutes: item.prepTimeMinutes || 18,
      calories: item.calories || 420,
      collections: item.collections,
      addOns: item.addOns
    });
    setIsDishModalOpen(true);
  };

  const handleDishImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Please select an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDishForm((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingDish || !dishForm.name.trim()) return;
    const payload = {
      ...dishForm,
      name: dishForm.name.trim(),
      malayalamName: dishForm.malayalamName?.trim() || undefined,
      description: dishForm.description.trim() || 'Authentic Kerala culinary preparation.',
      price: Math.max(1, Number(dishForm.price) || 1),
      image: dishForm.image.trim() || '/images/menu/kozhikode-chicken-biryani.webp'
    };
    setIsSavingDish(true);
    const res = editingDishId
      ? await updateMenuItem(editingDishId, payload)
      : await addMenuItem(payload);
    setIsSavingDish(false);
    if (res.ok) {
      setIsDishModalOpen(false);
    }
  };

  const filteredMenu = menuItems.filter((item) => {
    if (menuCategoryFilter !== 'All' && item.category !== menuCategoryFilter) return false;
    if (!menuSearch.trim()) return true;
    const q = menuSearch.toLowerCase();
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

  const customerDirectory = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        orderCount: number;
        totalSpend: number;
        lastTable: string;
        lastOrderAt: number;
        orders: Order[];
      }
    >();
    orders.forEach((o) => {
      const displayName = o.customerName || `Table ${o.tableNumber} Guest`;
      const phone = o.customerPhone || '';
      const key = phone ? `phone:${phone}` : `guest:${displayName}`;
      const isCancelled = o.status === 'CANCELLED' || o.status === 'rejected';
      const prev = map.get(key);
      if (!prev) {
        map.set(key, {
          key,
          name: displayName,
          phone: phone || '—',
          orderCount: 1,
          totalSpend: isCancelled ? 0 : o.total,
          lastTable: o.tableNumber,
          lastOrderAt: o.createdAt,
          orders: [o]
        });
      } else {
        prev.orderCount += 1;
        if (!isCancelled) {
          prev.totalSpend += o.total;
        }
        if (prev.name.startsWith('Table ') && o.customerName) {
          prev.name = o.customerName;
        }
        prev.orders.push(o);
        if (o.createdAt > prev.lastOrderAt) {
          prev.lastOrderAt = o.createdAt;
          prev.lastTable = o.tableNumber;
        }
      }
    });
    return Array.from(map.values())
      .map((g) => ({ ...g, orders: g.orders.sort((a, b) => b.createdAt - a.createdAt) }))
      .sort((a, b) => b.lastOrderAt - a.lastOrderAt);
  }, [orders]);

  const activeOperationsOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending' || o.status === 'preparing'),
    [orders]
  );

  const historyOrders = useMemo(
    () =>
      orders.filter((o) =>
        ['accepted', 'ready', 'served', 'rejected', 'CANCELLED'].includes(o.status)
      ),
    [orders]
  );

  const openStaffCalls = useMemo(
    () => staffCalls.filter((c) => c.status !== 'resolved'),
    [staffCalls]
  );

  const allNavItems: {
    id: OwnerTabType;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    roles: UserRole[];
  }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" />, roles: ['admin'] },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ShoppingBag className="w-5 h-5" />,
      badge: activeOperationsOrders.length,
      roles: ['admin', 'manager', 'staff']
    },
    { id: 'menu', label: 'Menu & Stock', icon: <UtensilsCrossed className="w-5 h-5" />, roles: ['admin', 'manager'] },
    { id: 'reviews', label: 'Reviews', icon: <Star className="w-5 h-5" />, roles: ['admin', 'manager'] },
    {
      id: 'customers',
      label: 'Guests',
      icon: <Users className="w-5 h-5" />,
      badge: customerDirectory.length,
      roles: ['admin']
    },
    { id: 'users', label: 'Team & Users', icon: <ShieldCheck className="w-5 h-5" />, roles: ['admin'] },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-5 h-5" />, roles: ['admin'] },
    { id: 'settlements', label: 'Settlement History', icon: <FileText className="w-5 h-5" />, roles: ['admin', 'manager'] },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-5 h-5" />, roles: ['admin'] },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" />, roles: ['admin'] }
  ];

  const userRole = authUser?.role || 'staff';
  const navItems = allNavItems.filter((item) => item.roles.includes(userRole));
  const canManagePos = userRole === 'admin' || userRole === 'manager';

  const handleOpenClosePos = async () => {
    setIsPosClosingOpen(true);
    await loadSettlementPreview();
  };

  const handleReopenPos = async () => {
    if (isReopeningPos) return;
    setIsReopeningPos(true);
    await reopenPosSession();
    setIsReopeningPos(false);
  };

  return (
    <div className="min-h-screen lg:h-[calc(100vh-72px)] lg:overflow-hidden bg-[#F7F4EE] text-[#20201E] flex flex-col lg:flex-row">
      {/* Sidebar Navigation — Fixed on desktop so only content area scrolls */}
      <aside className="w-full lg:w-72 lg:h-full lg:overflow-y-auto bg-[#171715] text-[#F7F4EE] p-5 sm:p-7 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between shrink-0">
        <div>
          <div className="pb-6 border-b border-white/10 mb-6 space-y-2">
            <BrandLogo size="sm" tone="light" />
            <div className="text-[12px] uppercase tracking-[0.16em] text-[#B69A63]">
              Admin Suite
            </div>
          </div>

          <nav
            aria-label="Admin Portal"
            className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible scrollbar-none text-[15px] font-medium pb-1 lg:pb-0"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#596B45] text-[#F7F4EE] font-semibold'
                      : 'text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="text-[13px] bg-white/15 px-2.5 py-0.5 rounded-full ml-2">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="hidden lg:block pt-4 mt-4 border-t border-white/10 space-y-2">
              {['admin', 'manager', 'staff'].includes(userRole) && (
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('waiter')}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/[0.07] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <BellRing className="w-5 h-5" />
                    <span>Staff Station</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#B69A63]" />
                </button>
              )}

              {(userRole === 'admin' || userRole === 'manager') && (
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('qr')}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/[0.07] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <QrCode className="w-5 h-5" />
                    <span>Tables &amp; QR</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#B69A63]" />
                </button>
              )}
            </div>
          </nav>
        </div>

        <div className="hidden lg:block pt-6 border-t border-white/10 text-[14px] text-[#A9A39A]">
          <div className="text-[#B69A63] font-semibold uppercase tracking-[0.14em] text-[12px] mb-1">
            ADUKKALA Hospitality OS
          </div>
          <p>MongoDB persistence, JWT RBAC, and live table orders active.</p>
        </div>
      </aside>

      {/* Main Content Area (scrolls independently on desktop) */}
      <div className="flex-1 lg:h-full lg:overflow-y-auto px-5 py-8 md:px-8 lg:px-12 lg:py-12 min-w-0">
        <div className="max-w-7xl mx-auto space-y-10">
          {/* TAB 1: OVERVIEW (Today's Active Business Session Dashboard) */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="type-eyebrow text-[#596B45]">
                    Today’s Business Session · {posStatus.activeSession?.businessDate || posStatus.currentIstDate || 'IST'}
                  </div>
                  <h1 className="type-section text-[#20201E]">Today’s POS Dashboard</h1>
                </div>

                {canManagePos && (
                  <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
                    <span
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold uppercase border ${
                        posStatus.posOpen
                          ? 'bg-[#596B45]/12 text-[#596B45] border-[#596B45]/30'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          posStatus.posOpen ? 'bg-[#596B45]' : 'bg-rose-600'
                        }`}
                      />
                      <span>
                        {posStatus.posOpen
                          ? `POS OPEN · ${posStatus.activeSession?.sessionCode || ''}`
                          : 'POS CLOSED'}
                      </span>
                    </span>

                    {posStatus.posOpen ? (
                      <button
                        type="button"
                        onClick={() => void handleOpenClosePos()}
                        className="btn-editorial-primary bg-[#20201E] hover:bg-[#493528]"
                      >
                        <Lock className="w-4 h-4 text-[#B69A63]" />
                        <span>Close POS &amp; Get Settlement</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isReopeningPos}
                        onClick={() => void handleReopenPos()}
                        className="btn-editorial-primary disabled:opacity-50"
                      >
                        <Power className="w-4 h-4" />
                        <span>{isReopeningPos ? 'Reopening POS...' : 'Reopen POS'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {posStatus.isCrossedMidnight && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-[14px] flex flex-wrap items-center justify-between gap-3">
                  <span>
                    <strong>Midnight Crossed:</strong> Active session belongs to{' '}
                    <span className="font-mono">{posStatus.activeSession?.businessDate}</span> (today is{' '}
                    <span className="font-mono">{posStatus.currentIstDate}</span>). Please run Close POS &amp; Get Settlement, then Reopen POS for today.
                  </span>
                </div>
              )}

              {!posStatus.posOpen && (
                <div className="p-4 rounded-xl bg-[#20201E] text-[#F7F4EE] border border-[#B69A63]/40 text-[14px] flex flex-wrap items-center justify-between gap-3">
                  <span>
                    <strong>POS Is Closed:</strong> New customer ordering and payment initiation are paused. Reopen POS to start{' '}
                    <span className="font-mono text-[#B69A63]">{posStatus.currentIstDate}</span> session.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <div className="editorial-card bg-white">
                  <div className="text-[14px] font-medium text-[#77736D]">Today’s Collected Revenue</div>
                  <div className="text-3xl font-mono font-semibold text-[#20201E] mt-2">
                    ₹{(posDashboard ? posDashboard.todayRevenue : totalCollectedRevenue).toFixed(2)}
                  </div>
                  <div className="text-[13px] text-[#596B45] font-medium mt-1.5">
                    {posDashboard
                      ? `Net Sales ₹${posDashboard.netSales.toFixed(2)}`
                      : `${paidOrders.length} settled bills`}
                  </div>
                </div>

                <div className="editorial-card bg-white">
                  <div className="text-[14px] font-medium text-[#77736D]">Today’s Total Orders</div>
                  <div className="text-3xl font-mono font-semibold text-[#20201E] mt-2">
                    {posDashboard ? posDashboard.todayOrders : totalOrdersCount}
                  </div>
                  <div className="text-[13px] text-[#77736D] mt-1.5">
                    {posDashboard
                      ? `${posDashboard.orderSummary.completedOrders} served · ${posDashboard.orderSummary.cancelledOrders} cancelled`
                      : `${activeTablesCount} of ${tables.length} tables occupied`}
                  </div>
                </div>

                <div className="editorial-card bg-white">
                  <div className="text-[14px] font-medium text-[#77736D]">Cash / Counter Paid</div>
                  <div className="text-3xl font-mono font-semibold text-[#493528] mt-2">
                    ₹{(posDashboard ? posDashboard.cashSummary.expectedCashCollections : 0).toFixed(2)}
                  </div>
                  <div className="text-[13px] text-[#77736D] mt-1.5">
                    Counter ₹{(posDashboard ? posDashboard.cashSummary.payAtCounterCollections : 0).toFixed(0)} · Cash ₹{(posDashboard ? posDashboard.cashSummary.directCashCollections : 0).toFixed(0)}
                  </div>
                </div>

                <div className="editorial-card bg-[#171715] text-[#F7F4EE]">
                  <div className="text-[14px] font-medium text-[#B6B0A6]">Online Collections</div>
                  <div className="text-3xl font-mono font-semibold text-[#B69A63] mt-2">
                    ₹{(posDashboard ? posDashboard.onlineSummary.netOnlineCollections : 0).toFixed(2)}
                  </div>
                  <div className="text-[13px] text-[#B6B0A6] mt-1.5">
                    {posDashboard ? posDashboard.onlineSummary.verifiedOnlineCount : 0} verified captures
                  </div>
                </div>
              </div>

              {posDashboard && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 text-[13px]">
                  {[
                    { label: 'Pending', val: posDashboard.orderSummary.pendingOrders },
                    { label: 'Accepted', val: posDashboard.orderSummary.acceptedOrders },
                    { label: 'Preparing', val: posDashboard.orderSummary.preparingOrders },
                    { label: 'Completed', val: posDashboard.orderSummary.completedOrders },
                    { label: 'Cancelled', val: posDashboard.orderSummary.cancelledOrders },
                    { label: 'Refunds', val: `₹${posDashboard.refunds.toFixed(2)}` },
                    { label: 'Discounts', val: `₹${posDashboard.discounts.toFixed(2)}` },
                    { label: 'Outstanding', val: `₹${posDashboard.outstandingPayments.toFixed(2)}` }
                  ].map((stat) => (
                    <div key={stat.label} className="p-3.5 rounded-xl bg-white border border-[#E2DBD0]">
                      <div className="text-[11px] uppercase tracking-wider text-[#77736D]">
                        {stat.label}
                      </div>
                      <div className="font-mono text-xl font-semibold text-[#20201E] mt-1">
                        {stat.val}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden">
                <div className="p-6 sm:p-8 border-b border-[#E2DBD0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="type-card text-[#20201E]">Recent Guest Orders</h2>
                    <p className="text-[15px] text-[#77736D]">
                      Live table tickets and settlement status. Tap any row to expand details.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-[#77736D] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={recentOrderSearch}
                        onChange={(e) => {
                          setRecentOrderSearch(e.target.value);
                          setRecentPage(1);
                        }}
                        placeholder="Search order #, table, guest, contact..."
                        aria-label="Search recent guest orders"
                        className="pl-10 pr-4 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[14px] text-[#20201E] focus:border-[#596B45] focus:outline-none w-full sm:w-64"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {(['all', 'paid', 'unpaid'] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => {
                            setOrderPaymentFilter(f);
                            setRecentPage(1);
                          }}
                          className={`px-4 py-2 rounded-xl text-[14px] font-medium capitalize transition-colors ${
                            orderPaymentFilter === f
                              ? 'bg-[#171715] text-[#F7F4EE]'
                              : 'bg-[#F7F4EE] text-[#77736D] hover:text-[#20201E]'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-0">
                  {recentOrdersState.orders.length === 0 ? (
                    <div className="py-12 px-6 text-center text-[#77736D]">
                      {recentOrdersLoading
                        ? 'Loading guest orders...'
                        : 'No guest orders match the selected filter.'}
                    </div>
                  ) : (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label="Recent orders"
                      className="responsive-table-wrapper stack-on-narrow"
                    >
                      <table className="w-full text-left text-[15px]">
                        <thead className="bg-[#EDE7DC]/70 text-[#77736D] uppercase tracking-wider text-[13px]">
                          <tr>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Order</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Table</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Items</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Amount</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Status</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0]">Payment</th>
                            <th className="px-6 py-4 border-b border-[#E2DBD0] text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2DBD0]/60">
                          {recentOrdersState.orders.map((order) => {
                            const isRowExpanded = expandedRecentOrderIds.includes(order.id);
                            const toggleExpandRow = () =>
                              setExpandedRecentOrderIds((prev) =>
                                prev.includes(order.id)
                                  ? prev.filter((id) => id !== order.id)
                                  : [...prev, order.id]
                              );
                            return (
                              <React.Fragment key={order.id}>
                                <tr className="hover:bg-[#F7F4EE]/60 transition-colors">
                                  <th data-label="Order" className="px-6 py-4 font-mono font-semibold text-[#20201E]">
                                    <button
                                      type="button"
                                      onClick={toggleExpandRow}
                                      aria-expanded={isRowExpanded}
                                      className="inline-flex items-center gap-2 text-left hover:text-[#596B45]"
                                    >
                                      <ChevronDown
                                        className={`w-4 h-4 text-[#77736D] transition-transform ${
                                          isRowExpanded ? 'rotate-180 text-[#596B45]' : ''
                                        }`}
                                      />
                                      <span>#{order.id}</span>
                                    </button>
                                  </th>
                                  <td data-label="Table" className="px-6 py-4 font-semibold text-[#20201E]">
                                    Table {order.tableNumber}
                                  </td>
                                  <td data-label="Items" className="px-6 py-4 text-[#77736D] max-w-xs truncate">
                                    {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                                  </td>
                                  <td data-label="Amount" className="px-6 py-4 font-mono font-semibold text-[#20201E]">
                                    ₹{order.total.toFixed(2)}
                                  </td>
                                  <td data-label="Status" className="px-6 py-4">
                                    <span className="text-[13px] font-semibold px-3 py-1 rounded-full uppercase bg-[#EDE7DC] text-[#20201E]">
                                      {order.status}
                                    </span>
                                  </td>
                                  <td data-label="Payment" className="px-6 py-4">
                                    <span
                                      className={`text-[13px] font-semibold px-3 py-1 rounded-full border uppercase ${getPaymentStatusToneClass(
                                        order.paymentStatus,
                                        order.refundStatus
                                      )}`}
                                    >
                                      ● {formatPaymentStatusLabel(order.paymentStatus, order.refundStatus)}
                                    </span>
                                  </td>
                                  <td data-label="Action" className="px-6 py-4 text-right">
                                    <div className="inline-flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={toggleExpandRow}
                                        className="text-[13px] font-medium text-[#77736D] hover:text-[#20201E] px-3 py-2 rounded-xl border border-[#E2DBD0]"
                                      >
                                        {isRowExpanded ? 'Collapse' : 'Expand'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setSelectedOrder(order)}
                                        className="text-[15px] font-medium text-[#596B45] hover:underline px-3.5 py-2 rounded-xl border border-[#E2DBD0]"
                                      >
                                        Inspect
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                                {isRowExpanded && (
                                  <tr className="bg-[#F7F4EE]/80">
                                    <td colSpan={7} className="px-6 py-4">
                                      <div className="rounded-xl bg-white border border-[#E2DBD0] p-4 space-y-3 text-[14px]">
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
                                          <div>
                                            <span className="text-[#77736D]">Guest: </span>
                                            <span className="font-semibold text-[#20201E]">
                                              {order.customerName || `Table ${order.tableNumber} Guest`}
                                            </span>
                                          </div>
                                          <div>
                                            <span className="text-[#77736D]">Contact: </span>
                                            <span className="font-mono font-semibold text-[#20201E]">
                                              {order.customerPhone || '—'}
                                            </span>
                                          </div>
                                          <div>
                                            <span className="text-[#77736D]">Placed: </span>
                                            <span className="font-mono text-[#20201E]">
                                              {new Date(order.createdAt).toLocaleString([], {
                                                dateStyle: 'medium',
                                                timeStyle: 'short'
                                              })}
                                            </span>
                                          </div>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                          {order.items.map((it, idx) => (
                                            <span
                                              key={`${order.id}-${it.menuItemId}-${idx}`}
                                              className="px-2.5 py-1 rounded-lg bg-[#F7F4EE] border border-[#E2DBD0] text-[13px] text-[#20201E]"
                                            >
                                              {it.quantity}× {it.name} (₹{(it.price * it.quantity).toFixed(2)})
                                            </span>
                                          ))}
                                        </div>
                                        {order.specialInstructions && (
                                          <div className="text-[13px] text-[#493528] bg-[#EDE7DC] px-3 py-1.5 rounded-lg w-fit">
                                            <strong>Instructions:</strong> {order.specialInstructions}
                                          </div>
                                        )}
                                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#77736D] pt-1 border-t border-[#E2DBD0]/70">
                                          <span>
                                            Method: <strong className="text-[#20201E]">{formatPaymentMethodLabel(order.paymentMethod)}</strong>
                                          </span>
                                          <span>
                                            Subtotal ₹{order.subtotal.toFixed(2)} + GST ₹{order.tax.toFixed(2)}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Server-Side Pagination Footer */}
                {(() => {
                  const activePage = recentOrdersState.currentPage || 1;
                  const totalPages = recentOrdersState.totalPages || 0;
                  const totalOrders = recentOrdersState.totalOrders || 0;
                  const pageLimit = recentOrdersState.limit || 10;
                  const rangeStart = totalOrders === 0 ? 0 : (activePage - 1) * pageLimit + 1;
                  const rangeEnd =
                    totalOrders === 0
                      ? 0
                      : Math.min(totalOrders, (activePage - 1) * pageLimit + recentOrdersState.orders.length);
                  const pageItems = getPaginationPageItems(activePage, totalPages);

                  return (
                    <div className="px-6 py-4 bg-[#F7F4EE]/70 border-t border-[#E2DBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-[13px] text-[#77736D] font-medium">
                        {totalOrders === 0
                          ? 'Showing 0 of 0 orders'
                          : `Showing ${rangeStart}–${rangeEnd} of ${totalOrders} orders`}
                      </div>

                      {totalPages > 0 && (
                        <nav aria-label="Guest orders pagination" className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            disabled={activePage <= 1 || recentOrdersLoading}
                            onClick={() => setRecentPage(Math.max(1, activePage - 1))}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[13px] font-semibold text-[#20201E] hover:bg-[#EDE7DC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" />
                            <span>Previous</span>
                          </button>

                          {pageItems.map((entry, idx) =>
                            entry === 'ellipsis' ? (
                              <span key={`ellipsis-${idx}`} className="px-2 text-[#77736D] text-[13px]">
                                …
                              </span>
                            ) : (
                              <button
                                key={entry}
                                type="button"
                                disabled={recentOrdersLoading}
                                aria-current={entry === activePage ? 'page' : undefined}
                                onClick={() => setRecentPage(entry)}
                                className={`min-w-[34px] h-8 px-2.5 rounded-lg text-[13px] font-semibold transition-colors ${
                                  entry === activePage
                                    ? 'bg-[#171715] text-[#F7F4EE]'
                                    : 'bg-white border border-[#E2DBD0] text-[#20201E] hover:bg-[#EDE7DC]'
                                }`}
                              >
                                {entry}
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            disabled={activePage >= totalPages || recentOrdersLoading}
                            onClick={() => setRecentPage(Math.min(totalPages, activePage + 1))}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DBD0] bg-white text-[13px] font-semibold text-[#20201E] hover:bg-[#EDE7DC] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <span>Next</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </nav>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* TAB 2: ORDERS (Active Queue [Pending/Preparing] + Order History + Staff Calls) */}
          {activeTab === 'orders' && (() => {
            const q = orderSearchQuery.trim().toLowerCase();
            const matchesOrderSearch = (o: Order) => {
              if (!q) return true;
              const hay = [
                o.id,
                `table ${o.tableNumber}`,
                o.customerName || '',
                o.customerPhone || '',
                o.status,
                ...o.items.map((i) => i.name)
              ]
                .join(' ')
                .toLowerCase();
              return hay.includes(q);
            };

            const visibleActiveOrders = activeOperationsOrders.filter(matchesOrderSearch);
            const visibleHistoryOrders = historyOrders.filter((o) => {
              if (historyStatusFilter === 'accepted' && o.status !== 'accepted') return false;
              if (historyStatusFilter === 'ready' && o.status !== 'ready') return false;
              if (historyStatusFilter === 'served' && o.status !== 'served') return false;
              if (
                historyStatusFilter === 'cancelled' &&
                o.status !== 'CANCELLED' &&
                o.status !== 'rejected'
              ) {
                return false;
              }
              return matchesOrderSearch(o);
            });

            const displayedOrders =
              orderSectionTab === 'active' ? visibleActiveOrders : visibleHistoryOrders;

            const renderOrderCard = (o: Order) => {
              const isCancelledRecord = o.status === 'CANCELLED' || o.status === 'rejected';
              return (
                <div
                  key={o.id}
                  className={`p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-5 ${
                    isCancelledRecord
                      ? 'bg-rose-50/40 border-rose-200/80'
                      : 'bg-[#F7F4EE] border-[#E2DBD0]'
                  }`}
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono font-semibold text-[17px] text-[#20201E]">
                        #{o.id}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#171715] text-[#B69A63] font-mono text-[12px] font-semibold">
                        Table {o.tableNumber}
                      </span>
                      <span
                        className={`uppercase text-[13px] font-semibold px-3 py-1 rounded-full ${
                          isCancelledRecord
                            ? 'bg-rose-100 text-rose-800'
                            : o.status === 'pending'
                              ? 'bg-blue-100 text-blue-900'
                              : o.status === 'preparing'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-[#596B45]/15 text-[#596B45]'
                        }`}
                      >
                        {o.status}
                      </span>
                      {o.refundStatus && o.refundStatus !== 'NONE' && (
                        <span className="uppercase text-[12px] font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
                          {o.refundStatus === 'PENDING_REFUND' ? 'Refund Pending' : o.refundStatus}
                        </span>
                      )}
                      <span className="text-[14px] text-[#77736D] font-mono">
                        {new Date(o.createdAt).toLocaleString([], {
                          dateStyle: 'short',
                          timeStyle: 'short'
                        })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#493528]">
                      <span className="font-semibold">
                        {o.customerName || `Table ${o.tableNumber} Guest`}
                      </span>
                      {o.customerPhone && (
                        <span className="inline-flex items-center gap-1 font-mono bg-white border border-[#E2DBD0] px-2.5 py-0.5 rounded-full text-[#20201E]">
                          <Phone className="w-3 h-3 text-[#596B45]" />
                          {o.customerPhone}
                        </span>
                      )}
                    </div>

                    <div className="text-[15px] text-[#20201E]">
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                    </div>
                    {o.cancellationReason && (
                      <div className="text-[13px] text-rose-800 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200 w-fit">
                        <strong>Cancelled Note:</strong> {o.cancellationReason}
                      </div>
                    )}
                    {o.specialInstructions && (
                      <div className="text-[14px] text-[#493528] bg-[#EDE7DC] px-3.5 py-2 rounded-xl border border-[#B69A63]/30 w-fit">
                        <strong>Instructions:</strong> {o.specialInstructions}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left sm:text-right mr-2">
                      <div className="font-mono type-price text-[#20201E]">
                        ₹{o.total.toFixed(2)}
                      </div>
                      <div className="text-[12px] uppercase text-[#77736D]">
                        {formatPaymentStatusLabel(o.paymentStatus, o.refundStatus)}
                      </div>
                    </div>

                    {o.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, 'accepted')}
                          className="px-4 py-2.5 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] text-[14px] font-semibold"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateOrderStatus(o.id, 'rejected')}
                          className="px-4 py-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-[14px] font-semibold"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {!isCancelledRecord ? (
                      <select
                        aria-label={`Update status for order ${o.id}`}
                        value={o.status}
                        onChange={(e) =>
                          updateOrderStatus(o.id, e.target.value as Order['status'])
                        }
                        className="px-3.5 py-2.5 rounded-xl bg-white border border-[#E2DBD0] text-[14px] font-medium text-[#20201E]"
                      >
                        <option value="pending">Pending</option>
                        <option value="accepted">Accepted</option>
                        <option value="preparing">Preparing</option>
                        <option value="ready">Ready</option>
                        <option value="served">Served</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    ) : (
                      <span className="px-3.5 py-2 rounded-xl bg-rose-100 text-rose-800 text-[13px] font-semibold">
                        Audit Only (Closed)
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(o)}
                      className="btn-editorial-dark py-2.5 px-4 text-[14px]"
                    >
                      Audit
                    </button>
                  </div>
                </div>
              );
            };

            return (
              <div className="space-y-8">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="type-eyebrow text-[#596B45]">
                      Live Kitchen &amp; Table Operations
                    </div>
                    <h1 className="type-section text-[#20201E]">
                      {orderSectionTab === 'active' ? 'Active Orders' : 'Order History'}
                    </h1>
                    <p className="type-body text-[#77736D]">
                      Active queue shows Pending &amp; Preparing orders. Accepted, Cancelled, and Served tickets move to Order History automatically.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
                    {canManagePos &&
                      (posStatus.posOpen ? (
                        <button
                          type="button"
                          onClick={() => void handleOpenClosePos()}
                          className="px-4 py-2.5 rounded-xl bg-[#20201E] hover:bg-[#493528] text-[#F7F4EE] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors"
                        >
                          <Lock className="w-4 h-4 text-[#B69A63]" />
                          <span>Close POS &amp; Get Settlement</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isReopeningPos}
                          onClick={() => void handleReopenPos()}
                          className="px-4 py-2.5 rounded-xl bg-[#596B45] hover:bg-[#495A37] text-[#F7F4EE] text-[13px] font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                        >
                          <Power className="w-4 h-4" />
                          <span>{isReopeningPos ? 'Reopening...' : 'Reopen POS'}</span>
                        </button>
                      ))}

                    <div className="inline-flex p-1.5 rounded-2xl bg-[#EDE7DC] border border-[#E2DBD0] gap-1">
                    <button
                      type="button"
                      onClick={() => setOrderSectionTab('active')}
                      className={`px-4 py-2.5 rounded-xl text-[14px] font-semibold flex items-center gap-2 transition-colors ${
                        orderSectionTab === 'active'
                          ? 'bg-[#171715] text-[#F7F4EE]'
                          : 'text-[#77736D] hover:text-[#20201E]'
                      }`}
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Active ({activeOperationsOrders.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderSectionTab('history')}
                      className={`px-4 py-2.5 rounded-xl text-[14px] font-semibold flex items-center gap-2 transition-colors ${
                        orderSectionTab === 'history'
                          ? 'bg-[#171715] text-[#F7F4EE]'
                          : 'text-[#77736D] hover:text-[#20201E]'
                      }`}
                    >
                      <History className="w-4 h-4" />
                      <span>Order History ({historyOrders.length})</span>
                    </button>
                    </div>
                  </div>
                </div>

                {/* Live Staff & Manager Assistance Alerts */}
                {openStaffCalls.length > 0 && (
                  <div className="p-5 rounded-2xl bg-[#171715] text-[#F7F4EE] border border-[#B69A63]/40 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <BellRing className="w-5 h-5 text-[#B69A63]" />
                        <span className="font-semibold text-[16px]">
                          Live Table Service Requests ({openStaffCalls.length})
                        </span>
                      </div>
                      <span className="text-[12px] uppercase tracking-[0.14em] text-[#B69A63]">
                        Shared with Staff &amp; Manager
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {openStaffCalls.map((call) => (
                        <div
                          key={call.id}
                          className="p-3.5 rounded-xl bg-white/[0.06] border border-white/10 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <div className="font-semibold text-[15px] flex items-center gap-2">
                              <span>Table {call.tableNumber}</span>
                              <span
                                className={`text-[11px] uppercase px-2 py-0.5 rounded-full ${
                                  call.status === 'acknowledged'
                                    ? 'bg-amber-400/20 text-amber-200'
                                    : 'bg-rose-500/30 text-rose-200'
                                }`}
                              >
                                {call.status}
                              </span>
                            </div>
                            <div className="text-[13px] text-[#D6D0C4] mt-0.5">
                              {call.customerName || 'Guest'}
                              {call.customerPhone ? ` · ${call.customerPhone}` : ''}
                              {call.note ? ` — ${call.note}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {call.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() => void acknowledgeStaffCall(call.id)}
                                className="px-3 py-1.5 rounded-lg bg-[#B69A63] text-[#20201E] text-[12px] font-bold"
                              >
                                Acknowledge
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void resolveStaffCall(call.id)}
                              className="px-3 py-1.5 rounded-lg bg-[#596B45] text-[#F7F4EE] text-[12px] font-semibold"
                            >
                              Resolve
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Search & History Filters */}
                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      placeholder="Search by order #, table, guest, contact, or dish..."
                      className="w-full pl-11 pr-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>

                  {orderSectionTab === 'history' && (
                    <div className="flex flex-wrap gap-2">
                      {[
                        { id: 'all', label: 'All History' },
                        { id: 'accepted', label: 'Accepted' },
                        { id: 'ready', label: 'Ready' },
                        { id: 'served', label: 'Completed / Served' },
                        { id: 'cancelled', label: 'Cancelled' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setHistoryStatusFilter(opt.id as typeof historyStatusFilter)
                          }
                          className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold border transition-colors ${
                            historyStatusFilter === opt.id
                              ? 'bg-[#596B45] text-[#F7F4EE] border-[#596B45]'
                              : 'bg-white text-[#20201E] border-[#E2DBD0] hover:border-[#596B45]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {displayedOrders.length === 0 ? (
                  <div className="editorial-card bg-white py-12 text-center space-y-2">
                    <ShoppingBag className="w-10 h-10 text-[#B69A63] mx-auto opacity-80" />
                    <div className="text-[17px] font-semibold text-[#20201E]">
                      {orderSectionTab === 'active'
                        ? 'No active Pending or Preparing orders'
                        : 'No matching historical orders'}
                    </div>
                    <p className="text-[14px] text-[#77736D]">
                      {orderSectionTab === 'active'
                        ? 'Accepted, Served, and Cancelled tickets automatically appear in Order History.'
                        : 'Try clearing your filter or search terms.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {displayedOrders.map(renderOrderCard)}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TAB 3: MENU & AVAILABILITY */}
          {activeTab === 'menu' && (
            <div className="space-y-8">
              <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="type-eyebrow text-[#596B45]">
                    Catalog Manager · {menuItems.length} Dishes
                  </div>
                  <h1 className="type-section text-[#20201E]">Menu, Categories &amp; Stock</h1>
                  <p className="type-body text-[#77736D]">
                    Add, edit, upload photography, toggle stock or bestsellers, and manage Kerala categories.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={openCreateDish}
                    className="btn-editorial-primary"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Dish</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCategoryPanel((prev) => !prev)}
                    className="btn-editorial-secondary"
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>Categories ({categories.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => seedMenuCatalog()}
                    className="btn-editorial-dark"
                  >
                    <Sparkles className="w-4 h-4 text-[#B69A63]" />
                    <span>Seed Menu</span>
                  </button>
                </div>
              </div>

              {showCategoryPanel && (
                <div className="bg-white editorial-card space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="type-card text-[#20201E]">Kerala Menu Categories</h2>
                      <p className="text-[15px] text-[#77736D]">
                        Create new curated categories or remove unused sections.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (isAddingCategory || !newCategoryName.trim()) return;
                      setIsAddingCategory(true);
                      const res = await addCategory({
                        name: newCategoryName.trim(),
                        description:
                          newCategoryDesc.trim() ||
                          'Authentic dishes prepared fresh in the ADUKKALA kitchen.'
                      });
                      setIsAddingCategory(false);
                      if (res.ok) {
                        setNewCategoryName('');
                        setNewCategoryDesc('');
                      }
                    }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-3 text-[15px]"
                  >
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New category name (e.g. Toddy Shop Specials)"
                      aria-label="New category name"
                      className="md:col-span-4 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={newCategoryDesc}
                      onChange={(e) => setNewCategoryDesc(e.target.value)}
                      placeholder="Short editorial description"
                      aria-label="New category description"
                      className="md:col-span-6 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isAddingCategory}
                      className="md:col-span-2 btn-editorial-primary disabled:opacity-50"
                    >
                      {isAddingCategory ? 'Adding...' : 'Add Category'}
                    </button>
                  </form>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    {categories.map((cat) => {
                      const count = menuItems.filter((m) => m.category === cat.name).length;
                      return (
                        <div
                          key={cat.id}
                          className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#F7F4EE] border border-[#E2DBD0] text-[14px]"
                        >
                          <span className="font-medium text-[#20201E]">{cat.name}</span>
                          <span className="font-mono text-[13px] text-[#77736D]">({count})</span>
                          <button
                            type="button"
                            onClick={() => deleteCategory(cat.id)}
                            aria-label={`Delete category ${cat.name}`}
                            className="text-rose-700 hover:text-rose-900 p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <select
                  aria-label="Filter menu by category"
                  value={menuCategoryFilter}
                  onChange={(e) => setMenuCategoryFilter(e.target.value)}
                  className="px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] font-medium text-[#20201E]"
                >
                  {menuCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dishes..."
                    aria-label="Search admin menu"
                    className="w-full sm:w-72 pl-11 pr-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden p-4 sm:p-0">
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Menu inventory"
                  className="responsive-table-wrapper stack-on-narrow"
                >
                  <table className="w-full text-left text-[15px]">
                    <thead className="bg-[#EDE7DC]/70 text-[#77736D] uppercase tracking-wider text-[13px]">
                      <tr>
                        <th className="px-6 py-4 border-b border-[#E2DBD0]">Dish</th>
                        <th className="px-6 py-4 border-b border-[#E2DBD0]">Category</th>
                        <th className="px-6 py-4 border-b border-[#E2DBD0]">Price</th>
                        <th className="px-6 py-4 border-b border-[#E2DBD0]">Dietary</th>
                        <th className="px-6 py-4 border-b border-[#E2DBD0]">Availability</th>
                        <th className="px-6 py-4 border-b border-[#E2DBD0] text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2DBD0]/60">
                      {filteredMenu.map((item) => (
                        <tr key={item.id} className="hover:bg-[#F7F4EE]/60 transition-colors">
                          <th data-label="Dish" className="px-6 py-4 font-normal text-left">
                            <div className="flex items-center gap-4">
                              <img
                                src={item.image}
                                alt={item.name}
                                loading="lazy"
                                className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#EDE7DC]"
                              />
                              <div>
                                <div className="font-semibold text-[16px] text-[#20201E] flex flex-wrap items-center gap-2">
                                  <span>{item.name}</span>
                                  {item.isBestseller && (
                                    <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#B69A63]/20 text-[#493528] font-semibold">
                                      Bestseller
                                    </span>
                                  )}
                                </div>
                                {item.malayalamName && (
                                  <div className="font-malayalam text-[14px] text-[#596B45]">
                                    {item.malayalamName}
                                  </div>
                                )}
                                <div className="text-[14px] text-[#77736D] line-clamp-1 max-w-xs">
                                  {item.description}
                                </div>
                              </div>
                            </div>
                          </th>
                          <td data-label="Category" className="px-6 py-4 text-[#77736D]">
                            {item.category}
                          </td>
                          <td data-label="Price" className="px-6 py-4 font-mono font-semibold text-[#20201E]">
                            {editingPriceItem?.id === item.id ? (
                              <div className="flex items-center justify-end sm:justify-start gap-1.5">
                                <input
                                  type="number"
                                  value={editingPriceItem.price}
                                  onChange={(e) =>
                                    setEditingPriceItem({
                                      id: item.id,
                                      price: Number(e.target.value)
                                    })
                                  }
                                  className="w-24 px-3 py-1.5 border border-[#596B45] rounded-lg text-[15px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateMenuItemPrice(item.id, editingPriceItem.price);
                                    setEditingPriceItem(null);
                                  }}
                                  className="p-2 rounded-lg bg-[#596B45] text-[#F7F4EE]"
                                  aria-label="Save price"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setEditingPriceItem({ id: item.id, price: item.price })}
                                className="text-[17px] hover:text-[#596B45] underline decoration-dotted underline-offset-4"
                                title="Click for quick price edit"
                              >
                                ₹{item.price}
                              </button>
                            )}
                          </td>
                          <td data-label="Dietary" className="px-6 py-4">
                            {(() => {
                              const cls = item.classification || (item.isVeg ? 'Veg' : 'Non-Veg');
                              return (
                                <span
                                  className={`text-[13px] font-semibold px-3 py-1 rounded-full ${
                                    cls === 'Veg'
                                      ? 'bg-[#596B45]/15 text-[#596B45]'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {cls}
                                </span>
                              );
                            })()}
                          </td>
                          <td data-label="Availability" className="px-6 py-4">
                            <button
                              type="button"
                              onClick={() => toggleItemAvailability(item.id)}
                              className={`px-3.5 py-1.5 rounded-full text-[14px] font-semibold transition-colors inline-flex items-center gap-2 ${
                                item.isAvailable
                                  ? 'bg-[#596B45]/15 text-[#596B45] hover:bg-[#596B45]/25'
                                  : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  item.isAvailable ? 'bg-[#596B45]' : 'bg-rose-700'
                                }`}
                              />
                              <span>{item.isAvailable ? 'In Stock' : 'Sold Out'}</span>
                            </button>
                          </td>
                          <td data-label="Actions" className="px-6 py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleItemBestseller(item.id)}
                                className={`p-2.5 rounded-xl border transition-colors ${
                                  item.isBestseller
                                    ? 'border-[#B69A63] bg-[#B69A63]/15 text-[#493528]'
                                    : 'border-[#E2DBD0] text-[#77736D] hover:text-[#20201E]'
                                }`}
                                aria-label={`Toggle bestseller for ${item.name}`}
                                title="Toggle Bestseller"
                              >
                                <Star className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditDish(item)}
                                className="p-2.5 rounded-xl border border-[#E2DBD0] hover:border-[#596B45] text-[#77736D] hover:text-[#20201E]"
                                aria-label={`Edit dish ${item.name}`}
                                title="Edit Dish Details"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMenuItem(item.id)}
                                className="p-2.5 rounded-xl border border-[#E2DBD0] hover:border-rose-400 text-[#77736D] hover:text-rose-700"
                                aria-label={`Delete dish ${item.name}`}
                                title="Delete Dish"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: REVIEWS MANAGEMENT (Admin & Manager Only) */}
          {activeTab === 'reviews' && (userRole === 'admin' || userRole === 'manager') && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="type-eyebrow text-[#596B45]">Verified Guest Feedback</div>
                  <h1 className="type-section text-[#20201E]">Food Ratings &amp; Reviews</h1>
                  <p className="type-body text-[#77736D]">
                    Inspect dine-in dish ratings stored in MongoDB and moderate reviews if needed.
                  </p>
                </div>
                <div className="text-[14px] font-mono bg-white border border-[#E2DBD0] px-4 py-2.5 rounded-xl text-[#20201E]">
                  {foodReviews.length} {foodReviews.length === 1 ? 'review' : 'reviews'} loaded
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-3.5 items-stretch md:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder="Filter by dish name, table, or feedback..."
                    className="w-full pl-11 pr-4 py-3 bg-white border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'All Ratings' },
                    { id: '5', label: '5 Stars' },
                    { id: '4', label: '4 Stars' },
                    { id: '3', label: '3 Stars' },
                    { id: 'low', label: '1–2 Stars' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setReviewStarFilter(opt.id as 'all' | '5' | '4' | '3' | 'low')
                      }
                      className={`px-3.5 py-2 rounded-xl text-[13px] font-medium border transition-colors ${
                        reviewStarFilter === opt.id
                          ? 'bg-[#596B45] text-[#F7F4EE] border-[#596B45]'
                          : 'bg-white text-[#20201E] border-[#E2DBD0] hover:border-[#596B45]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const q = reviewSearch.trim().toLowerCase();
                const visibleReviews = foodReviews.filter((r) => {
                  if (reviewStarFilter === '5' && r.rating !== 5) return false;
                  if (reviewStarFilter === '4' && r.rating !== 4) return false;
                  if (reviewStarFilter === '3' && r.rating !== 3) return false;
                  if (reviewStarFilter === 'low' && r.rating > 2) return false;
                  if (q) {
                    const hay = `${r.foodName} ${r.review} table ${r.tableNumber} ${r.category || ''}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                  }
                  return true;
                });

                if (visibleReviews.length === 0) {
                  return (
                    <div className="editorial-card bg-white text-center py-12 space-y-2">
                      <div className="text-[17px] font-semibold text-[#20201E]">No matching customer reviews</div>
                      <p className="text-[14px] text-[#77736D]">
                        Customer dish ratings submitted from the homepage menu appear here automatically.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visibleReviews.map((rev) => (
                      <article
                        key={rev.id}
                        className="editorial-card bg-white flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            {rev.foodImage && (
                              <img
                                src={rev.foodImage}
                                alt={rev.foodName}
                                className="w-12 h-12 rounded-xl object-cover shrink-0 bg-[#EDE7DC]"
                              />
                            )}
                            <div className="min-w-0">
                              <h2 className="font-semibold text-[16px] text-[#20201E] truncate">
                                {rev.foodName}
                              </h2>
                              <div className="text-[13px] text-[#77736D]">
                                Table {rev.tableNumber} · {new Date(rev.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                            <span className="font-mono text-[13px] font-bold text-[#20201E]">
                              {rev.rating}.0
                            </span>
                          </div>
                        </div>

                        <p className="text-[14px] text-[#20201E] leading-relaxed">
                          {rev.review ? (
                            `“${rev.review}”`
                          ) : (
                            <span className="text-[#77736D] italic">Rated without written feedback</span>
                          )}
                        </p>

                        <div className="pt-3 border-t border-[#E2DBD0] flex items-center justify-between gap-3">
                          <span className="text-[12px] uppercase tracking-wider text-[#596B45] font-semibold">
                            {rev.category || 'Dish Rating'}
                          </span>
                          <button
                            type="button"
                            onClick={() => void deleteFoodReview(rev.id)}
                            className="inline-flex items-center gap-1.5 text-[13px] font-medium px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Review</span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 4: GUEST DIRECTORY (Expandable Guest Cards) */}
          {activeTab === 'customers' && (
            <div className="space-y-8">
              <div className="space-y-1.5">
                <h1 className="type-section text-[#20201E]">Guest Directory</h1>
                <p className="type-body text-[#77736D]">
                  Tap any guest card to expand visit details, contact info, and full order history.
                </p>
              </div>

              {customerDirectory.length === 0 ? (
                <div className="editorial-card bg-white py-12 text-center text-[#77736D]">
                  No dining guests recorded yet.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {customerDirectory.map((guest) => {
                    const isExpanded = expandedGuestKey === guest.key;
                    return (
                      <div
                        key={guest.key}
                        className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden transition-colors hover:border-[#B69A63]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedGuestKey((prev) => (prev === guest.key ? null : guest.key))
                          }
                          aria-expanded={isExpanded}
                          className="w-full p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-semibold text-[18px] text-[#20201E]">
                                {guest.name}
                              </span>
                              <span className="text-[12px] px-2.5 py-0.5 rounded-full bg-[#F7F4EE] border border-[#E2DBD0] font-mono text-[#493528]">
                                Table {guest.lastTable}
                              </span>
                              {guest.phone !== '—' && (
                                <span className="inline-flex items-center gap-1 text-[13px] font-mono text-[#596B45]">
                                  <Phone className="w-3.5 h-3.5" />
                                  {guest.phone}
                                </span>
                              )}
                            </div>
                            <div className="text-[13px] text-[#77736D]">
                              Last visit:{' '}
                              {new Date(guest.lastOrderAt).toLocaleString([], {
                                dateStyle: 'medium',
                                timeStyle: 'short'
                              })}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                            <div className="flex items-center gap-5 text-[14px]">
                              <div className="text-left sm:text-right">
                                <div className="text-[11px] uppercase tracking-wider text-[#77736D]">
                                  Orders
                                </div>
                                <div className="font-mono font-semibold text-[#20201E]">
                                  {guest.orderCount}
                                </div>
                              </div>
                              <div className="text-left sm:text-right">
                                <div className="text-[11px] uppercase tracking-wider text-[#77736D]">
                                  Total Spend
                                </div>
                                <div className="font-mono font-semibold text-[#596B45]">
                                  ₹{guest.totalSpend.toFixed(2)}
                                </div>
                              </div>
                            </div>
                            <ChevronDown
                              className={`w-5 h-5 text-[#77736D] transition-transform duration-200 ${
                                isExpanded ? 'rotate-180 text-[#596B45]' : ''
                              }`}
                            />
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[#E2DBD0] bg-[#F7F4EE]/70 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px] bg-white p-3.5 rounded-xl border border-[#E2DBD0]">
                              <div>
                                <span className="text-[#77736D]">Contact Number: </span>
                                <span className="font-mono font-semibold text-[#20201E]">
                                  {guest.phone}
                                </span>
                              </div>
                              <div>
                                <span className="text-[#77736D]">Last Table: </span>
                                <span className="font-semibold text-[#20201E]">
                                  Table {guest.lastTable}
                                </span>
                              </div>
                              <div>
                                <span className="text-[#77736D]">Total Tickets: </span>
                                <span className="font-mono font-semibold text-[#20201E]">
                                  {guest.orders.length}
                                </span>
                              </div>
                            </div>

                            <div className="space-y-2">
                              {guest.orders.map((ord) => (
                                <div
                                  key={ord.id}
                                  className="p-3.5 rounded-xl bg-white border border-[#E2DBD0] flex flex-wrap items-center justify-between gap-3 text-[14px]"
                                >
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="font-mono font-semibold text-[#20201E]">
                                        #{ord.id}
                                      </span>
                                      <span className="text-[11px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#EDE7DC] text-[#493528]">
                                        {ord.status}
                                      </span>
                                      <span className="text-[12px] text-[#77736D]">
                                        Table {ord.tableNumber}
                                      </span>
                                    </div>
                                    <div className="text-[13px] text-[#77736D] truncate mt-0.5">
                                      {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="font-mono font-semibold text-[#493528]">
                                      ₹{ord.total.toFixed(2)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedOrder(ord)}
                                      className="px-3 py-1.5 rounded-lg bg-[#20201E] text-[#F7F4EE] text-[12px] font-semibold"
                                    >
                                      Inspect
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PAYMENTS */}
          {activeTab === 'payments' && <PaymentManager embedded />}

          {/* TAB: SETTLEMENT HISTORY */}
          {activeTab === 'settlements' && canManagePos && <SettlementHistoryPanel />}

          {/* TAB 6: ANALYTICS (Real MongoDB Charts) */}
          {activeTab === 'analytics' && <AnalyticsPanel />}

          {/* TAB: TEAM & USERS (Admin Only) */}
          {activeTab === 'users' && userRole === 'admin' && (
            <div className="space-y-8">
              <div className="space-y-1.5">
                <div className="type-eyebrow text-[#596B45]">Role-Based Access Control</div>
                <h1 className="type-section text-[#20201E]">Staff, Manager &amp; Admin Users</h1>
                <p className="type-body text-[#77736D]">
                  Create and manage bcrypt-secured staff accounts stored in MongoDB.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (isCreatingUser) return;
                  setCreateUserError(null);
                  const cleanName = newUserForm.name.trim();
                  const cleanEmail = newUserForm.email.trim().toLowerCase();
                  if (!cleanName || !cleanEmail) {
                    setCreateUserError('Full name and email address are required.');
                    return;
                  }
                  if (newUserForm.password.length < 6) {
                    setCreateUserError('Password must be at least 6 characters.');
                    return;
                  }
                  setIsCreatingUser(true);
                  const res = await createStaffUser({
                    name: cleanName,
                    email: cleanEmail,
                    phone: newUserForm.phone.trim() || undefined,
                    password: newUserForm.password,
                    role: newUserForm.role
                  });
                  setIsCreatingUser(false);
                  if (res.ok) {
                    setCreateUserError(null);
                    setNewUserForm({ name: '', email: '', phone: '', password: '', role: 'staff' });
                  } else {
                    setCreateUserError(res.error || 'Failed to create user account.');
                  }
                }}
                className="editorial-card bg-white space-y-4 text-[15px]"
              >
                {createUserError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[14px] text-rose-800 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{createUserError}</span>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                <input
                  type="text"
                  required
                  value={newUserForm.name}
                  onChange={(e) => {
                    setCreateUserError(null);
                    setNewUserForm({ ...newUserForm, name: e.target.value });
                  }}
                  placeholder="Full Name"
                  aria-label="New user name"
                  className="md:col-span-2 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                />
                <input
                  type="email"
                  required
                  value={newUserForm.email}
                  onChange={(e) => {
                    setCreateUserError(null);
                    setNewUserForm({ ...newUserForm, email: e.target.value });
                  }}
                  placeholder="user@adukkala.in"
                  aria-label="New user email"
                  className="md:col-span-3 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                />
                <input
                  type="tel"
                  value={newUserForm.phone}
                  onChange={(e) => {
                    setCreateUserError(null);
                    setNewUserForm({ ...newUserForm, phone: e.target.value });
                  }}
                  placeholder="Mobile Number (optional)"
                  aria-label="New user phone"
                  className="md:col-span-2 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newUserForm.password}
                  onChange={(e) => {
                    setCreateUserError(null);
                    setNewUserForm({ ...newUserForm, password: e.target.value });
                  }}
                  placeholder="Password (min 6 chars)"
                  aria-label="New user password"
                  className="md:col-span-2 px-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                />
                <select
                  aria-label="New user role"
                  value={newUserForm.role}
                  onChange={(e) => {
                    setCreateUserError(null);
                    setNewUserForm({ ...newUserForm, role: e.target.value as 'customer' | 'staff' | 'manager' });
                  }}
                  className="md:col-span-1 px-3 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl font-medium"
                >
                  <option value="customer">Customer</option>
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                </select>
                <button
                  type="submit"
                  disabled={isCreatingUser}
                  className="md:col-span-2 btn-editorial-primary disabled:opacity-50"
                >
                  {isCreatingUser ? 'Adding...' : 'Add User'}
                </button>
                </div>
              </form>

              <div className="space-y-3">
                {staffUsers.map((u) => (
                  <div
                    key={u.id}
                    className="editorial-card bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold text-[17px] text-[#20201E]">{u.name}</span>
                        <span className="uppercase text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#B69A63]/20 text-[#493528]">
                          {u.role}
                        </span>
                        <span
                          className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${
                            u.isActive ? 'bg-[#596B45]/15 text-[#596B45]' : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                      <div className="text-[14px] text-[#77736D] mt-0.5">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </div>
                    </div>

                    {u.id !== authUser?.id && u.role !== 'admin' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Change role for ${u.name}`}
                          value={u.role}
                          onChange={(e) =>
                            void updateStaffUserRole(u.id, e.target.value as 'customer' | 'staff' | 'manager')
                          }
                          className="px-3 py-2 rounded-xl border border-[#E2DBD0] bg-[#F7F4EE] text-[13px] font-medium"
                        >
                          <option value="customer">Customer</option>
                          <option value="staff">Staff</option>
                          <option value="manager">Manager</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void toggleStaffUserStatus(u.id)}
                          className="btn-editorial-secondary"
                        >
                          {u.isActive ? 'Disable Account' : 'Enable Account'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 7: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-8">
              <div className="space-y-1.5">
                <h1 className="type-section text-[#20201E]">Restaurant Settings</h1>
                <p className="type-body text-[#77736D]">
                  Configure venue identity, hours, and service policies.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (isSavingSettings) return;
                  setIsSavingSettings(true);
                  const res = await updateWebsiteConfig(settingsForm);
                  setIsSavingSettings(false);
                  if (res.ok) {
                    setSettingsDraft({});
                  }
                }}
                className="editorial-card bg-white space-y-5 max-w-2xl text-[15px]"
              >
                <div>
                  <label htmlFor="set-name" className="block font-semibold text-[#20201E] mb-2">
                    Establishment Name
                  </label>
                  <input
                    id="set-name"
                    type="text"
                    value={settingsForm.restaurantName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, restaurantName: e.target.value })
                    }
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label htmlFor="set-ml-tagline" className="block font-semibold text-[#20201E] mb-2">
                    Malayalam Tagline
                  </label>
                  <input
                    id="set-ml-tagline"
                    type="text"
                    value={settingsForm.malayalamTagline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, malayalamTagline: e.target.value })
                    }
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl font-malayalam"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-phone" className="block font-semibold text-[#20201E] mb-2">
                      Reservation Phone
                    </label>
                    <input
                      id="set-phone"
                      type="tel"
                      value={settingsForm.phone}
                      onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                      placeholder="Configure contact number"
                      className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-email" className="block font-semibold text-[#20201E] mb-2">
                      Contact Email
                    </label>
                    <input
                      id="set-email"
                      type="email"
                      value={settingsForm.email}
                      onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                      placeholder="Configure kitchen email"
                      className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="set-hours" className="block font-semibold text-[#20201E] mb-2">
                    Opening Hours
                  </label>
                  <input
                    id="set-hours"
                    type="text"
                    value={settingsForm.openingHours}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, openingHours: e.target.value })
                    }
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                  />
                </div>

                <div>
                  <label htmlFor="set-delivery-areas" className="block font-semibold text-[#20201E] mb-2">
                    Delivery Service Areas
                  </label>
                  <input
                    id="set-delivery-areas"
                    type="text"
                    value={settingsForm.deliveryAreas}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, deliveryAreas: e.target.value })
                    }
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                  />
                </div>

                <div>
                  <label htmlFor="set-address" className="block font-semibold text-[#20201E] mb-2">
                    Address
                  </label>
                  <textarea
                    id="set-address"
                    rows={2}
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, address: e.target.value })
                    }
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl"
                  />
                </div>

                <div className="p-5 bg-[#EDE7DC]/70 rounded-xl border border-[#E2DBD0] text-[#20201E] leading-relaxed">
                  <strong>2-Minute Grace Policy:</strong> Active across all tables. Diners have 120 seconds to modify or cancel tickets before kitchen lock.
                </div>

                <button
                  type="submit"
                  disabled={isSavingSettings}
                  className="btn-editorial-primary disabled:opacity-50"
                >
                  {isSavingSettings ? 'Saving...' : 'Save Settings'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Order Audit Modal */}
      {selectedOrder && (
        <ModalDialog
          open={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          labelledBy="owner-audit-title"
          maxWidthClass="max-w-lg"
        >
          <div className="bg-white rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden">
            <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="owner-audit-title" className="font-display text-3xl font-medium">
                  Order Audit #{selectedOrder.id}
                </h1>
                <p className="text-[15px] text-[#A9A39A] mt-0.5">
                  Table {selectedOrder.tableNumber} · {selectedOrder.customerName}
                  {selectedOrder.customerPhone ? ` · ${selectedOrder.customerPhone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close audit modal"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-5 text-[15px]">
              <div className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Placed</span>
                  <span className="font-mono font-medium">
                    {new Date(selectedOrder.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Status</span>
                  <span
                    className={`font-semibold uppercase ${
                      selectedOrder.status === 'CANCELLED' || selectedOrder.status === 'rejected'
                        ? 'text-rose-700'
                        : 'text-[#596B45]'
                    }`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                {selectedOrder.cancelledAt && (
                  <div className="flex justify-between">
                    <span className="text-[#77736D]">Cancelled At</span>
                    <span className="font-mono">
                      {new Date(selectedOrder.cancelledAt).toLocaleString()} ({selectedOrder.cancelledBy || 'customer'})
                    </span>
                  </div>
                )}
                {selectedOrder.cancellationReason && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#77736D]">Cancellation Reason</span>
                    <span className="text-right text-rose-800">{selectedOrder.cancellationReason}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Payment</span>
                  <span className="font-semibold text-[#596B45]">
                    {formatPaymentStatusLabel(selectedOrder.paymentStatus, selectedOrder.refundStatus)} ·{' '}
                    {formatPaymentMethodLabel(selectedOrder.paymentMethod)}
                  </span>
                </div>
                {selectedOrder.refundNotes && (
                  <div className="flex justify-between gap-4">
                    <span className="text-[#77736D]">Refund Status</span>
                    <span className="text-right text-purple-800 font-medium">
                      {selectedOrder.refundNotes}
                    </span>
                  </div>
                )}
                {(selectedOrder.razorpayPaymentId || selectedOrder.transactionRef) && (
                  <div className="flex justify-between">
                    <span className="text-[#77736D]">Reference</span>
                    <span className="font-mono">
                      {selectedOrder.razorpayPaymentId || selectedOrder.transactionRef}
                    </span>
                  </div>
                )}
              </div>

              <div className="border border-[#E2DBD0] rounded-xl p-5 space-y-2.5">
                {selectedOrder.items.map((i, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between py-1.5 border-b border-[#E2DBD0]/60 last:border-none"
                  >
                    <span>
                      {i.quantity}× {i.name}
                    </span>
                    <span className="font-mono font-semibold">₹{i.price * i.quantity}</span>
                  </div>
                ))}
                <div className="pt-3 border-t border-[#E2DBD0] flex justify-between font-semibold text-[18px] text-[#20201E]">
                  <span>Total Bill</span>
                  <span className="font-mono">₹{selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {!isPaymentPaid(selectedOrder.paymentStatus) &&
                  selectedOrder.paymentMethod !== 'RAZORPAY' &&
                  selectedOrder.status !== 'CANCELLED' &&
                  selectedOrder.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => {
                      updatePaymentStatus(selectedOrder.id, 'PAID', 'PAY_AT_COUNTER');
                      setSelectedOrder(null);
                    }}
                    className="btn-editorial-primary"
                  >
                    Mark Paid at Counter
                  </button>
                )}
                {selectedOrder.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        updateOrderStatus(selectedOrder.id, 'accepted');
                        setSelectedOrder(null);
                      }}
                      className="btn-editorial-dark"
                    >
                      Accept Order
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateOrderStatus(selectedOrder.id, 'rejected');
                        setSelectedOrder(null);
                      }}
                      className="px-5 py-3 rounded-xl bg-rose-100 text-rose-800 font-semibold text-[15px]"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Add / Edit Kerala Dish Modal */}
      <ModalDialog
        open={isDishModalOpen}
        onClose={() => setIsDishModalOpen(false)}
        labelledBy="admin-dish-modal-title"
        maxWidthClass="max-w-2xl"
      >
        <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
          <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
            <div>
              <h1 id="admin-dish-modal-title" className="font-display text-3xl font-medium">
                {editingDishId ? 'Edit Kerala Dish' : 'Add New Kerala Dish'}
              </h1>
              <p className="text-[15px] text-[#A9A39A] mt-0.5">
                Published immediately to the live customer menu &amp; structured SEO schema.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDishModalOpen(false)}
              aria-label="Close dish dialog"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSaveDish} className="p-6 sm:p-7 overflow-y-auto space-y-5 text-[15px]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="dish-name" className="block font-semibold text-[#20201E] mb-2">
                  Dish Name
                </label>
                <input
                  id="dish-name"
                  type="text"
                  required
                  value={dishForm.name}
                  onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                  placeholder="e.g. Chemmeen Roast"
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="dish-ml-name" className="block font-semibold text-[#20201E] mb-2">
                  Malayalam Name (Optional)
                </label>
                <input
                  id="dish-ml-name"
                  type="text"
                  value={dishForm.malayalamName || ''}
                  onChange={(e) => setDishForm({ ...dishForm, malayalamName: e.target.value })}
                  placeholder="e.g. ചെമ്മീൻ റോസ്റ്റ്"
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl font-malayalam focus:border-[#596B45] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="dish-category" className="block font-semibold text-[#20201E] mb-2">
                  Category
                </label>
                <select
                  id="dish-category"
                  value={dishForm.category}
                  onChange={(e) => setDishForm({ ...dishForm, category: e.target.value })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl"
                >
                  {menuCategories
                    .filter((c) => c !== 'All')
                    .map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label htmlFor="dish-price" className="block font-semibold text-[#20201E] mb-2">
                  Price (₹)
                </label>
                <input
                  id="dish-price"
                  type="number"
                  min={1}
                  required
                  value={dishForm.price}
                  onChange={(e) => setDishForm({ ...dishForm, price: Number(e.target.value) })}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl font-mono"
                />
              </div>

              <div>
                <label htmlFor="dish-region" className="block font-semibold text-[#20201E] mb-2">
                  Region / Heritage
                </label>
                <input
                  id="dish-region"
                  type="text"
                  value={dishForm.region || ''}
                  onChange={(e) => setDishForm({ ...dishForm, region: e.target.value })}
                  placeholder="Malabar / Kuttanad"
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl"
                />
              </div>
            </div>

            <div>
              <label htmlFor="dish-desc" className="block font-semibold text-[#20201E] mb-2">
                Editorial Description
              </label>
              <textarea
                id="dish-desc"
                rows={3}
                value={dishForm.description}
                onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                placeholder="Describe spices, cooking method, and accompaniments..."
                className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
              />
            </div>

            {/* Image Upload & URL */}
            <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="font-semibold text-[#20201E]">Dish Photography</span>
                <label className="btn-editorial-secondary cursor-pointer inline-flex items-center gap-2 py-2.5 px-4 text-[14px]">
                  <Upload className="w-4 h-4" />
                  <span>Upload Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleDishImageUpload}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="flex items-center gap-4">
                <img
                  src={dishForm.image}
                  alt={dishForm.name || 'Dish preview'}
                  className="w-20 h-16 rounded-lg object-cover bg-[#EDE7DC] shrink-0 border border-[#E2DBD0]"
                />
                <input
                  type="text"
                  aria-label="Dish image path or URL"
                  value={dishForm.image}
                  onChange={(e) => setDishForm({ ...dishForm, image: e.target.value })}
                  placeholder="/images/menu/dish-name.webp"
                  className="flex-1 px-4 py-2.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[14px] font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label htmlFor="dish-classification" className="block font-semibold text-[#20201E] mb-2">
                  Food Classification
                </label>
                <select
                  id="dish-classification"
                  required
                  value={dishForm.classification || (dishForm.isVeg ? 'Veg' : 'Non-Veg')}
                  onChange={(e) => {
                    const cls = e.target.value as 'Veg' | 'Non-Veg';
                    setDishForm({
                      ...dishForm,
                      classification: cls,
                      isVeg: cls === 'Veg'
                    });
                  }}
                  className="w-full px-4 py-3 bg-white border border-[#E2DBD0] rounded-xl font-medium text-[#20201E] focus:border-[#596B45] focus:outline-none"
                >
                  <option value="Veg">Veg</option>
                  <option value="Non-Veg">Non-Veg</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5 items-end">
                <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E2DBD0] cursor-pointer h-[48px]">
                  <input
                    type="checkbox"
                    checked={Boolean(dishForm.isBestseller)}
                    onChange={(e) => setDishForm({ ...dishForm, isBestseller: e.target.checked })}
                    className="accent-[#B69A63] w-4 h-4"
                  />
                  <span className="text-[13px] font-medium truncate">Bestseller</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E2DBD0] cursor-pointer h-[48px]">
                  <input
                    type="checkbox"
                    checked={Boolean(dishForm.isChefSpecial)}
                    onChange={(e) => setDishForm({ ...dishForm, isChefSpecial: e.target.checked })}
                    className="accent-[#493528] w-4 h-4"
                  />
                  <span className="text-[13px] font-medium truncate">Chef&apos;s Pick</span>
                </label>

                <label className="flex items-center gap-2 p-3 rounded-xl bg-white border border-[#E2DBD0] cursor-pointer h-[48px]">
                  <input
                    type="checkbox"
                    checked={dishForm.isAvailable}
                    onChange={(e) => setDishForm({ ...dishForm, isAvailable: e.target.checked })}
                    className="accent-[#596B45] w-4 h-4"
                  />
                  <span className="text-[13px] font-medium truncate">In Stock</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-[#E2DBD0]">
              <button
                type="button"
                onClick={() => setIsDishModalOpen(false)}
                className="btn-editorial-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingDish}
                className="btn-editorial-primary disabled:opacity-50"
              >
                {isSavingDish
                  ? 'Saving...'
                  : editingDishId
                    ? 'Save Dish Changes'
                    : 'Add Dish to Menu'}
              </button>
            </div>
          </form>
        </div>
      </ModalDialog>

      <PosClosingModal
        open={isPosClosingOpen}
        preview={settlementPreview}
        loadingPreview={settlementPreviewLoading}
        onClose={() => setIsPosClosingOpen(false)}
        onConfirmClose={async (payload) => {
          const res = await closePosSession(payload);
          if (res.ok) {
            setIsPosClosingOpen(false);
          }
          return { ok: res.ok, error: res.error };
        }}
      />
    </div>
  );
};
