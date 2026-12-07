export type OrderStatus =
  | 'pending'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'rejected'
  | 'CANCELLED';
export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED'
  | 'CANCELLED'
  | 'paid'
  | 'unpaid'
  | 'pending'
  | 'failed'
  | 'refunded';
export type RefundStatus = 'NONE' | 'PENDING_REFUND' | 'REFUNDED' | 'FAILED';
export type PaymentMethod = 'PAY_AT_COUNTER' | 'RAZORPAY' | 'upi' | 'card' | 'cash' | 'counter';
export type UserRole = 'customer' | 'admin' | 'manager' | 'staff';

export interface NotificationPopupAction {
  label: string;
  onClick: () => void;
}

export interface NotificationPopup {
  title: string;
  message: string;
  subtext?: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
  primaryAction?: NotificationPopupAction;
  secondaryLabel?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  username?: string;
  email: string;
  phone?: string;
  role: UserRole;
  authProvider?: 'local' | 'google' | 'both';
  hasGoogleLinked?: boolean;
  avatarUrl?: string;
  isActive?: boolean;
  createdAt?: string;
}

export type KeralaCategoryName =
  | 'Kerala Breakfast'
  | 'Malabar Specials'
  | 'Kerala Seafood'
  | 'Kerala Meals'
  | 'Snacks & Street Food'
  | 'Kerala Desserts'
  | 'Beverages';

export interface DishAddOn {
  id: string;
  name: string;
  price: number;
}

export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
  description: string;
  bannerImage: string;
}

export interface RegionalCollection {
  id: string;
  title: string;
  malayalamTitle: string;
  description: string;
  bannerImage: string;
  regionTag: string;
}

export type FoodClassification = 'Veg' | 'Non-Veg';

export interface MenuItem {
  id: string;
  slug?: string;
  name: string;
  malayalamName?: string;
  description: string;
  category: string;
  price: number;
  classification?: FoodClassification;
  isVeg: boolean;
  isAvailable: boolean;
  isChefSpecial?: boolean;
  isBestseller?: boolean;
  isTodaySpecial?: boolean;
  isSpicy?: boolean;
  prepTimeMinutes: number;
  calories?: number;
  region?: string;
  collections?: string[];
  addOns?: DishAddOn[];
  image: string;
  tags?: string[];
  averageRating?: number;
  ratingCount?: number;
}

export interface CustomerDishRating {
  rating: number;
  review: string;
}

export interface FoodReviewRecord {
  id: string;
  foodItemId: string;
  foodName: string;
  malayalamName?: string;
  category?: string;
  foodImage?: string;
  rating: number;
  review: string;
  tableNumber: string;
  createdAt: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  notes?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export interface OrderHistoryEntry {
  timestamp: number;
  action: string;
  actor: 'customer' | 'waiter' | 'system' | 'owner';
  note?: string;
}

export interface PaginatedOrdersResponse {
  orders: Order[];
  currentPage: number;
  totalPages: number;
  totalOrders: number;
  limit: number;
}

export interface Order {
  id: string;
  publicToken?: string;
  tableNumber: string;
  orderType?: 'dine-in' | 'pickup' | 'delivery';
  deliveryAddress?: string;
  deliveryFee?: number;
  items: OrderItem[];
  subtotal: number;
  tax: number; // 5% GST
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  transactionRef?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paymentVerifiedAt?: number;
  cancelledAt?: number;
  cancelledBy?: string;
  cancellationReason?: string;
  refundStatus?: RefundStatus;
  refundId?: string;
  refundNotes?: string;
  customerName?: string;
  customerPhone?: string;
  specialInstructions?: string;
  createdAt: number;
  servedAt?: number;
  staffStationArchived?: boolean;
  cancellationDeadline?: number;
  serverNow?: number;
  editExpiresAt: number;
  editingLocked: boolean;
  history: OrderHistoryEntry[];
}

export type StaffCallStatus = 'pending' | 'acknowledged' | 'resolved';

export interface StaffCallRecord {
  id: string;
  tableNumber: string;
  customerName?: string;
  customerPhone?: string;
  orderNumber?: string;
  note?: string;
  status: StaffCallStatus;
  createdAt: number;
  acknowledgedAt?: number | null;
  acknowledgedBy?: string;
  resolvedAt?: number | null;
  resolvedBy?: string;
}

export interface StaffArchivedTicket {
  id: string;
  tableNumber: string;
  customerName?: string;
  customerPhone?: string;
  items: Order['items'];
  total: number;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  servedAt: number;
  archivedAt: number;
  expiresAt: number;
}

export interface StaffStationResponse {
  liveTickets: Order[];
  servedHistory: Order[];
  archivedTickets: StaffArchivedTicket[];
  serverNow?: number;
}

export interface AnalyticsBucketPoint {
  key: string;
  label: string;
  orders: number;
  revenue: number;
}

export interface AnalyticsResponse {
  range: string;
  from: string;
  to: string;
  summary: {
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    collectedRevenue: number;
    avgOrderValue: number;
    totalReviews: number;
  };
  dailyTrend: AnalyticsBucketPoint[];
  weeklyTrend: AnalyticsBucketPoint[];
  monthlyTrend: AnalyticsBucketPoint[];
  cancellationTrend?: Array<{ key: string; label: string; count: number; amount: number }>;
  refundTrend?: Array<{ key: string; label: string; count: number; amount: number }>;
  sessionComparison?: Array<{
    sessionCode: string;
    businessDate: string;
    status: string;
    totalOrders: number;
    grossSales: number;
    netSales: number;
    collectedRevenue: number;
    cashCollections: number;
    onlineCollections: number;
    refunds: number;
  }>;
  popularDishes: Array<{
    menuItemId: string;
    name: string;
    quantity: number;
    revenue: number;
  }>;
  statusDistribution: Array<{
    status: string;
    label: string;
    count: number;
  }>;
  ratingDistribution: Array<{
    stars: number;
    count: number;
  }>;
}

export interface TableInfo {
  id: string;
  label: string;
  section: 'Indoor Dining' | 'Courtyard Verandah' | 'Malabar Lounge' | 'Chef Counter';
  capacity: number;
  isActive: boolean;
  currentOrderId?: string;
}

export interface WebsiteConfig {
  restaurantName: string;
  malayalamName: string;
  tagline: string;
  malayalamTagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  brandColor: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  deliveryAreas: string;
  openingHours: string;
  websiteUrl: string;
  priceRange: string;
  isPublished: boolean;
  lastPublishedAt?: string;
}

export interface GuestProfile {
  name: string;
  phone: string;
  email: string;
  dietaryPreference: 'all' | 'veg' | 'non-veg';
  diningMode: 'dine-in' | 'pickup' | 'delivery';
  savedAddress?: string;
  isSignedIn: boolean;
}

export type WorkspaceType =
  | 'landing'
  | 'tracking'
  | 'profile'
  | 'waiter'
  | 'owner'
  | 'qr'
  | 'login'
  | 'unauthorized'
  | 'not-found';

export type OwnerTabType =
  | 'overview'
  | 'orders'
  | 'menu'
  | 'reviews'
  | 'customers'
  | 'users'
  | 'payments'
  | 'settlements'
  | 'analytics'
  | 'settings';

export interface PosActorSnapshot {
  id?: string;
  name?: string;
  role?: string;
}

export interface PosSessionSummary {
  id: string;
  sessionCode: string;
  businessDate: string;
  sequenceNumber: number;
  status: 'OPEN' | 'CLOSING' | 'CLOSED';
  openedAt: number;
  closedAt?: number;
  openedBy?: PosActorSnapshot;
  closedBy?: PosActorSnapshot;
  settlementId?: string;
}

export interface PosStatusInfo {
  posOpen: boolean;
  status: 'OPEN' | 'CLOSED';
  currentIstDate: string;
  isCrossedMidnight: boolean;
  activeSession: PosSessionSummary | null;
  lastClosedSession: PosSessionSummary | null;
  message: string;
}

export interface PosOrderSummary {
  totalOrders: number;
  pendingOrders: number;
  acceptedOrders: number;
  preparingOrders: number;
  readyOrders: number;
  completedOrders: number;
  cancelledOrders: number;
}

export interface PosCashSummary {
  expectedCashCollections: number;
  payAtCounterCollections: number;
  directCashCollections: number;
  cashTransactionsCount: number;
  cashRefunds: number;
  actualCashCounted: number;
  cashDifference: number;
  finalCashAmount: number;
}

export interface PosOnlineSummary {
  verifiedOnlineCollections: number;
  verifiedOnlineCount: number;
  failedPaymentsAmount: number;
  failedPaymentsCount: number;
  pendingPaymentsAmount: number;
  pendingPaymentsCount: number;
  onlineRefunds: number;
  netOnlineCollections: number;
  gatewaySettlementNote: string;
}

export interface PosFinancialMetrics {
  orderSummary: PosOrderSummary;
  grossSales: number;
  discounts: number;
  refunds: number;
  netSales: number;
  totalCollectedPayments: number;
  outstandingPayments: number;
  cashSummary: PosCashSummary;
  onlineSummary: PosOnlineSummary;
  expectedCash: number;
  actualCash: number;
  cashDifference: number;
}

export interface PosDashboardSummary extends PosFinancialMetrics {
  posOpen: boolean;
  currentIstDate: string;
  isCrossedMidnight: boolean;
  session: PosSessionSummary | null;
  todayOrders: number;
  todayRevenue: number;
}

export interface PosSettlementPreview extends PosFinancialMetrics {
  session: PosSessionSummary;
  currentIstDate: string;
  previewTimestamp: number;
  inFlightOnlineCount: number;
}

export interface DailySettlementRecord extends PosFinancialMetrics {
  id: string;
  settlementNumber: string;
  sessionId: string;
  sessionCode: string;
  businessDate: string;
  openedAt: number;
  closedAt: number;
  openedBy?: PosActorSnapshot;
  closedBy?: PosActorSnapshot;
  createdBy?: PosActorSnapshot;
  closingNotes?: string;
  status: 'FINALIZED' | 'LOCKED';
  locked: boolean;
  createdAt: number;
}
