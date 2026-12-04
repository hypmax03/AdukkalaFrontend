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
  role: UserRole;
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
  cancellationDeadline?: number;
  serverNow?: number;
  editExpiresAt: number;
  editingLocked: boolean;
  history: OrderHistoryEntry[];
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
  | 'website'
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
  | 'analytics'
  | 'settings';
