import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type {
  MenuItem,
  Order,
  TableInfo,
  WebsiteConfig,
  WorkspaceType,
  CartItem,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  GuestProfile,
  CategoryInfo,
  AuthUser,
  OwnerTabType,
  UserRole,
  CustomerDishRating,
  FoodReviewRecord,
  NotificationPopup,
  NotificationPopupAction,
  StaffCallRecord,
  StaffStationResponse,
  AnalyticsResponse,
  PosStatusInfo,
  PosDashboardSummary,
  PosSettlementPreview,
  DailySettlementRecord,
  PaginatedOrdersResponse
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_MENU_ITEMS,
  INITIAL_TABLES,
  INITIAL_WEBSITE_CONFIG
} from '../data/initialData';
import { apiRequest, ApiError, setAuthToken } from '../utils/api';
import {
  connectSocket,
  getOrCreateSocket,
  isSocketConnected,
  refreshSocketAuthSession,
  resubscribeTrackedOrders,
  subscribeToOrderRoom,
  type MenuUpdatedPayload,
  type OrderRealtimePayload,
  type PosRealtimePayload,
  type RatingUpdatedPayload,
  type ReviewDeletedPayload,
  type ReviewSubmittedPayload,
  type SettingsUpdatedPayload,
  type SettlementCreatedPayload,
  type SocketConnectionState,
  type StaffCallPayload,
  type StaffStationSyncPayload,
  type TableUpdatedPayload
} from '../utils/socket';

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface PlaceOrderResult {
  ok: boolean;
  orderId?: string;
  order?: Order;
  deduplicated?: boolean;
  error?: string;
}

function getActionErrorMessage(err: unknown, fallback: string): string | null {
  if (err instanceof ApiError && err.isAborted) return null;
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

interface RazorpayInitResult {
  ok: boolean;
  keyId?: string;
  razorpayOrderId?: string;
  amount?: number;
  currency?: string;
  order?: Order;
  error?: string;
}

interface DemoContextType {
  // Navigation & Route Guarding
  activeWorkspace: WorkspaceType;
  setActiveWorkspace: (ws: WorkspaceType, targetOwnerTab?: OwnerTabType) => void;
  ownerTab: OwnerTabType;
  setOwnerTab: (tab: OwnerTabType) => void;
  intendedPath: string | null;
  lastDeniedPath: string | null;
  getPermittedRouteForRole: (role: UserRole) => { workspace: WorkspaceType; ownerTab?: OwnerTabType; path: string };

  // Auth
  authUser: AuthUser | null;
  authLoading: boolean;
  loginStaff: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  loginWithGoogle: (credential: string) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  getGoogleClientId: () => Promise<string>;
  updateMyPhone: (phone: string) => Promise<ActionResult>;
  registerCustomer: (payload: {
    name: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  logoutStaff: () => Promise<void>;
  refreshAuth: () => Promise<AuthUser | null>;
  staffUsers: AuthUser[];
  loadStaffUsers: () => Promise<void>;
  createStaffUser: (payload: {
    name: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
    role: UserRole;
  }) => Promise<{ ok: boolean; error?: string }>;
  toggleStaffUserStatus: (userId: string) => Promise<void>;
  updateStaffUserRole: (userId: string, role: 'customer' | 'manager' | 'staff') => Promise<void>;
  updateStaffUserPhone: (userId: string, phone: string) => Promise<ActionResult>;

  // Table & Menu Selection
  currentTable: string;
  setCurrentTable: (tableId: string) => void;
  requestedMenuCategory: string | null;
  setRequestedMenuCategory: (cat: string | null) => void;
  requestedCollection: string | null;
  setRequestedCollection: (colId: string | null) => void;
  requestedSearchQuery: string | null;
  setRequestedSearchQuery: (q: string | null) => void;
  requestedDetailItem: MenuItem | null;
  setRequestedDetailItem: (item: MenuItem | null) => void;
  requestedDietary: 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special' | null;
  setRequestedDietary: (d: 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special' | null) => void;
  openMenuWithCategory: (cat: string) => void;
  openMenuWithCollection: (colId: string) => void;
  openMenuWithSearch: (query: string) => void;
  openMenuWithDietary: (diet: 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special') => void;

  // Categories & Menu Catalog (MongoDB synced)
  categories: CategoryInfo[];
  menuLoading: boolean;
  ordersLoading: boolean;
  addCategory: (cat: { name: string; description: string; bannerImage?: string }) => Promise<ActionResult>;
  deleteCategory: (id: string) => Promise<ActionResult>;
  menuItems: MenuItem[];
  tables: TableInfo[];
  addMenuItem: (item: Omit<MenuItem, 'id'>) => Promise<ActionResult>;
  updateMenuItem: (id: string, updates: Partial<MenuItem>) => Promise<ActionResult>;
  deleteMenuItem: (id: string) => Promise<ActionResult>;
  restoreMenuItem: (id: string) => Promise<ActionResult>;
  toggleItemAvailability: (id: string) => Promise<ActionResult>;
  toggleItemBestseller: (id: string) => Promise<ActionResult>;
  updateMenuItemPrice: (id: string, newPrice: number) => Promise<ActionResult>;
  seedMenuCatalog: () => Promise<number>;
  toggleTableActive: (id: string) => Promise<ActionResult>;

  // Pending Order Selection (before Place Order)
  cart: CartItem[];
  addToCart: (item: MenuItem, quantity?: number, notes?: string) => void;
  removeFromCart: (itemId: string) => void;
  updateCartQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartTax: number;
  cartGrandTotal: number;

  // Optional Guest Pass preferences (never blocks Dine-In ordering)
  guestProfile: GuestProfile;
  updateGuestProfile: (updates: Partial<GuestProfile>) => void;
  signOutGuest: () => void;

  // Orders (MongoDB persisted)
  orders: Order[];
  myOrders: Order[];
  ordersRealtimeVersion: number;
  fetchPaginatedOrders: (params: {
    page: number;
    limit?: number;
    payment?: 'all' | 'paid' | 'unpaid';
    search?: string;
    signal?: AbortSignal;
  }) => Promise<PaginatedOrdersResponse>;
  activeOrderId: string | null;
  setActiveOrderId: (id: string | null) => void;
  refreshOrders: () => Promise<void>;
  refreshMyOrders: () => Promise<void>;
  placeOrder: (options?: {
    paymentMethod?: 'PAY_AT_COUNTER' | 'RAZORPAY';
    orderType?: 'dine-in' | 'pickup' | 'delivery';
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    specialInstructions?: string;
    idempotencyKey?: string;
  }) => Promise<PlaceOrderResult>;
  initiateRazorpayPayment: (orderId: string, token?: string) => Promise<RazorpayInitResult>;
  verifyRazorpayPayment: (
    orderId: string,
    payload: {
      token?: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ) => Promise<PlaceOrderResult>;
  recordRazorpayFailure: (orderId: string, token?: string, reason?: string) => Promise<PlaceOrderResult>;
  switchOrderToCounter: (orderId: string, token?: string) => Promise<PlaceOrderResult>;
  updateExistingOrder: (
    orderId: string,
    updatedItems: { menuItemId: string; name: string; price: number; quantity: number; isVeg: boolean }[],
    newInstructions?: string
  ) => Promise<void>;
  cancelOrder: (
    orderId: string,
    reason?: string
  ) => Promise<{ ok: boolean; order?: Order; message?: string; error?: string }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  updatePaymentStatus: (
    orderId: string,
    status: PaymentStatus,
    method?: PaymentMethod,
    txnRef?: string
  ) => Promise<void>;

  // Timer helpers
  getOrderRemainingSeconds: (order: Order) => number;

  // Website Config (MongoDB persisted)
  websiteConfig: WebsiteConfig;
  updateWebsiteConfig: (updates: Partial<WebsiteConfig>) => Promise<ActionResult>;
  publishWebsite: () => Promise<ActionResult>;

  // Food Ratings (MongoDB persisted)
  myRatings: Record<string, CustomerDishRating>;
  foodReviews: FoodReviewRecord[];
  loadFoodReviews: () => Promise<void>;
  deleteFoodReview: (ratingId: string) => Promise<void>;
  submitFoodRating: (
    foodItemId: string,
    rating: number,
    review?: string
  ) => Promise<{
    ok: boolean;
    averageRating?: number;
    ratingCount?: number;
    updatedExisting?: boolean;
    error?: string;
  }>;

  // Staff Calls & Staff Station Archive
  staffCalls: StaffCallRecord[];
  activeTableCall: StaffCallRecord | null;
  loadStaffCalls: () => Promise<void>;
  loadTableStaffCall: (tableId?: string) => Promise<void>;
  requestStaffCall: (payload?: {
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    orderNumber?: string;
    note?: string;
  }) => Promise<{ ok: boolean; staffCall?: StaffCallRecord; deduplicated?: boolean; error?: string }>;
  acknowledgeStaffCall: (callId: string) => Promise<ActionResult>;
  resolveStaffCall: (callId: string) => Promise<ActionResult>;
  staffStationData: StaffStationResponse;
  staffStationLoading: boolean;
  loadStaffStationTickets: () => Promise<void>;

  // Analytics
  analyticsData: AnalyticsResponse | null;
  analyticsLoading: boolean;
  analyticsVersion: number;
  loadAnalytics: (params?: { range?: string; from?: string; to?: string }) => Promise<void>;

  // POS Business Day, Closing & Settlements
  posStatus: PosStatusInfo;
  posDashboard: PosDashboardSummary | null;
  settlementPreview: PosSettlementPreview | null;
  settlementPreviewLoading: boolean;
  settlements: DailySettlementRecord[];
  settlementsLoading: boolean;
  loadPosStatus: () => Promise<void>;
  loadPosDashboard: () => Promise<void>;
  loadSettlementPreview: () => Promise<PosSettlementPreview | null>;
  closePosSession: (payload: {
    actualCashCounted: number;
    closingNotes?: string;
    allowInFlightOnline?: boolean;
  }) => Promise<{ ok: boolean; settlement?: DailySettlementRecord; error?: string }>;
  reopenPosSession: () => Promise<{ ok: boolean; isNewBusinessDate?: boolean; error?: string }>;
  loadSettlements: (filters?: {
    from?: string;
    to?: string;
    businessDate?: string;
    closedBy?: string;
    status?: string;
  }) => Promise<void>;

  // Utilities & Notifications
  socketStatus: SocketConnectionState;
  resetDemoData: () => void;
  toastMessage: string | null;
  toastAction: NotificationPopupAction | null;
  showToast: (
    msg: string,
    options?: { action?: NotificationPopupAction; durationMs?: number }
  ) => void;
  dismissToast: () => void;
  notificationPopup: NotificationPopup | null;
  showNotificationPopup: (popup: NotificationPopup) => void;
  dismissNotificationPopup: () => void;
}

const DemoContext = createContext<DemoContextType | undefined>(undefined);

const DRAFT_STORAGE_KEY = 'adukkala_draft_v2';
const GUEST_SESSION_KEY = 'adukkala_guest_session_v1';
const GUEST_ORDER_TOKENS_KEY = 'adukkala_guest_order_tokens_v1';

function loadGuestOrderTokens(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(GUEST_ORDER_TOKENS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) {
        clean[k.trim()] = v.trim();
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function persistGuestOrderTokens(map: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_ORDER_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function getOrCreateGuestSessionId(): string {
  if (typeof window === 'undefined') return 'server-session';
  try {
    const existing = localStorage.getItem(GUEST_SESSION_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(GUEST_SESSION_KEY, generated);
    return generated;
  } catch {
    return `guest-${Date.now()}`;
  }
}

const DEFAULT_GUEST_PROFILE: GuestProfile = {
  name: '',
  phone: '',
  email: '',
  dietaryPreference: 'all',
  diningMode: 'dine-in',
  savedAddress: '',
  isSignedIn: false
};

export function routeRolesFor(
  ws: WorkspaceType,
  ownerTab: OwnerTabType = 'overview'
): UserRole[] | null {
  if (ws === 'profile') return ['customer', 'admin', 'manager', 'staff'];
  if (ws === 'waiter') return ['admin', 'manager', 'staff'];
  if (ws === 'qr') return ['admin', 'manager'];
  if (ws === 'owner') {
    if (ownerTab === 'menu' || ownerTab === 'reviews' || ownerTab === 'settlements') {
      return ['admin', 'manager'];
    }
    if (ownerTab === 'orders') return ['admin', 'manager', 'staff'];
    return ['admin'];
  }
  return null;
}

export function workspaceToPath(ws: WorkspaceType, ownerTab: OwnerTabType = 'overview'): string {
  if (ws === 'landing') return '/';
  if (ws === 'tracking') return '/orders';
  if (ws === 'profile') return '/profile';
  if (ws === 'login') return '/login';
  if (ws === 'unauthorized') return '/unauthorized';
  if (ws === 'waiter') return '/staff/dashboard';
  if (ws === 'qr') return '/admin/tables';
  if (ws === 'owner') {
    if (ownerTab === 'orders') return '/admin/orders';
    if (ownerTab === 'menu') return '/admin/foods';
    if (ownerTab === 'reviews') return '/admin/reviews';
    if (ownerTab === 'settlements') return '/admin/settlements';
    if (ownerTab === 'users') return '/admin/users';
    if (ownerTab === 'settings') return '/admin/settings';
    return '/admin/dashboard';
  }
  return '/';
}

function normalizeTableParam(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^\d$/.test(trimmed)) {
    const padded = `0${trimmed}`;
    if (INITIAL_TABLES.some((t) => t.id === padded)) return padded;
  }
  return trimmed;
}

function buildHomepageRedirectFromMenuUrl(search: string): string {
  const params = new URLSearchParams(search);
  if (params.get('view') === 'menu') {
    params.delete('view');
  }
  const qs = params.toString();
  return qs ? `/?${qs}` : '/';
}

function parseLocationRoute(): {
  workspace: WorkspaceType;
  ownerTab: OwnerTabType;
  tableParam: string | null;
  isExplicitProtectedUrl: boolean;
  pathRoleOverride: UserRole[] | null;
  redirectHomeUrl: string | null;
} {
  if (typeof window === 'undefined') {
    return {
      workspace: 'landing',
      ownerTab: 'overview',
      tableParam: null,
      isExplicitProtectedUrl: false,
      pathRoleOverride: null,
      redirectHomeUrl: null
    };
  }
  const pathname = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const tableParam = normalizeTableParam(params.get('table'));
  const viewParam = params.get('view');

  if (pathname === '/login' || pathname === '/register' || pathname === '/signup') {
    return { workspace: 'login', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: false, pathRoleOverride: null, redirectHomeUrl: null };
  }
  if (pathname === '/unauthorized' || pathname === '/403') {
    return { workspace: 'unauthorized', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: false, pathRoleOverride: null, redirectHomeUrl: null };
  }
  if (pathname === '/staff' || pathname === '/staff/dashboard') {
    return { workspace: 'waiter', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager', 'staff'], redirectHomeUrl: null };
  }
  if (pathname === '/staff/orders') {
    return { workspace: 'owner', ownerTab: 'orders', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager', 'staff'], redirectHomeUrl: null };
  }
  if (pathname === '/manager' || pathname === '/manager/dashboard' || pathname === '/manager/orders') {
    return { workspace: 'owner', ownerTab: 'orders', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/manager/menu' || pathname === '/manager/foods' || pathname === '/manager/categories') {
    return { workspace: 'owner', ownerTab: 'menu', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/manager/reviews') {
    return { workspace: 'owner', ownerTab: 'reviews', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/manager/tables') {
    return { workspace: 'qr', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/admin' || pathname === '/admin/dashboard') {
    return { workspace: 'owner', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/users') {
    return { workspace: 'owner', ownerTab: 'users', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/menu' || pathname === '/admin/foods' || pathname === '/admin/categories') {
    return { workspace: 'owner', ownerTab: 'menu', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/reviews') {
    return { workspace: 'owner', ownerTab: 'reviews', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/settlements' || pathname === '/manager/settlements') {
    return { workspace: 'owner', ownerTab: 'settlements', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/tables') {
    return { workspace: 'qr', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/orders') {
    return { workspace: 'owner', ownerTab: 'orders', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin', 'manager', 'staff'], redirectHomeUrl: null };
  }
  if (pathname === '/admin/settings') {
    return { workspace: 'owner', ownerTab: 'settings', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['admin'], redirectHomeUrl: null };
  }
  if (pathname === '/profile' || pathname.startsWith('/profile/') || pathname === '/account' || pathname.startsWith('/account/')) {
    return { workspace: 'profile', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: true, pathRoleOverride: ['customer', 'admin', 'manager', 'staff'], redirectHomeUrl: null };
  }
  if (pathname === '/orders') {
    return { workspace: 'tracking', ownerTab: 'overview', tableParam, isExplicitProtectedUrl: false, pathRoleOverride: null, redirectHomeUrl: null };
  }

  // Legacy /menu or ?view=menu QR deep links redirect cleanly to / preserving all query params
  if (pathname === '/menu' || viewParam === 'menu') {
    return {
      workspace: 'landing',
      ownerTab: 'overview',
      tableParam,
      isExplicitProtectedUrl: false,
      pathRoleOverride: null,
      redirectHomeUrl: buildHomepageRedirectFromMenuUrl(window.location.search)
    };
  }

  const validWorkspaces: WorkspaceType[] = [
    'landing',
    'tracking',
    'profile',
    'waiter',
    'owner',
    'qr',
    'login',
    'unauthorized'
  ];

  if (pathname === '/' || pathname === '/index.html') {
    if (viewParam && validWorkspaces.includes(viewParam as WorkspaceType)) {
      const ws = viewParam as WorkspaceType;
      return {
        workspace: ws,
        ownerTab: 'overview',
        tableParam,
        isExplicitProtectedUrl: routeRolesFor(ws, 'overview') !== null,
        pathRoleOverride: null,
        redirectHomeUrl: null
      };
    }
    return {
      workspace: 'landing',
      ownerTab: 'overview',
      tableParam,
      isExplicitProtectedUrl: false,
      pathRoleOverride: null,
      redirectHomeUrl:
        pathname === '/index.html' ? buildHomepageRedirectFromMenuUrl(window.location.search) : null
    };
  }

  return {
    workspace: 'not-found',
    ownerTab: 'overview',
    tableParam: null,
    isExplicitProtectedUrl: false,
    pathRoleOverride: null,
    redirectHomeUrl: null
  };
}

function loadDraftState() {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const CUSTOMER_ORDER_VISIBILITY_MS = 24 * 60 * 60 * 1000;

function isOrderWithinCustomerWindow(order: Order, serverNowMs: number): boolean {
  return serverNowMs - order.createdAt < CUSTOMER_ORDER_VISIBILITY_MS;
}

export const DemoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute = parseLocationRoute();
  const savedDraft = loadDraftState();

  const [requestedWorkspace, setRequestedWorkspace] = useState<WorkspaceType>(initialRoute.workspace);
  const [ownerTab, setOwnerTabState] = useState<OwnerTabType>(initialRoute.ownerTab);
  const [pathRoleOverride, setPathRoleOverride] = useState<UserRole[] | null>(
    initialRoute.pathRoleOverride
  );
  const [intendedPath, setIntendedPath] = useState<string | null>(
    initialRoute.isExplicitProtectedUrl ? window.location.pathname + window.location.search : null
  );
  const [lastDeniedPath, setLastDeniedPath] = useState<string | null>(
    initialRoute.isExplicitProtectedUrl ? window.location.pathname + window.location.search : null
  );

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [menuLoading, setMenuLoading] = useState<boolean>(true);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [ordersRealtimeVersion, setOrdersRealtimeVersion] = useState<number>(0);
  const [staffUsers, setStaffUsers] = useState<AuthUser[]>([]);

  const [currentTable, setCurrentTableState] = useState<string>(
    initialRoute.tableParam || savedDraft?.currentTable || ''
  );
  const [categories, setCategories] = useState<CategoryInfo[]>(INITIAL_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS);
  const [tables, setTables] = useState<TableInfo[]>(INITIAL_TABLES);
  const [orders, setOrders] = useState<Order[]>([]);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(savedDraft?.activeOrderId || null);
  const [cart, setCart] = useState<CartItem[]>(Array.isArray(savedDraft?.cart) ? savedDraft.cart : []);
  const [websiteConfig, setWebsiteConfig] = useState<WebsiteConfig>(INITIAL_WEBSITE_CONFIG);
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(
    savedDraft?.guestProfile || DEFAULT_GUEST_PROFILE
  );
  const [guestSessionId] = useState<string>(() => getOrCreateGuestSessionId());
  const [myRatings, setMyRatings] = useState<Record<string, CustomerDishRating>>({});
  const [foodReviews, setFoodReviews] = useState<FoodReviewRecord[]>([]);
  const [requestedMenuCategory, setRequestedMenuCategory] = useState<string | null>(null);
  const [requestedCollection, setRequestedCollection] = useState<string | null>(null);
  const [requestedSearchQuery, setRequestedSearchQuery] = useState<string | null>(null);
  const [requestedDetailItem, setRequestedDetailItem] = useState<MenuItem | null>(null);
  const [requestedDietary, setRequestedDietary] = useState<
    'all' | 'veg' | 'non-veg' | 'bestseller' | 'special' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<NotificationPopupAction | null>(null);
  const [staffCalls, setStaffCalls] = useState<StaffCallRecord[]>([]);
  const [activeTableCall, setActiveTableCall] = useState<StaffCallRecord | null>(null);
  const [staffStationData, setStaffStationData] = useState<StaffStationResponse>({
    liveTickets: [],
    servedHistory: [],
    archivedTickets: []
  });
  const [staffStationLoading, setStaffStationLoading] = useState<boolean>(false);
  const [analyticsData, setAnalyticsData] = useState<AnalyticsResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState<boolean>(false);
  const [analyticsVersion, setAnalyticsVersion] = useState<number>(0);
  const [posStatus, setPosStatus] = useState<PosStatusInfo>({
    posOpen: true,
    status: 'OPEN',
    currentIstDate: '',
    isCrossedMidnight: false,
    activeSession: null,
    lastClosedSession: null,
    message: 'POS is open and accepting orders.'
  });
  const [posDashboard, setPosDashboard] = useState<PosDashboardSummary | null>(null);
  const [settlementPreview, setSettlementPreview] = useState<PosSettlementPreview | null>(null);
  const [settlementPreviewLoading, setSettlementPreviewLoading] = useState<boolean>(false);
  const [settlements, setSettlements] = useState<DailySettlementRecord[]>([]);
  const [settlementsLoading, setSettlementsLoading] = useState<boolean>(false);
  const [notificationPopup, setNotificationPopup] = useState<NotificationPopup | null>(null);
  const [socketStatus, setSocketStatus] = useState<SocketConnectionState>('disconnected');
  const toastTimerRef = useRef<number | null>(null);
  const pendingSubmitRef = useRef<boolean>(false);
  const hasBootstrappedRef = useRef<boolean>(false);
  const ordersAbortRef = useRef<AbortController | null>(null);
  const serverClockOffsetRef = useRef<number>(0);
  const processedEventIdsRef = useRef<Set<string>>(new Set());
  const wasSocketDisconnectedRef = useRef<boolean>(false);
  const authUserRef = useRef<AuthUser | null>(null);
  const currentTableRef = useRef<string>('');
  const activeOrderIdRef = useRef<string | null>(null);
  const authEpochRef = useRef<number>(0);
  const guestOrderTokensRef = useRef<Record<string, string>>(loadGuestOrderTokens());

  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  useEffect(() => {
    currentTableRef.current = currentTable;
  }, [currentTable]);

  useEffect(() => {
    activeOrderIdRef.current = activeOrderId;
  }, [activeOrderId]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToastMessage(null);
    setToastAction(null);
  }, []);

  const showToast = useCallback(
    (msg: string, options?: { action?: NotificationPopupAction; durationMs?: number }) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToastMessage(msg);
      setToastAction(options?.action || null);
      const duration = options?.durationMs ?? (options?.action ? 10000 : 3800);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage((prev) => (prev === msg ? null : prev));
        setToastAction((prev) => (prev === (options?.action || null) ? null : prev));
        toastTimerRef.current = null;
      }, duration);
    },
    []
  );

  const showNotificationPopup = useCallback((popup: NotificationPopup) => {
    setNotificationPopup(popup);
  }, []);

  const dismissNotificationPopup = useCallback(() => {
    setNotificationPopup(null);
  }, []);

  const getPermittedRouteForRole = useCallback(
    (role: UserRole): { workspace: WorkspaceType; ownerTab?: OwnerTabType; path: string } => {
      if (role === 'admin') {
        return { workspace: 'owner', ownerTab: 'overview', path: '/admin/dashboard' };
      }
      if (role === 'manager' || role === 'staff') {
        return { workspace: 'owner', ownerTab: 'orders', path: '/admin/orders' };
      }
      return { workspace: 'profile', path: '/profile' };
    },
    []
  );

  // Enforce route protection cleanly
  const isOpsSessionUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );
  const requiredRoles = pathRoleOverride ?? routeRolesFor(requestedWorkspace, ownerTab);
  let activeWorkspace: WorkspaceType = requestedWorkspace;
  if (requiredRoles && !authLoading) {
    if (!authUser) {
      activeWorkspace = 'login';
    } else if (!requiredRoles.includes(authUser.role)) {
      activeWorkspace = 'unauthorized';
    }
  } else if (!authLoading && isOpsSessionUser && requestedWorkspace === 'tracking') {
    activeWorkspace = 'unauthorized';
  }

  useEffect(() => {
    if (typeof window === 'undefined' || authLoading) return;
    if (activeWorkspace === 'login' && window.location.pathname !== '/login') {
      window.history.replaceState({}, '', '/login');
    } else if (activeWorkspace === 'unauthorized' && window.location.pathname !== '/unauthorized') {
      window.history.replaceState({}, '', '/unauthorized');
    }
  }, [activeWorkspace, authLoading]);

  const syncBrowserUrl = useCallback(
    (ws: WorkspaceType, tab: OwnerTabType, tableId?: string) => {
      if (typeof window === 'undefined' || ws === 'not-found') return;
      const targetPath = workspaceToPath(ws, tab);
      const currentParams = new URLSearchParams(window.location.search);
      const effectiveTable = (tableId ?? '').trim();
      const shouldKeepTable =
        (ws === 'landing' || ws === 'tracking') && Boolean(effectiveTable);
      let url = targetPath;
      if (shouldKeepTable) {
        const urlTableVal = /^\d+$/.test(effectiveTable)
          ? String(Number(effectiveTable))
          : effectiveTable;
        currentParams.set('table', urlTableVal);
        currentParams.delete('view');
        const qs = currentParams.toString();
        url = qs ? `${targetPath}?${qs}` : targetPath;
      }
      if (window.location.pathname + window.location.search !== url) {
        window.history.pushState({ ws, tab }, '', url);
      }
    },
    []
  );

  const setActiveWorkspace = useCallback(
    (ws: WorkspaceType, targetOwnerTab?: OwnerTabType) => {
      if (
        ws === 'tracking' &&
        !authLoading &&
        authUser &&
        ['admin', 'manager', 'staff'].includes(authUser.role)
      ) {
        const permitted = getPermittedRouteForRole(authUser.role);
        setPathRoleOverride(null);
        setOwnerTabState(permitted.ownerTab || 'overview');
        setRequestedWorkspace(permitted.workspace);
        syncBrowserUrl(permitted.workspace, permitted.ownerTab || 'overview');
        showToast('The Customer Order tab is only for customers. Opened your Dashboard.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      const nextTab = targetOwnerTab ?? (ws === 'owner' ? ownerTab : 'overview');
      const roles = routeRolesFor(ws, nextTab);

      if (roles && !authLoading) {
        if (!authUser) {
          setIntendedPath(workspaceToPath(ws, nextTab));
          setRequestedWorkspace('login');
          syncBrowserUrl('login', 'overview');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (!roles.includes(authUser.role)) {
          setLastDeniedPath(workspaceToPath(ws, nextTab));
          setRequestedWorkspace('unauthorized');
          syncBrowserUrl('unauthorized', 'overview');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }

      if (targetOwnerTab) setOwnerTabState(targetOwnerTab);
      setPathRoleOverride(null);
      setRequestedWorkspace(ws);
      syncBrowserUrl(ws, nextTab, currentTable);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [authLoading, authUser, currentTable, getPermittedRouteForRole, ownerTab, showToast, syncBrowserUrl]
  );

  const setOwnerTab = useCallback(
    (tab: OwnerTabType) => {
      const roles = routeRolesFor('owner', tab);
      if (roles && authUser && !roles.includes(authUser.role)) {
        setLastDeniedPath(workspaceToPath('owner', tab));
        setRequestedWorkspace('unauthorized');
        syncBrowserUrl('unauthorized', 'overview');
        return;
      }
      setPathRoleOverride(null);
      setOwnerTabState(tab);
      if (requestedWorkspace === 'owner') {
        syncBrowserUrl('owner', tab);
      }
    },
    [authUser, requestedWorkspace, syncBrowserUrl]
  );

  // Redirect legacy /menu URLs to / preserving query params, and sync back/forward navigation
  useEffect(() => {
    if (initialRoute.redirectHomeUrl && typeof window !== 'undefined') {
      window.history.replaceState({}, '', initialRoute.redirectHomeUrl);
    }
    const onPopState = () => {
      const parsed = parseLocationRoute();
      if (parsed.redirectHomeUrl && typeof window !== 'undefined') {
        window.history.replaceState({}, '', parsed.redirectHomeUrl);
      }
      setPathRoleOverride(parsed.pathRoleOverride);
      if (parsed.isExplicitProtectedUrl) {
        setLastDeniedPath(window.location.pathname + window.location.search);
      }
      setOwnerTabState(parsed.ownerTab);
      setRequestedWorkspace(parsed.workspace);
      if (parsed.tableParam) setCurrentTableState(parsed.tableParam);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [initialRoute.redirectHomeUrl]);

  // Persist customer draft selection & table ID locally (never fake orders)
  useEffect(() => {
    try {
      const canPersistGuestOrderId = Boolean(
        !authUser && activeOrderId && guestOrderTokensRef.current[activeOrderId]
      );
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          currentTable,
          ...(canPersistGuestOrderId ? { activeOrderId } : {}),
          cart,
          guestProfile
        })
      );
    } catch {
      // ignore
    }
  }, [authUser, currentTable, activeOrderId, cart, guestProfile]);

  /**
   * Resets all authenticated user/customer state and cancels pending order fetches
   * on logout or session expiry without clearing restaurant catalog or cart items.
   * @param {boolean} [isExpiredSession=false] Whether cleanup was triggered by 401 expiry.
   */
  const clearPrivateSessionState = useCallback((isExpiredSession = false) => {
    authEpochRef.current += 1;
    ordersAbortRef.current?.abort();
    processedEventIdsRef.current.clear();

    setAuthToken(null);
    setAuthUser(null);
    setMyOrders([]);
    setOrders([]);
    setActiveOrderId(null);
    setMyRatings({});
    setNotificationPopup(null);
    setStaffUsers([]);
    setStaffCalls([]);
    setStaffStationData({ liveTickets: [], servedHistory: [], archivedTickets: [] });
    setAnalyticsData(null);
    setPosDashboard(null);
    setSettlements([]);
    setFoodReviews([]);
    setPathRoleOverride(null);

    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          delete parsed.activeOrderId;
          localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(parsed));
        }
      }
    } catch {
      // ignore storage errors
    }

    refreshSocketAuthSession({ preserveSubscriptions: false });
    if (isExpiredSession) {
      showToast('Session expired. Please log in again.');
    }
  }, [showToast]);

  const handleSessionExpired = useCallback(() => {
    clearPrivateSessionState(true);
  }, [clearPrivateSessionState]);

  const syncServerClockFromOrders = useCallback((list: Order[]) => {
    const sample = list.find((o) => typeof o.serverNow === 'number');
    if (sample?.serverNow) {
      serverClockOffsetRef.current = sample.serverNow - Date.now();
    }
  }, []);

  const refreshMyOrders = useCallback(
    async (userOverride?: AuthUser | null, signal?: AbortSignal) => {
      const activeUser = userOverride !== undefined ? userOverride : authUser;
      const callEpoch = authEpochRef.current;
      if (!activeUser) {
        setMyOrders([]);
        return;
      }
      try {
        const data = await apiRequest<{ orders: Order[] }>('/api/orders/my', { signal });
        if (callEpoch !== authEpochRef.current) return;
        const rawList = (data.orders || []).filter((o) => o.status !== 'CANCELLED');
        syncServerClockFromOrders(rawList);
        const isOps = ['admin', 'manager', 'staff'].includes(activeUser.role);
        const serverNowMs = Date.now() + serverClockOffsetRef.current;
        const list = isOps
          ? rawList
          : rawList.filter((o) => isOrderWithinCustomerWindow(o, serverNowMs));
        setMyOrders(list);
      } catch (err) {
        if (callEpoch !== authEpochRef.current) return;
        if (err instanceof ApiError && err.isAborted) return;
        if (err instanceof ApiError && err.status === 401) {
          handleSessionExpired();
        }
      }
    },
    [authUser, handleSessionExpired, syncServerClockFromOrders]
  );

  const refreshOrders = useCallback(
    async (userOverride?: AuthUser | null, _tableOverride?: string) => {
      const activeUser = userOverride !== undefined ? userOverride : authUser;
      const callEpoch = authEpochRef.current;

      ordersAbortRef.current?.abort();
      const controller = new AbortController();
      ordersAbortRef.current = controller;
      setOrdersLoading(true);

      try {
        if (activeUser && ['admin', 'manager', 'staff'].includes(activeUser.role)) {
          const data = await apiRequest<{ orders: Order[] }>('/api/orders', {
            signal: controller.signal
          });
          if (callEpoch !== authEpochRef.current) return;
          const list = data.orders || [];
          syncServerClockFromOrders(list);
          setOrders(list);
        } else {
          // Track ONLY orders explicitly held by this guest browser session (verified via cryptographic token)
          const creds = Object.entries(guestOrderTokensRef.current).map(([orderId, token]) => ({
            orderId,
            token
          }));
          if (creds.length > 0) {
            const data = await apiRequest<{ orders: Order[] }>('/api/orders/guest-track', {
              method: 'POST',
              body: JSON.stringify({ credentials: creds }),
              signal: controller.signal
            });
            if (callEpoch !== authEpochRef.current) return;
            const rawList = (data.orders || []).filter((o) => o.status !== 'CANCELLED');
            syncServerClockFromOrders(rawList);
            const serverNowMs = Date.now() + serverClockOffsetRef.current;
            const visible = rawList.filter((o) => isOrderWithinCustomerWindow(o, serverNowMs));
            const validIds = new Set(visible.map((o) => o.id));
            const nextTokens: Record<string, string> = {};
            for (const [k, v] of Object.entries(guestOrderTokensRef.current)) {
              if (validIds.has(k)) nextTokens[k] = v;
            }
            guestOrderTokensRef.current = nextTokens;
            persistGuestOrderTokens(nextTokens);
            setOrders(visible);
          } else {
            setOrders([]);
          }
        }
        if (activeUser && callEpoch === authEpochRef.current) {
          await refreshMyOrders(activeUser, controller.signal);
        } else if (callEpoch === authEpochRef.current) {
          setMyOrders([]);
        }
      } catch (err) {
        if (callEpoch !== authEpochRef.current) return;
        if (err instanceof ApiError && err.isAborted) return;
        if (err instanceof ApiError && err.status === 401) {
          handleSessionExpired();
        }
      } finally {
        if (ordersAbortRef.current === controller) {
          setOrdersLoading(false);
        }
      }
    },
    [authUser, handleSessionExpired, refreshMyOrders, syncServerClockFromOrders]
  );

  const fetchPaginatedOrders = useCallback(
    async (params: {
      page: number;
      limit?: number;
      payment?: 'all' | 'paid' | 'unpaid';
      search?: string;
      signal?: AbortSignal;
    }): Promise<PaginatedOrdersResponse> => {
      const query = new URLSearchParams();
      query.set('page', String(Math.max(1, params.page)));
      query.set('limit', String(params.limit ?? 10));
      if (params.payment && params.payment !== 'all') {
        query.set('payment', params.payment);
      }
      if (params.search && params.search.trim()) {
        query.set('search', params.search.trim());
      }
      return apiRequest<PaginatedOrdersResponse>(`/api/orders?${query.toString()}`, {
        signal: params.signal
      });
    },
    []
  );

  const refreshAuth = useCallback(async (signal?: AbortSignal): Promise<AuthUser | null> => {
    try {
      const data = await apiRequest<{ user: AuthUser }>('/api/auth/me', { signal });
      setAuthUser(data.user);
      return data.user;
    } catch (err) {
      if (err instanceof ApiError && err.isAborted) return null;
      setAuthUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshMenuCatalog = useCallback(async (signal?: AbortSignal) => {
    try {
      const menuRes = await apiRequest<{ categories: CategoryInfo[]; items: MenuItem[] }>('/api/menu', {
        signal
      });
      if (Array.isArray(menuRes.categories)) {
        setCategories(menuRes.categories);
      }
      if (Array.isArray(menuRes.items)) {
        setMenuItems(menuRes.items);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const loadFoodReviews = useCallback(async () => {
    try {
      const res = await apiRequest<{ reviews: FoodReviewRecord[] }>('/api/ratings');
      setFoodReviews(res.reviews || []);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  }, [showToast]);

  const loadStaffCalls = useCallback(async (userOverride?: AuthUser | null) => {
    const activeUser = userOverride !== undefined ? userOverride : authUserRef.current;
    if (!activeUser || !['admin', 'manager', 'staff'].includes(activeUser.role)) {
      setStaffCalls([]);
      return;
    }
    try {
      const res = await apiRequest<{ staffCalls: StaffCallRecord[] }>('/api/staff-calls');
      setStaffCalls(res.staffCalls || []);
    } catch {
      // silent for background call sync
    }
  }, []);

  const loadTableStaffCall = useCallback(async (tableIdOverride?: string) => {
    const targetTable = (tableIdOverride ?? currentTableRef.current).trim();
    if (!targetTable) {
      setActiveTableCall(null);
      return;
    }
    try {
      const res = await apiRequest<{ activeCall: StaffCallRecord | null }>(
        `/api/staff-calls/table/${encodeURIComponent(targetTable)}`
      );
      setActiveTableCall(res.activeCall || null);
    } catch {
      // silent
    }
  }, []);

  const loadStaffStationTickets = useCallback(async (userOverride?: AuthUser | null) => {
    const activeUser = userOverride !== undefined ? userOverride : authUserRef.current;
    if (!activeUser || !['admin', 'manager', 'staff'].includes(activeUser.role)) {
      setStaffStationData({ liveTickets: [], servedHistory: [], archivedTickets: [] });
      return;
    }
    setStaffStationLoading(true);
    try {
      const res = await apiRequest<StaffStationResponse>('/api/orders/staff-station');
      setStaffStationData({
        liveTickets: res.liveTickets || [],
        servedHistory: res.servedHistory || [],
        archivedTickets: res.archivedTickets || [],
        serverNow: res.serverNow
      });
    } catch {
      // silent
    } finally {
      setStaffStationLoading(false);
    }
  }, []);

  const loadAnalytics = useCallback(
    async (params?: { range?: string; from?: string; to?: string }) => {
      const activeUser = authUserRef.current;
      if (!activeUser || activeUser.role !== 'admin') return;
      setAnalyticsLoading(true);
      try {
        const qs = new URLSearchParams();
        if (params?.range) qs.set('range', params.range);
        if (params?.from) qs.set('from', params.from);
        if (params?.to) qs.set('to', params.to);
        const query = qs.toString();
        const res = await apiRequest<AnalyticsResponse>(
          `/api/orders/analytics${query ? `?${query}` : ''}`
        );
        setAnalyticsData(res);
      } catch (err) {
        if (err instanceof ApiError) showToast(err.message);
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    const isOps = Boolean(authUser && ['admin', 'manager', 'staff'].includes(authUser.role));
    if (isOps) return;

    const tracked = [...myOrders, ...orders];
    if (tracked.length === 0) return;

    const pruneExpiredCustomerOrders = () => {
      const serverNowMs = Date.now() + serverClockOffsetRef.current;
      setMyOrders((prev) => {
        const next = prev.filter((o) => isOrderWithinCustomerWindow(o, serverNowMs));
        return next.length === prev.length ? prev : next;
      });
      setOrders((prev) => {
        const next = prev.filter((o) => isOrderWithinCustomerWindow(o, serverNowMs));
        return next.length === prev.length ? prev : next;
      });
      setActiveOrderId((prevId) => {
        if (!prevId) return null;
        const match = tracked.find((o) => o.id === prevId);
        return match && !isOrderWithinCustomerWindow(match, serverNowMs) ? null : prevId;
      });
    };

    const serverNowMs = Date.now() + serverClockOffsetRef.current;
    const earliestExpiry = tracked.reduce((minExp, o) => {
      const exp = o.createdAt + CUSTOMER_ORDER_VISIBILITY_MS;
      return exp < minExp ? exp : minExp;
    }, Infinity);

    if (!Number.isFinite(earliestExpiry)) return;
    const delayMs = Math.max(0, Math.min(earliestExpiry - serverNowMs, 2147483647));
    const timer = window.setTimeout(pruneExpiredCustomerOrders, delayMs);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        pruneExpiredCustomerOrders();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [authUser, myOrders, orders]);

  const loadPosStatus = useCallback(async () => {
    try {
      const res = await apiRequest<PosStatusInfo>('/api/pos/status');
      setPosStatus(res);
    } catch {
      // silent background POS sync
    }
  }, []);

  const loadPosDashboard = useCallback(async (userOverride?: AuthUser | null) => {
    const activeUser = userOverride !== undefined ? userOverride : authUserRef.current;
    if (!activeUser || !['admin', 'manager'].includes(activeUser.role)) {
      setPosDashboard(null);
      return;
    }
    try {
      const res = await apiRequest<PosDashboardSummary>('/api/pos/dashboard');
      setPosDashboard(res);
      setPosStatus((prev) => ({
        ...prev,
        posOpen: res.posOpen,
        status: res.posOpen ? 'OPEN' : 'CLOSED',
        currentIstDate: res.currentIstDate,
        isCrossedMidnight: res.isCrossedMidnight,
        activeSession: res.posOpen ? res.session : null,
        lastClosedSession: !res.posOpen ? res.session : prev.lastClosedSession
      }));
    } catch {
      // silent background dashboard sync
    }
  }, []);

  const loadSettlementPreview = useCallback(async (): Promise<PosSettlementPreview | null> => {
    const activeUser = authUserRef.current;
    if (!activeUser || !['admin', 'manager'].includes(activeUser.role)) return null;
    setSettlementPreviewLoading(true);
    try {
      const res = await apiRequest<PosSettlementPreview>('/api/pos/settlement-preview');
      setSettlementPreview(res);
      return res;
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to load settlement preview.');
      if (msg) showToast(msg);
      return null;
    } finally {
      setSettlementPreviewLoading(false);
    }
  }, [showToast]);

  const loadSettlements = useCallback(
    async (filters?: {
      from?: string;
      to?: string;
      businessDate?: string;
      closedBy?: string;
      status?: string;
    }) => {
      const activeUser = authUserRef.current;
      if (!activeUser || !['admin', 'manager'].includes(activeUser.role)) return;
      setSettlementsLoading(true);
      try {
        const qs = new URLSearchParams();
        if (filters?.from) qs.set('from', filters.from);
        if (filters?.to) qs.set('to', filters.to);
        if (filters?.businessDate) qs.set('businessDate', filters.businessDate);
        if (filters?.closedBy) qs.set('closedBy', filters.closedBy);
        if (filters?.status) qs.set('status', filters.status);
        const query = qs.toString();
        const res = await apiRequest<{ settlements: DailySettlementRecord[] }>(
          `/api/pos/settlements${query ? `?${query}` : ''}`
        );
        setSettlements(res.settlements || []);
      } catch (err) {
        if (err instanceof ApiError) showToast(err.message);
      } finally {
        setSettlementsLoading(false);
      }
    },
    [showToast]
  );

  // Initial hydrate from MongoDB API (runs once per provider mount; never re-fires on table/auth changes)
  useEffect(() => {
    if (hasBootstrappedRef.current) return;
    hasBootstrappedRef.current = true;
    const controller = new AbortController();
    let active = true;

    (async () => {
      setMenuLoading(true);
      const [menuRes, tablesRes, settingsRes, myRatingsRes, posStatusRes, meUser] = await Promise.all([
        apiRequest<{ categories: CategoryInfo[]; items: MenuItem[] }>('/api/menu', {
          signal: controller.signal
        }).catch(() => null),
        apiRequest<{ tables: TableInfo[] }>('/api/tables', {
          signal: controller.signal
        }).catch(() => null),
        apiRequest<{ websiteConfig: WebsiteConfig }>('/api/settings', {
          signal: controller.signal
        }).catch(() => null),
        apiRequest<{ ratings: Record<string, CustomerDishRating> }>(
          `/api/ratings/mine?sessionId=${encodeURIComponent(guestSessionId)}`,
          { signal: controller.signal }
        ).catch(() => null),
        apiRequest<PosStatusInfo>('/api/pos/status', {
          signal: controller.signal
        }).catch(() => null),
        refreshAuth(controller.signal)
      ]);

      if (!active) return;
      setMenuLoading(false);
      if (posStatusRes) {
        setPosStatus(posStatusRes);
      }

      if (!menuRes) {
        showToast('Unable to connect to ADUKKALA backend API. Please verify the backend server is running.');
      } else {
        if (Array.isArray(menuRes.categories)) {
          setCategories(menuRes.categories);
        }
        if (Array.isArray(menuRes.items)) {
          setMenuItems(menuRes.items);
        }
      }
      if (tablesRes && Array.isArray(tablesRes.tables)) {
        setTables(tablesRes.tables);
      }
      if (settingsRes?.websiteConfig) {
        setWebsiteConfig((prev) => ({ ...prev, ...settingsRes.websiteConfig }));
      }
      if (myRatingsRes?.ratings) {
        setMyRatings(myRatingsRes.ratings);
      }
      await refreshOrders(meUser);
      if (meUser && ['admin', 'manager', 'staff'].includes(meUser.role)) {
        void loadStaffCalls(meUser);
        void loadStaffStationTickets(meUser);
        if (meUser.role === 'admin' || meUser.role === 'manager') {
          void loadPosDashboard(meUser);
        }
      } else if (currentTableRef.current) {
        void loadTableStaffCall(currentTableRef.current);
      }
      connectSocket();
    })();

    return () => {
      active = false;
      controller.abort();
      ordersAbortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Subscribe tracked/active orders to verified Socket.IO order rooms
  useEffect(() => {
    const combined = [...orders, ...myOrders];
    for (const ord of combined) {
      if (ord.id && ord.status !== 'CANCELLED') {
        subscribeToOrderRoom(ord.id, ord.publicToken || guestOrderTokensRef.current[ord.id]);
      }
    }
  }, [orders, myOrders]);

  // Real-time Socket.IO event listeners + reconnect state recovery + tab fallback sync
  useEffect(() => {
    const socket = getOrCreateSocket();

    const markEventSeen = (eventId?: string): boolean => {
      if (!eventId) return false;
      const seen = processedEventIdsRef.current;
      if (seen.has(eventId)) return true;
      seen.add(eventId);
      if (seen.size > 250) {
        const first = seen.values().next().value;
        if (first) seen.delete(first);
      }
      return false;
    };

    const upsertOrderRecord = (list: Order[], incoming: Order): Order[] => {
      const existing = list.find((o) => o.id === incoming.id);
      if (existing) {
        const existingHistLen = existing.history?.length ?? 0;
        const incomingHistLen = incoming.history?.length ?? 0;
        if (incomingHistLen < existingHistLen && incoming.status === existing.status) {
          return list;
        }
        return list.map((o) => (o.id === incoming.id ? incoming : o));
      }
      return [incoming, ...list].sort((a, b) => b.createdAt - a.createdAt);
    };

    const onConnect = () => {
      setSocketStatus('connected');
      resubscribeTrackedOrders();
      if (wasSocketDisconnectedRef.current) {
        wasSocketDisconnectedRef.current = false;
        void loadPosStatus();
        void refreshOrders(authUserRef.current, currentTableRef.current);
        void refreshMenuCatalog();
        if (
          authUserRef.current &&
          (authUserRef.current.role === 'admin' || authUserRef.current.role === 'manager')
        ) {
          void loadFoodReviews();
          void loadPosDashboard(authUserRef.current);
        }
        if (
          authUserRef.current &&
          ['admin', 'manager', 'staff'].includes(authUserRef.current.role)
        ) {
          void loadStaffCalls(authUserRef.current);
          void loadStaffStationTickets(authUserRef.current);
        } else if (currentTableRef.current) {
          void loadTableStaffCall(currentTableRef.current);
        }
      }
    };

    const onDisconnect = () => {
      wasSocketDisconnectedRef.current = true;
      setSocketStatus('disconnected');
    };

    const onReconnectAttempt = () => {
      wasSocketDisconnectedRef.current = true;
      setSocketStatus('reconnecting');
    };

    const onConnectError = () => {
      wasSocketDisconnectedRef.current = true;
      setSocketStatus('disconnected');
    };

    const handleOrderUpsertEvent = (
      eventName: 'order:created' | 'order:updated' | 'order:status_changed' | 'order:payment_updated',
      payload: OrderRealtimePayload
    ) => {
      if (!payload?.order || markEventSeen(payload.eventId)) return;
      const incoming = payload.order;
      if (typeof incoming.serverNow === 'number') {
        serverClockOffsetRef.current = incoming.serverNow - Date.now();
      }

      const activeUser = authUserRef.current;
      const isOps = Boolean(activeUser && ['admin', 'manager', 'staff'].includes(activeUser.role));

      if (isOps) {
        setAnalyticsVersion((v) => v + 1);
        setOrdersRealtimeVersion((v) => v + 1);
        setOrders((prev) => {
          const alreadyKnown = prev.some((o) => o.id === incoming.id);
          if (eventName === 'order:created' && !alreadyKnown) {
            showToast(`New order #${incoming.id} · Table ${incoming.tableNumber}`);
          }
          return upsertOrderRecord(prev, incoming);
        });
        void loadStaffStationTickets(activeUser);
        if (activeUser?.role === 'admin' || activeUser?.role === 'manager') {
          void loadPosDashboard(activeUser);
        }
        return;
      }

      const serverNowMs = Date.now() + serverClockOffsetRef.current;
      if (incoming.status !== 'CANCELLED' && isOrderWithinCustomerWindow(incoming, serverNowMs)) {
        setOrders((prev) => {
          const relevant =
            prev.some((o) => o.id === incoming.id) ||
            activeOrderIdRef.current === incoming.id ||
            Boolean(guestOrderTokensRef.current[incoming.id]);
          return relevant ? upsertOrderRecord(prev, incoming) : prev;
        });
        if (activeUser) {
          setMyOrders((prev) => upsertOrderRecord(prev, incoming));
        }
      }
    };

    const onOrderCreated = (payload: OrderRealtimePayload) =>
      handleOrderUpsertEvent('order:created', payload);
    const onOrderUpdated = (payload: OrderRealtimePayload) =>
      handleOrderUpsertEvent('order:updated', payload);
    const onOrderStatusChanged = (payload: OrderRealtimePayload) =>
      handleOrderUpsertEvent('order:status_changed', payload);
    const onOrderPaymentUpdated = (payload: OrderRealtimePayload) =>
      handleOrderUpsertEvent('order:payment_updated', payload);

    const onOrderCancelled = (payload: OrderRealtimePayload) => {
      if (!payload?.order || markEventSeen(payload.eventId)) return;
      const cancelled = payload.order;
      const activeUser = authUserRef.current;
      const isOps = Boolean(activeUser && ['admin', 'manager', 'staff'].includes(activeUser.role));

      if (isOps) {
        setAnalyticsVersion((v) => v + 1);
        setOrdersRealtimeVersion((v) => v + 1);
        setOrders((prev) => upsertOrderRecord(prev, cancelled));
        showToast(`Order #${cancelled.id} cancelled by customer.`);
        void loadStaffStationTickets(activeUser);
        if (activeUser?.role === 'admin' || activeUser?.role === 'manager') {
          void loadPosDashboard(activeUser);
        }
      } else {
        setOrders((prev) => prev.filter((o) => o.id !== cancelled.id));
        setMyOrders((prev) => prev.filter((o) => o.id !== cancelled.id));
        setActiveOrderId((prev) => (prev === cancelled.id ? null : prev));
      }
    };

    const onRatingUpdated = (payload: RatingUpdatedPayload) => {
      if (!payload?.foodItemId || markEventSeen(payload.eventId)) return;
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === payload.foodItemId
            ? {
                ...m,
                averageRating: payload.averageRating,
                ratingCount: payload.ratingCount
              }
            : m
        )
      );
    };

    const onReviewSubmitted = (payload: ReviewSubmittedPayload) => {
      if (!payload?.review || markEventSeen(payload.eventId)) return;
      setFoodReviews((prev) => {
        const filtered = prev.filter((r) => r.id !== payload.review.id);
        return [payload.review, ...filtered];
      });
      if (payload.summary?.foodItemId) {
        setMenuItems((prev) =>
          prev.map((m) =>
            m.id === payload.summary.foodItemId
              ? {
                  ...m,
                  averageRating: payload.summary.averageRating,
                  ratingCount: payload.summary.ratingCount
                }
              : m
          )
        );
      }
    };

    const onReviewDeleted = (payload: ReviewDeletedPayload) => {
      if (!payload?.deletedId || markEventSeen(payload.eventId)) return;
      setFoodReviews((prev) => prev.filter((r) => r.id !== payload.deletedId));
      if (payload.summary?.foodItemId) {
        setMenuItems((prev) =>
          prev.map((m) =>
            m.id === payload.summary.foodItemId
              ? {
                  ...m,
                  averageRating: payload.summary.averageRating,
                  ratingCount: payload.summary.ratingCount
                }
              : m
          )
        );
      }
    };

    const onMenuUpdated = (payload: MenuUpdatedPayload) => {
      if (markEventSeen(payload?.eventId)) return;
      if (payload?.action === 'item_updated' && payload.item) {
        setMenuItems((prev) => prev.map((m) => (m.id === payload.item!.id ? payload.item! : m)));
        return;
      }
      if (payload?.action === 'item_created' && payload.item) {
        setMenuItems((prev) =>
          prev.some((m) => m.id === payload.item!.id) ? prev : [...prev, payload.item!]
        );
        return;
      }
      if (payload?.action === 'item_restored' && payload.item) {
        setMenuItems((prev) =>
          prev.some((m) => m.id === payload.item!.id) ? prev : [payload.item!, ...prev]
        );
        return;
      }
      if (payload?.action === 'item_deleted' && payload.itemId) {
        setMenuItems((prev) => prev.filter((m) => m.id !== payload.itemId));
        return;
      }
      void refreshMenuCatalog();
    };

    const onStaffCallCreated = (payload: StaffCallPayload) => {
      if (!payload?.staffCall || markEventSeen(payload.eventId)) return;
      const call = payload.staffCall;
      const activeUser = authUserRef.current;
      const isOps = Boolean(activeUser && ['admin', 'manager', 'staff'].includes(activeUser.role));
      if (isOps) {
        setStaffCalls((prev) => [call, ...prev.filter((c) => c.id !== call.id)]);
        showToast(`Table ${call.tableNumber} called for staff assistance.`);
      }
      if (call.tableNumber === currentTableRef.current) {
        setActiveTableCall(call.status === 'resolved' ? null : call);
      }
    };

    const onStaffCallUpdated = (payload: StaffCallPayload) => {
      if (!payload?.staffCall || markEventSeen(payload.eventId)) return;
      const call = payload.staffCall;
      setStaffCalls((prev) => {
        const exists = prev.some((c) => c.id === call.id);
        return exists ? prev.map((c) => (c.id === call.id ? call : c)) : [call, ...prev];
      });
      if (call.tableNumber === currentTableRef.current) {
        setActiveTableCall(call.status === 'resolved' ? null : call);
      }
    };

    const onStaffTicketsSynced = (payload: StaffStationSyncPayload) => {
      if (markEventSeen(payload?.eventId)) return;
      if (authUserRef.current && ['admin', 'manager', 'staff'].includes(authUserRef.current.role)) {
        void loadStaffStationTickets(authUserRef.current);
      }
    };

    const onTableUpdated = (payload: TableUpdatedPayload) => {
      if (!payload?.table || markEventSeen(payload.eventId)) return;
      setTables((prev) =>
        prev.map((t) => (t.id === payload.table.id ? { ...t, ...payload.table } : t))
      );
    };

    const onSettingsUpdated = (payload: SettingsUpdatedPayload) => {
      if (!payload?.websiteConfig || markEventSeen(payload.eventId)) return;
      setWebsiteConfig((prev) => ({ ...prev, ...payload.websiteConfig }));
    };

    const onPosClosed = (payload: PosRealtimePayload) => {
      if (markEventSeen(payload?.eventId)) return;
      setPosStatus((prev) => ({
        ...prev,
        posOpen: false,
        status: 'CLOSED',
        currentIstDate: payload.currentIstDate || prev.currentIstDate,
        isCrossedMidnight: false,
        activeSession: null,
        lastClosedSession: payload.session || prev.lastClosedSession,
        message: payload.message || 'Restaurant ordering is currently closed. Please check back later.'
      }));
      if (authUserRef.current && ['admin', 'manager'].includes(authUserRef.current.role)) {
        void loadPosDashboard(authUserRef.current);
      } else {
        showToast('Restaurant ordering is now closed.');
      }
    };

    const onPosReopened = (payload: PosRealtimePayload) => {
      if (markEventSeen(payload?.eventId)) return;
      setPosStatus((prev) => ({
        ...prev,
        posOpen: true,
        status: 'OPEN',
        currentIstDate: payload.currentIstDate || prev.currentIstDate,
        isCrossedMidnight: false,
        activeSession: payload.session || prev.activeSession,
        lastClosedSession: null,
        message: payload.message || 'POS is open and accepting orders.'
      }));
      if (authUserRef.current && ['admin', 'manager'].includes(authUserRef.current.role)) {
        void loadPosDashboard(authUserRef.current);
      }
      showToast('POS reopened. Restaurant ordering is now open.');
    };

    const onSettlementCreated = (payload: SettlementCreatedPayload) => {
      if (!payload?.settlement || markEventSeen(payload.eventId)) return;
      if (authUserRef.current && ['admin', 'manager'].includes(authUserRef.current.role)) {
        setSettlements((prev) => [
          payload.settlement,
          ...prev.filter((s) => s.id !== payload.settlement.id)
        ]);
        void loadPosDashboard(authUserRef.current);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.on('connect_error', onConnectError);
    socket.on('order:created', onOrderCreated);
    socket.on('order:updated', onOrderUpdated);
    socket.on('order:status_changed', onOrderStatusChanged);
    socket.on('order:payment_updated', onOrderPaymentUpdated);
    socket.on('order:cancelled', onOrderCancelled);
    socket.on('rating:updated', onRatingUpdated);
    socket.on('review:submitted', onReviewSubmitted);
    socket.on('review:deleted', onReviewDeleted);
    socket.on('menu:updated', onMenuUpdated);
    socket.on('table:updated', onTableUpdated);
    socket.on('settings:updated', onSettingsUpdated);
    socket.on('staff_call:created', onStaffCallCreated);
    socket.on('staff_call:updated', onStaffCallUpdated);
    socket.on('staff:tickets_synced', onStaffTicketsSynced);
    socket.on('pos:closed', onPosClosed);
    socket.on('pos:reopened', onPosReopened);
    socket.on('business-session:closed', onPosClosed);
    socket.on('business-session:opened', onPosReopened);
    socket.on('settlement:created', onSettlementCreated);

    const channel =
      typeof window !== 'undefined' && 'BroadcastChannel' in window
        ? new BroadcastChannel('adukkala_orders_channel')
        : null;

    const shouldResyncOrders = () =>
      Boolean(authUser || activeWorkspace === 'tracking' || activeWorkspace === 'landing');

    const handleBroadcast = (ev: MessageEvent) => {
      if (ev.data?.type === 'ORDERS_UPDATED') {
        void refreshOrders();
      } else if (ev.data?.type === 'AUTH_LOGOUT') {
        clearPrivateSessionState(false);
      }
    };
    channel?.addEventListener('message', handleBroadcast);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden && shouldResyncOrders()) {
        if (!isSocketConnected()) {
          connectSocket();
        }
        void refreshOrders();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    // Fallback safety sync only when Socket.IO is temporarily disconnected
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (!isSocketConnected() && shouldResyncOrders()) {
        void refreshOrders();
      }
    }, 15000);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.off('connect_error', onConnectError);
      socket.off('order:created', onOrderCreated);
      socket.off('order:updated', onOrderUpdated);
      socket.off('order:status_changed', onOrderStatusChanged);
      socket.off('order:payment_updated', onOrderPaymentUpdated);
      socket.off('order:cancelled', onOrderCancelled);
      socket.off('rating:updated', onRatingUpdated);
      socket.off('review:submitted', onReviewSubmitted);
      socket.off('review:deleted', onReviewDeleted);
      socket.off('menu:updated', onMenuUpdated);
      socket.off('table:updated', onTableUpdated);
      socket.off('settings:updated', onSettingsUpdated);
      socket.off('staff_call:created', onStaffCallCreated);
      socket.off('staff_call:updated', onStaffCallUpdated);
      socket.off('staff:tickets_synced', onStaffTicketsSynced);
      socket.off('pos:closed', onPosClosed);
      socket.off('pos:reopened', onPosReopened);
      socket.off('business-session:closed', onPosClosed);
      socket.off('business-session:opened', onPosReopened);
      socket.off('settlement:created', onSettlementCreated);
      clearInterval(timer);
      channel?.removeEventListener('message', handleBroadcast);
      channel?.close();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
    };
  }, [
    authUser,
    activeWorkspace,
    loadFoodReviews,
    loadPosDashboard,
    loadPosStatus,
    loadStaffCalls,
    loadStaffStationTickets,
    loadTableStaffCall,
    refreshMenuCatalog,
    refreshOrders,
    clearPrivateSessionState,
    showToast
  ]);

  const notifyOrderSync = useCallback(() => {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('adukkala_orders_channel');
      bc.postMessage({ type: 'ORDERS_UPDATED' });
      bc.close();
    }
  }, []);

  const setCurrentTable = useCallback(
    (tableId: string) => {
      const normalized = tableId.trim() ? normalizeTableParam(tableId) || tableId.trim() : '';
      setCurrentTableState(normalized);
      if (requestedWorkspace === 'landing' || requestedWorkspace === 'tracking') {
        syncBrowserUrl(requestedWorkspace, ownerTab, normalized);
      }
      if (!authUser) {
        void refreshOrders(null, normalized);
      }
      if (normalized) {
        void loadTableStaffCall(normalized);
      } else {
        setActiveTableCall(null);
      }
    },
    [authUser, loadTableStaffCall, ownerTab, refreshOrders, requestedWorkspace, syncBrowserUrl]
  );

  const completeAuthenticatedSession = async (user: AuthUser, greetingVerb = 'Signed in') => {
    authEpochRef.current += 1;
    setAuthUser(user);
    setAuthLoading(false);
    setActiveOrderId(null);
    refreshSocketAuthSession({ preserveSubscriptions: false });
    await refreshOrders(user);
    if (['admin', 'manager', 'staff'].includes(user.role)) {
      void loadStaffCalls(user);
      void loadStaffStationTickets(user);
      if (user.role === 'admin' || user.role === 'manager') {
        void loadPosDashboard(user);
      }
    }

    // Navigate to intended path if authorized, otherwise user's permitted dashboard/profile
    let nextWs: WorkspaceType;
    let nextTab: OwnerTabType = 'overview';

    if (intendedPath) {
      const tempUrl = new URL(intendedPath, window.location.origin);
      window.history.replaceState({}, '', tempUrl.pathname + tempUrl.search);
      const parsed = parseLocationRoute();
      const allowed = parsed.pathRoleOverride ?? routeRolesFor(parsed.workspace, parsed.ownerTab);
      const isOpsLogin = ['admin', 'manager', 'staff'].includes(user.role);
      const blockedOpsCustomerOrderRoute = isOpsLogin && parsed.workspace === 'tracking';
      if (!blockedOpsCustomerOrderRoute && (!allowed || allowed.includes(user.role))) {
        nextWs = parsed.workspace;
        nextTab = parsed.ownerTab;
      } else {
        const permitted = getPermittedRouteForRole(user.role);
        nextWs = permitted.workspace;
        nextTab = permitted.ownerTab || 'overview';
      }
      setIntendedPath(null);
    } else {
      const permitted = getPermittedRouteForRole(user.role);
      nextWs = permitted.workspace;
      nextTab = permitted.ownerTab || 'overview';
    }

    setPathRoleOverride(null);
    setOwnerTabState(nextTab);
    setRequestedWorkspace(nextWs);
    syncBrowserUrl(nextWs, nextTab);
    showToast(`${greetingVerb} as ${user.name} (${user.role.toUpperCase()})`);
  };

  // Auth Actions
  const loginStaff = async (identifier: string, password: string) => {
    try {
      const trimmed = identifier.trim();
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: trimmed, email: trimmed, password })
      });
      if (data.token) {
        setAuthToken(data.token);
      }
      await completeAuthenticatedSession(data.user, 'Signed in');
      return { ok: true, user: data.user };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed.';
      return { ok: false, error: message };
    }
  };

  const getGoogleClientId = useCallback(async (): Promise<string> => {
    const fromEnv = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (fromEnv) return fromEnv;
    try {
      const cfg = await apiRequest<{ googleClientId?: string }>('/api/auth/config');
      return String(cfg.googleClientId || '').trim();
    } catch {
      return '';
    }
  }, []);

  const loginWithGoogle = async (credential: string) => {
    try {
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/google', {
        method: 'POST',
        body: JSON.stringify({ credential })
      });
      if (data.token) {
        setAuthToken(data.token);
      }
      await completeAuthenticatedSession(data.user, 'Signed in');
      return { ok: true, user: data.user };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google Sign-In failed.';
      return { ok: false, error: message };
    }
  };

  const updateMyPhone = async (phone: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/auth/me/phone', {
        method: 'PATCH',
        body: JSON.stringify({ phone: phone.trim() })
      });
      setAuthUser(res.user);
      showToast(res.user.phone ? 'Mobile number saved.' : 'Mobile number removed.');
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to update mobile number.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const registerCustomer = async (payload: {
    name: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
  }) => {
    try {
      const cleanPayload = {
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
        ...(payload.username?.trim() ? { username: payload.username.trim() } : {})
      };
      const data = await apiRequest<{ user: AuthUser; token?: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(cleanPayload)
      });
      if (data.token) {
        setAuthToken(data.token);
      }
      await completeAuthenticatedSession(data.user, 'Account created');
      return { ok: true, user: data.user };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed.';
      return { ok: false, error: message };
    }
  };

  const logoutStaff = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error; always clear local private state immediately
    }
    clearPrivateSessionState(false);
    setIntendedPath(null);
    setRequestedWorkspace('login');
    syncBrowserUrl('login', 'overview');
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new BroadcastChannel('adukkala_orders_channel');
      bc.postMessage({ type: 'AUTH_LOGOUT' });
      bc.close();
    }
    // Preserve legitimate unauthenticated guest orders if any, otherwise stays empty []
    if (Object.keys(guestOrderTokensRef.current).length > 0) {
      await refreshOrders(null);
    }
    showToast('Logged out successfully.');
  };

  const loadStaffUsers = useCallback(async () => {
    try {
      const res = await apiRequest<{ users: AuthUser[] }>('/api/users');
      setStaffUsers(res.users || []);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setIntendedPath('/admin/dashboard');
          handleSessionExpired();
          return;
        }
        showToast(err.message);
      }
    }
  }, [handleSessionExpired, showToast]);

  const createStaffUser = async (payload: {
    name: string;
    username?: string;
    email: string;
    phone?: string;
    password: string;
    role: UserRole;
  }) => {
    try {
      const cleanPayload = {
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        role: payload.role,
        ...(payload.phone?.trim() ? { phone: payload.phone.trim() } : {}),
        ...(payload.username?.trim() ? { username: payload.username.trim() } : {})
      };
      const res = await apiRequest<{ user: AuthUser }>('/api/users', {
        method: 'POST',
        body: JSON.stringify(cleanPayload)
      });
      setStaffUsers((prev) => [...prev, res.user]);
      showToast(`Created ${res.user.role} account for ${res.user.name}`);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create user';
      showToast(msg);
      return { ok: false, error: msg };
    }
  };

  const toggleStaffUserStatus = async (userId: string) => {
    try {
      const res = await apiRequest<{ user: AuthUser }>(`/api/users/${userId}/toggle`, {
        method: 'PATCH'
      });
      setStaffUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      showToast(`Updated account status for ${res.user.name}`);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const updateStaffUserRole = async (userId: string, role: 'customer' | 'manager' | 'staff') => {
    try {
      const res = await apiRequest<{ user: AuthUser }>(`/api/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role })
      });
      setStaffUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      showToast(`Updated ${res.user.name} role to ${res.user.role.toUpperCase()}`);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const updateStaffUserPhone = async (userId: string, phone: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ user: AuthUser }>(`/api/users/${userId}/phone`, {
        method: 'PATCH',
        body: JSON.stringify({ phone: phone.trim() })
      });
      setStaffUsers((prev) => prev.map((u) => (u.id === userId ? res.user : u)));
      showToast(`Updated mobile number for ${res.user.name}`);
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to update mobile number.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const scrollToHomepageMenu = () => {
    if (typeof window === 'undefined') return;
    setTimeout(() => {
      const isMobile = window.innerWidth < 768;
      const target = document.getElementById(isMobile ? 'home-menu-mobile' : 'home-menu-desktop');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const openMenuWithCategory = (cat: string) => {
    setRequestedCollection(null);
    setRequestedSearchQuery(null);
    setRequestedDietary(null);
    setRequestedMenuCategory(cat);
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    scrollToHomepageMenu();
  };

  const openMenuWithCollection = (colId: string) => {
    setRequestedMenuCategory(null);
    setRequestedSearchQuery(null);
    setRequestedDietary(null);
    setRequestedCollection(colId);
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    scrollToHomepageMenu();
  };

  const openMenuWithSearch = (query: string) => {
    setRequestedMenuCategory(null);
    setRequestedCollection(null);
    setRequestedDietary(null);
    setRequestedSearchQuery(query);
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    scrollToHomepageMenu();
  };

  const openMenuWithDietary = (diet: 'all' | 'veg' | 'non-veg' | 'bestseller' | 'special') => {
    setRequestedMenuCategory(null);
    setRequestedCollection(null);
    setRequestedSearchQuery(null);
    setRequestedDietary(diet);
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    scrollToHomepageMenu();
  };

  const updateGuestProfile = (updates: Partial<GuestProfile>) => {
    setGuestProfile((prev) => ({ ...prev, ...updates }));
  };

  const signOutGuest = () => {
    setGuestProfile(DEFAULT_GUEST_PROFILE);
    showToast('Guest dining pass cleared');
  };

  // Pending Order Selection Operations (customers & public guests only)
  const addToCart = (item: MenuItem, qty: number = 1, notes?: string) => {
    if (!posStatus.posOpen) {
      showToast('Restaurant ordering is currently closed. Please check back later.');
      return;
    }
    if (authUser && ['admin', 'manager', 'staff'].includes(authUser.role)) {
      showToast('Operational accounts cannot place customer food orders. Manage tickets in Staff Station.');
      return;
    }
    if (!item.isAvailable) {
      showToast(`Sorry, ${item.name} is currently Out of Stock.`);
      return;
    }
    const safeQty = Math.max(1, Math.floor(qty));
    setCart((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id);
      if (existing) {
        return prev.map((ci) =>
          ci.menuItem.id === item.id
            ? {
              ...ci,
              quantity: ci.quantity + safeQty,
              notes: notes !== undefined ? notes : ci.notes
            }
            : ci
        );
      }
      return [...prev, { menuItem: item, quantity: safeQty, notes }];
    });
    showToast(`Added ${item.name} to your order.`);
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((ci) => ci.menuItem.id !== itemId));
  };

  const updateCartQuantity = (itemId: string, quantity: number) => {
    const clamped = Math.max(1, Math.floor(quantity));
    setCart((prev) =>
      prev.map((ci) => (ci.menuItem.id === itemId ? { ...ci, quantity: clamped } : ci))
    );
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, ci) => sum + ci.menuItem.price * ci.quantity, 0);
  const cartTax = Number((cartTotal * 0.05).toFixed(2));
  const cartGrandTotal = Number((cartTotal + cartTax).toFixed(2));

  // Categories & Menu CRUD (MongoDB-backed)
  const addCategory = async (cat: {
    name: string;
    description: string;
    bannerImage?: string;
  }): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ category: CategoryInfo }>('/api/categories', {
        method: 'POST',
        body: JSON.stringify(cat)
      });
      setCategories((prev) => [...prev, res.category]);
      showToast(`Added category "${res.category.name}".`);
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to add category.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const deleteCategory = async (id: string): Promise<ActionResult> => {
    try {
      await apiRequest(`/api/categories/${id}`, { method: 'DELETE' });
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast('Category deleted.');
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to delete category.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const addMenuItem = async (item: Omit<MenuItem, 'id'>): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ item: MenuItem }>('/api/menu', {
        method: 'POST',
        body: JSON.stringify(item)
      });
      setMenuItems((prev) => [res.item, ...prev]);
      showToast(`Added "${res.item.name}" to the menu.`);
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to add dish.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const updateMenuItem = async (id: string, updates: Partial<MenuItem>): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ item: MenuItem }>(`/api/menu/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      setMenuItems((prev) => prev.map((m) => (m.id === id ? res.item : m)));
      showToast('Dish updated.');
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to update dish.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const restoreMenuItem = useCallback(
    async (id: string): Promise<ActionResult> => {
      try {
        const res = await apiRequest<{ item: MenuItem }>(`/api/menu/${id}/restore`, {
          method: 'POST'
        });
        setMenuItems((prev) =>
          prev.some((m) => m.id === res.item.id)
            ? prev.map((m) => (m.id === res.item.id ? res.item : m))
            : [res.item, ...prev]
        );
        showToast(`Restored "${res.item.name}" to menu.`);
        return { ok: true };
      } catch (err) {
        const msg = getActionErrorMessage(err, 'Undo window expired. Unable to restore dish.');
        if (msg) showToast(msg);
        return { ok: false, error: msg || undefined };
      }
    },
    [showToast]
  );

  const deleteMenuItem = async (id: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ undoExpiresInSeconds?: number }>(`/api/menu/${id}`, {
        method: 'DELETE'
      });
      setMenuItems((prev) => prev.filter((m) => m.id !== id));
      setCart((prev) => prev.filter((ci) => ci.menuItem.id !== id));
      showToast('Dish deleted', {
        durationMs: (res?.undoExpiresInSeconds ?? 30) * 1000,
        action: {
          label: 'Undo',
          onClick: () => {
            void restoreMenuItem(id);
          }
        }
      });
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to delete dish.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const toggleItemAvailability = async (id: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ item: MenuItem }>(`/api/menu/${id}/availability`, {
        method: 'PATCH'
      });
      setMenuItems((prev) => prev.map((m) => (m.id === id ? res.item : m)));
      showToast(
        `${res.item.name} is now ${res.item.isAvailable ? 'Available' : 'Sold Out'}.`
      );
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to update availability.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const toggleItemBestseller = async (id: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ item: MenuItem }>(`/api/menu/${id}/bestseller`, {
        method: 'PATCH'
      });
      setMenuItems((prev) => prev.map((m) => (m.id === id ? res.item : m)));
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to update bestseller status.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const updateMenuItemPrice = async (id: string, newPrice: number): Promise<ActionResult> => {
    if (isNaN(newPrice) || newPrice <= 0) {
      return { ok: false, error: 'Price must be greater than zero.' };
    }
    return updateMenuItem(id, { price: newPrice });
  };

  const seedMenuCatalog = async (): Promise<number> => {
    try {
      const res = await apiRequest<{ added: number; items: MenuItem[] }>('/api/menu/seed', {
        method: 'POST'
      });
      setMenuItems(res.items || []);
      showToast(
        res.added > 0
          ? `Synced ${res.added} authentic Kerala dishes.`
          : 'All dishes are already synced.'
      );
      return res.added;
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to sync catalog.');
      if (msg) showToast(msg);
      return 0;
    }
  };

  const toggleTableActive = async (id: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ table: TableInfo }>(`/api/tables/${id}/toggle`, {
        method: 'PATCH'
      });
      setTables((prev) => prev.map((t) => (t.id === id ? res.table : t)));
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to update table status.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const syncSavedOrder = useCallback(
    (savedOrder: Order, tableForOrder?: string) => {
      if (typeof savedOrder.serverNow === 'number') {
        serverClockOffsetRef.current = savedOrder.serverNow - Date.now();
      }
      // Only store cryptographic guest tracking tokens when placed as an anonymous guest (!authUser)
      if (!authUser && savedOrder.publicToken) {
        guestOrderTokensRef.current = {
          ...guestOrderTokensRef.current,
          [savedOrder.id]: savedOrder.publicToken
        };
        persistGuestOrderTokens(guestOrderTokensRef.current);
      }
      const resolvedGuestToken =
        savedOrder.publicToken || guestOrderTokensRef.current[savedOrder.id];
      const normalizedSaved = resolvedGuestToken
        ? { ...savedOrder, publicToken: resolvedGuestToken }
        : savedOrder;
      setOrders((prev) => {
        const filtered = prev.filter((o) => o.id !== normalizedSaved.id);
        return [normalizedSaved, ...filtered];
      });
      if (authUser) {
        setMyOrders((prev) => {
          const filtered = prev.filter((o) => o.id !== normalizedSaved.id);
          return [normalizedSaved, ...filtered];
        });
      }
      setActiveOrderId(normalizedSaved.id);
      const tId = tableForOrder || normalizedSaved.tableNumber;
      if (tId) {
        setTables((prev) =>
          prev.map((t) => (t.id === tId ? { ...t, currentOrderId: normalizedSaved.id } : t))
        );
      }
      subscribeToOrderRoom(normalizedSaved.id, resolvedGuestToken);
      notifyOrderSync();
    },
    [authUser, notifyOrderSync]
  );

  // Real Backend Order Placement (MongoDB persisted, server-calculated pricing, idempotency guard)
  const placeOrder = async ({
    paymentMethod = 'PAY_AT_COUNTER',
    tableNumber,
    customerName,
    customerPhone,
    specialInstructions,
    idempotencyKey
  }: {
    paymentMethod?: 'PAY_AT_COUNTER' | 'RAZORPAY';
    orderType?: 'dine-in' | 'pickup' | 'delivery';
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    specialInstructions?: string;
    idempotencyKey?: string;
  } = {}): Promise<PlaceOrderResult> => {
    if (!posStatus.posOpen) {
      const msg = 'Restaurant ordering is currently closed. Please check back later.';
      showToast(msg);
      return { ok: false, error: msg };
    }
    if (authUser && ['admin', 'manager', 'staff'].includes(authUser.role)) {
      const msg = 'Operational accounts cannot submit customer food orders.';
      showToast(msg);
      return { ok: false, error: msg };
    }
    if (pendingSubmitRef.current) {
      return { ok: false, error: 'Order submission is already in progress.' };
    }
    const validItems = cart.filter((ci) => ci.quantity > 0);
    if (validItems.length === 0) {
      return { ok: false, error: 'Please add at least one dish before placing an order.' };
    }

    const menuLookup = new Map(menuItems.map((m) => [m.id, m]));
    const unavailableItem = validItems.find((ci) => {
      const liveItem = menuLookup.get(ci.menuItem.id);
      return !liveItem || !liveItem.isAvailable;
    });
    if (unavailableItem) {
      const msg = `${unavailableItem.menuItem.name} is currently Out of Stock. Please remove it from your order.`;
      showToast(msg);
      return { ok: false, error: msg };
    }

    const targetTable = (tableNumber || currentTable).trim();
    if (!targetTable) {
      const msg = 'Please select your dining table before placing an order.';
      showToast(msg);
      return { ok: false, error: msg };
    }
    pendingSubmitRef.current = true;
    try {
      const resolvedPhone = (customerPhone ?? authUser?.phone ?? guestProfile.phone ?? '').trim();
      const resolvedName = (customerName ?? authUser?.name ?? guestProfile.name ?? '').trim();
      const data = await apiRequest<{ order: Order; deduplicated?: boolean }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          tableNumber: targetTable,
          paymentMethod,
          items: validItems.map((ci) => ({
            menuItemId: ci.menuItem.id,
            quantity: ci.quantity,
            notes: ci.notes
          })),
          ...(resolvedName ? { customerName: resolvedName } : {}),
          ...(resolvedPhone ? { customerPhone: resolvedPhone } : {}),
          specialInstructions: specialInstructions?.trim() || undefined,
          idempotencyKey
        })
      });

      const savedOrder = data.order;
      syncSavedOrder(savedOrder, targetTable);
      if (paymentMethod === 'PAY_AT_COUNTER') {
        clearCart();
      }
      return { ok: true, orderId: savedOrder.id, order: savedOrder, deduplicated: Boolean(data.deduplicated) };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : 'Unable to place order. Please try again.';
      const friendly =
        /does not exist|out of stock/i.test(rawMsg)
          ? 'One or more dishes in your cart are currently Out of Stock.'
          : rawMsg;
      return { ok: false, error: friendly };
    } finally {
      pendingSubmitRef.current = false;
    }
  };

  const initiateRazorpayPayment = async (orderId: string, token?: string): Promise<RazorpayInitResult> => {
    try {
      const resolvedToken = token || guestOrderTokensRef.current[orderId];
      const data = await apiRequest<{
        keyId: string;
        razorpayOrderId: string;
        amount: number;
        currency: string;
        order: Order;
      }>(`/api/orders/${encodeURIComponent(orderId)}/payment/razorpay`, {
        method: 'POST',
        body: JSON.stringify({ token: resolvedToken })
      });
      syncSavedOrder(data.order);
      return {
        ok: true,
        keyId: data.keyId,
        razorpayOrderId: data.razorpayOrderId,
        amount: data.amount,
        currency: data.currency,
        order: data.order
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start online payment.';
      return { ok: false, error: msg };
    }
  };

  const verifyRazorpayPayment = async (
    orderId: string,
    payload: {
      token?: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }
  ): Promise<PlaceOrderResult> => {
    try {
      const resolvedToken = payload.token || guestOrderTokensRef.current[orderId];
      const data = await apiRequest<{ ok: boolean; verified: boolean; deduplicated?: boolean; order: Order }>(
        `/api/orders/${encodeURIComponent(orderId)}/payment/verify`,
        {
          method: 'POST',
          body: JSON.stringify({ ...payload, token: resolvedToken })
        }
      );
      syncSavedOrder(data.order);
      clearCart();
      return { ok: true, orderId: data.order.id, order: data.order, deduplicated: Boolean(data.deduplicated) };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment wasn't completed. Please try again.";
      return { ok: false, error: msg };
    }
  };

  const recordRazorpayFailure = async (
    orderId: string,
    token?: string,
    reason?: string
  ): Promise<PlaceOrderResult> => {
    try {
      const resolvedToken = token || guestOrderTokensRef.current[orderId];
      const data = await apiRequest<{ ok: boolean; order: Order }>(
        `/api/orders/${encodeURIComponent(orderId)}/payment/failure`,
        {
          method: 'POST',
          body: JSON.stringify({ token: resolvedToken, reason })
        }
      );
      syncSavedOrder(data.order);
      return { ok: true, orderId: data.order.id, order: data.order };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Payment wasn't completed. Please try again.";
      return { ok: false, error: msg };
    }
  };

  const switchOrderToCounter = async (orderId: string, token?: string): Promise<PlaceOrderResult> => {
    try {
      const resolvedToken = token || guestOrderTokensRef.current[orderId];
      const data = await apiRequest<{ ok: boolean; order: Order }>(
        `/api/orders/${encodeURIComponent(orderId)}/payment/counter`,
        {
          method: 'POST',
          body: JSON.stringify({ token: resolvedToken })
        }
      );
      syncSavedOrder(data.order);
      clearCart();
      return { ok: true, orderId: data.order.id, order: data.order };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to switch payment method.';
      return { ok: false, error: msg };
    }
  };

  const updateExistingOrder = async (
    orderId: string,
    updatedItems: { menuItemId: string; name: string; price: number; quantity: number; isVeg: boolean }[],
    newInstructions?: string
  ) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    try {
      const res = await apiRequest<{ order: Order }>(`/api/orders/${orderId}/grace`, {
        method: 'PATCH',
        body: JSON.stringify({
          token: target.publicToken || guestOrderTokensRef.current[orderId],
          items: updatedItems,
          specialInstructions: newInstructions
        })
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      setMyOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notifyOrderSync();
      showToast(`Order #${orderId} updated.`);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const cancelOrder = async (
    orderId: string,
    reason?: string
  ): Promise<{ ok: boolean; order?: Order; message?: string; error?: string }> => {
    const target = orders.find((o) => o.id === orderId) || myOrders.find((o) => o.id === orderId);
    try {
      const res = await apiRequest<{ ok: boolean; message?: string; order: Order }>(
        `/api/orders/${encodeURIComponent(orderId)}/cancel`,
        {
          method: 'POST',
          body: JSON.stringify({
            token: target?.publicToken || guestOrderTokensRef.current[orderId],
            ...(reason?.trim() ? { reason: reason.trim() } : {})
          })
        }
      );

      const isOpsUser = Boolean(authUser && ['admin', 'manager', 'staff'].includes(authUser.role));
      if (isOpsUser) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      } else {
        setOrders((prev) => prev.filter((o) => o.id !== orderId));
      }
      setMyOrders((prev) => prev.filter((o) => o.id !== orderId));
      setActiveOrderId((prev) => (prev === orderId ? null : prev));
      notifyOrderSync();

      const msg = res.message || 'Order cancelled successfully.';
      showToast(msg);
      return { ok: true, order: res.order, message: msg };
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim() ? err.message : 'Unable to cancel order.';
      showToast(message);
      return { ok: false, error: message };
    }
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const res = await apiRequest<{ order: Order }>(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notifyOrderSync();
      showToast(`Order #${orderId} is now ${status.toUpperCase()}`);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const updatePaymentStatus = async (
    orderId: string,
    status: PaymentStatus,
    method?: PaymentMethod,
    txnRef?: string
  ) => {
    try {
      const res = await apiRequest<{ order: Order }>(`/api/orders/${orderId}/payment`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentStatus: status, paymentMethod: method, transactionRef: txnRef })
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notifyOrderSync();
      showToast(`Payment for #${orderId}: ${status.toUpperCase()}`);
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const getOrderRemainingSeconds = useCallback((order: Order): number => {
    if (
      order.editingLocked ||
      order.status === 'CANCELLED' ||
      order.status === 'rejected' ||
      !['pending', 'accepted'].includes(order.status)
    ) {
      return 0;
    }
    const deadlineMs =
      order.cancellationDeadline ?? (order.createdAt ? order.createdAt + 120 * 1000 : order.editExpiresAt);
    const serverNowEstimate = Date.now() + serverClockOffsetRef.current;
    const diff = Math.floor((deadlineMs - serverNowEstimate) / 1000);
    return diff > 0 ? diff : 0;
  }, []);

  const updateWebsiteConfig = async (updates: Partial<WebsiteConfig>): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ websiteConfig: WebsiteConfig }>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      setWebsiteConfig(res.websiteConfig);
      showToast('Restaurant settings saved.');
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Failed to save restaurant settings.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const publishWebsite = async (): Promise<ActionResult> => {
    const formatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return updateWebsiteConfig({
      isPublished: true,
      lastPublishedAt: `Today at ${formatted}`
    });
  };

  const deleteFoodReview = async (ratingId: string) => {
    try {
      const res = await apiRequest<{
        deletedId: string;
        summary: { foodItemId: string; averageRating: number; ratingCount: number };
      }>(`/api/ratings/${ratingId}`, {
        method: 'DELETE'
      });
      setFoodReviews((prev) => prev.filter((r) => r.id !== ratingId));
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === res.summary.foodItemId
            ? {
                ...m,
                averageRating: res.summary.averageRating,
                ratingCount: res.summary.ratingCount
              }
            : m
        )
      );
      showToast('Customer review removed and dish rating recalculated.');
    } catch (err) {
      if (err instanceof ApiError) showToast(err.message);
    }
  };

  const submitFoodRating = async (foodItemId: string, rating: number, review = '') => {
    try {
      const res = await apiRequest<{
        updatedExisting?: boolean;
        rating: { foodItemId: string; rating: number; review?: string };
        summary: { foodItemId: string; averageRating: number; ratingCount: number };
      }>('/api/ratings', {
        method: 'POST',
        body: JSON.stringify({
          foodItemId,
          rating,
          review,
          sessionId: guestSessionId,
          tableNumber: currentTable
        })
      });

      setMenuItems((prev) =>
        prev.map((m) =>
          m.id === foodItemId
            ? {
                ...m,
                averageRating: res.summary.averageRating,
                ratingCount: res.summary.ratingCount
              }
            : m
        )
      );

      setMyRatings((prev) => ({
        ...prev,
        [foodItemId]: {
          rating: res.rating.rating,
          review: res.rating.review || ''
        }
      }));

      return {
        ok: true,
        averageRating: res.summary.averageRating,
        ratingCount: res.summary.ratingCount,
        updatedExisting: Boolean(res.updatedExisting)
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof ApiError ? err.message : 'Unable to save rating right now.'
      };
    }
  };

  const requestStaffCall = async (payload?: {
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    orderNumber?: string;
    note?: string;
  }) => {
    const targetTable = (payload?.tableNumber || currentTable).trim();
    if (!targetTable) {
      const error = 'Please select your dining table before calling staff.';
      showToast(error);
      return { ok: false, error };
    }
    try {
      const res = await apiRequest<{
        ok: boolean;
        staffCall: StaffCallRecord;
        deduplicated?: boolean;
      }>('/api/staff-calls', {
        method: 'POST',
        body: JSON.stringify({
          tableNumber: targetTable,
          customerName: payload?.customerName || authUser?.name || guestProfile.name || undefined,
          customerPhone: payload?.customerPhone || authUser?.phone || guestProfile.phone || undefined,
          orderNumber: payload?.orderNumber || activeOrderId || undefined,
          note: payload?.note?.trim() || undefined
        })
      });
      setActiveTableCall(res.staffCall);
      showToast(
        res.deduplicated
          ? `Staff and Manager already notified for Table ${targetTable}.`
          : `Staff and Manager notified for Table ${targetTable}.`
      );
      return { ok: true, staffCall: res.staffCall, deduplicated: res.deduplicated };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to notify floor staff right now.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const acknowledgeStaffCall = async (callId: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ staffCall: StaffCallRecord }>(
        `/api/staff-calls/${encodeURIComponent(callId)}/acknowledge`,
        { method: 'PATCH' }
      );
      setStaffCalls((prev) => prev.map((c) => (c.id === callId ? res.staffCall : c)));
      showToast(`Table ${res.staffCall.tableNumber} call acknowledged.`);
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to acknowledge call.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const resolveStaffCall = async (callId: string): Promise<ActionResult> => {
    try {
      const res = await apiRequest<{ staffCall: StaffCallRecord }>(
        `/api/staff-calls/${encodeURIComponent(callId)}/resolve`,
        { method: 'PATCH' }
      );
      setStaffCalls((prev) => prev.map((c) => (c.id === callId ? res.staffCall : c)));
      showToast(`Table ${res.staffCall.tableNumber} call resolved.`);
      return { ok: true };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to resolve call.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const closePosSession = async (payload: {
    actualCashCounted: number;
    closingNotes?: string;
    allowInFlightOnline?: boolean;
  }): Promise<{ ok: boolean; settlement?: DailySettlementRecord; error?: string }> => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        message: string;
        session: PosStatusInfo['lastClosedSession'];
        settlement: DailySettlementRecord;
      }>('/api/pos/close', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          confirmed: true
        })
      });
      setPosStatus((prev) => ({
        ...prev,
        posOpen: false,
        status: 'CLOSED',
        activeSession: null,
        lastClosedSession: res.session || prev.lastClosedSession,
        message: 'Restaurant ordering is currently closed. Please check back later.'
      }));
      setSettlements((prev) => [res.settlement, ...prev.filter((s) => s.id !== res.settlement.id)]);
      void loadPosDashboard();
      showToast(res.message || 'POS closed and settlement saved.');
      return { ok: true, settlement: res.settlement };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to close POS session.');
      return { ok: false, error: msg || undefined };
    }
  };

  const reopenPosSession = async (): Promise<{
    ok: boolean;
    isNewBusinessDate?: boolean;
    error?: string;
  }> => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        isNewBusinessDate?: boolean;
        businessDate?: string;
        message: string;
        session: PosStatusInfo['activeSession'];
      }>('/api/pos/reopen', {
        method: 'POST'
      });
      setPosStatus((prev) => ({
        ...prev,
        posOpen: true,
        status: 'OPEN',
        currentIstDate: res.businessDate || prev.currentIstDate,
        isCrossedMidnight: false,
        activeSession: res.session,
        lastClosedSession: null,
        message: res.message
      }));
      void loadPosDashboard();
      showToast(
        res.isNewBusinessDate && res.businessDate
          ? `POS reopened for new business date ${res.businessDate}.`
          : res.message || 'POS reopened successfully. You can now accept new orders.'
      );
      return { ok: true, isNewBusinessDate: res.isNewBusinessDate };
    } catch (err) {
      const msg = getActionErrorMessage(err, 'Unable to reopen POS.');
      if (msg) showToast(msg);
      return { ok: false, error: msg || undefined };
    }
  };

  const resetDemoData = () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setCart([]);
    setActiveOrderId(null);
    setGuestProfile(DEFAULT_GUEST_PROFILE);
    showToast('Local selection draft cleared (MongoDB orders preserved).');
  };

  return (
    <DemoContext.Provider
      value={{
        activeWorkspace,
        setActiveWorkspace,
        ownerTab,
        setOwnerTab,
        intendedPath,
        lastDeniedPath,
        getPermittedRouteForRole,
        authUser,
        authLoading,
        loginStaff,
        loginWithGoogle,
        getGoogleClientId,
        updateMyPhone,
        registerCustomer,
        logoutStaff,
        refreshAuth,
        staffUsers,
        loadStaffUsers,
        createStaffUser,
        toggleStaffUserStatus,
        updateStaffUserRole,
        updateStaffUserPhone,
        currentTable,
        setCurrentTable,
        requestedMenuCategory,
        setRequestedMenuCategory,
        requestedCollection,
        setRequestedCollection,
        requestedSearchQuery,
        setRequestedSearchQuery,
        requestedDetailItem,
        setRequestedDetailItem,
        requestedDietary,
        setRequestedDietary,
        openMenuWithCategory,
        openMenuWithCollection,
        openMenuWithSearch,
        openMenuWithDietary,
        categories,
        menuLoading,
        ordersLoading,
        addCategory,
        deleteCategory,
        menuItems,
        tables,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        restoreMenuItem,
        toggleItemAvailability,
        toggleItemBestseller,
        updateMenuItemPrice,
        seedMenuCatalog,
        toggleTableActive,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartTotal,
        cartTax,
        cartGrandTotal,
        guestProfile,
        updateGuestProfile,
        signOutGuest,
        orders,
        myOrders,
        ordersRealtimeVersion,
        fetchPaginatedOrders,
        activeOrderId,
        setActiveOrderId,
        refreshOrders,
        refreshMyOrders,
        placeOrder,
        initiateRazorpayPayment,
        verifyRazorpayPayment,
        recordRazorpayFailure,
        switchOrderToCounter,
        updateExistingOrder,
        cancelOrder,
        updateOrderStatus,
        updatePaymentStatus,
        getOrderRemainingSeconds,
        websiteConfig,
        updateWebsiteConfig,
        publishWebsite,
        myRatings,
        foodReviews,
        loadFoodReviews,
        deleteFoodReview,
        submitFoodRating,
        staffCalls,
        activeTableCall,
        loadStaffCalls,
        loadTableStaffCall,
        requestStaffCall,
        acknowledgeStaffCall,
        resolveStaffCall,
        staffStationData,
        staffStationLoading,
        loadStaffStationTickets,
        analyticsData,
        analyticsLoading,
        analyticsVersion,
        loadAnalytics,
        posStatus,
        posDashboard,
        settlementPreview,
        settlementPreviewLoading,
        settlements,
        settlementsLoading,
        loadPosStatus,
        loadPosDashboard,
        loadSettlementPreview,
        closePosSession,
        reopenPosSession,
        loadSettlements,
        socketStatus,
        resetDemoData,
        toastMessage,
        toastAction,
        showToast,
        dismissToast,
        notificationPopup,
        showNotificationPopup,
        dismissNotificationPopup
      }}
    >
      {children}
    </DemoContext.Provider>
  );
};

export const useDemo = () => {
  const context = useContext(DemoContext);
  if (!context) {
    throw new Error('useDemo must be used within a DemoProvider');
  }
  return context;
};
