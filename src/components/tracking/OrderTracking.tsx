import React, { useState, useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Order, MenuItem } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import { BrandLogo } from '../common/BrandLogo';
import { PaymentMethodSelector } from '../menu/PaymentMethodSelector';
import { formatTableLabel } from '../../utils/tableDisplay';
import { openRazorpayModal } from '../../utils/razorpayCheckout';
import {
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  getPaymentStatusToneClass,
  isOnlinePaymentMethod,
  isPaymentFailed,
  isPaymentPaid
} from '../../utils/paymentDisplay';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit3,
  XCircle,
  Plus,
  Minus,
  Trash2,
  Bell,
  ShieldAlert,
  Receipt,
  User,
  LogOut,
  History,
  UtensilsCrossed,
  CreditCard,
  ArrowRight
} from 'lucide-react';

const CUSTOMER_ORDER_VISIBILITY_MS = 24 * 60 * 60 * 1000;
const isOrderVisibleToCustomer = (order: Order, nowMs: number) =>
  order.status !== 'CANCELLED' && nowMs - order.createdAt < CUSTOMER_ORDER_VISIBILITY_MS;

export const OrderTracking: React.FC = () => {
  const {
    currentTable,
    setCurrentTable,
    tables,
    cart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    cartTotal,
    cartTax,
    cartGrandTotal,
    orders,
    myOrders,
    authUser,
    activeOrderId,
    setActiveOrderId,
    menuItems,
    placeOrder,
    updateExistingOrder,
    cancelOrder,
    initiateRazorpayPayment,
    verifyRazorpayPayment,
    recordRazorpayFailure,
    switchOrderToCounter,
    getOrderRemainingSeconds,
    guestProfile,
    updateGuestProfile,
    signOutGuest,
    activeTableCall,
    requestStaffCall,
    posStatus,
    showToast,
    setActiveWorkspace,
    getPermittedRouteForRole
  } = useDemo();

  const [activeTab, setActiveTab] = useState<'track' | 'history' | 'profile'>('track');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'served' | 'rejected'>('all');

  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setNowTickMs(Date.now()), 60 * 1000);
    return () => window.clearInterval(t);
  }, []);

  const currentTableOrders = orders.filter(
    (o) => o.tableNumber === currentTable && isOrderVisibleToCustomer(o, nowTickMs)
  );
  const allVisibleOrders = (authUser?.role === 'customer'
    ? Array.from(
        new Map([...myOrders, ...orders].map((o) => [o.id, o])).values()
      ).sort((a, b) => b.createdAt - a.createdAt)
    : orders
  ).filter((o) => isOrderVisibleToCustomer(o, nowTickMs));
  const order: Order | undefined =
    allVisibleOrders.find((o) => o.id === activeOrderId) || currentTableOrders[0] || allVisibleOrders[0];

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState<boolean>(false);
  const [isEditingModalOpen, setIsEditingModalOpen] = useState<boolean>(false);
  const [editingItems, setEditingItems] = useState<
    { menuItemId: string; name: string; price: number; quantity: number; isVeg: boolean }[]
  >([]);
  const [editingNotes, setEditingNotes] = useState<string>('');
  const [isRetryingPayment, setIsRetryingPayment] = useState<boolean>(false);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<'PAY_AT_COUNTER' | 'RAZORPAY'>(
    'PAY_AT_COUNTER'
  );
  const [checkoutNotes, setCheckoutNotes] = useState<string>('');
  const [checkoutCustomerName, setCheckoutCustomerName] = useState<string>(
    () => authUser?.name || guestProfile.name || ''
  );
  const [checkoutCustomerPhone, setCheckoutCustomerPhone] = useState<string>(
    () => authUser?.phone || guestProfile.phone || ''
  );
  const [isCallingStaff, setIsCallingStaff] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isPlacingTabOrder, setIsPlacingTabOrder] = useState<boolean>(false);
  const [pendingTabOrder, setPendingTabOrder] = useState<{ id: string; token?: string } | null>(null);
  const [checkoutIdempotencyKey] = useState(
    () => `tab_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
  );

  const [authMode, setAuthMode] = useState<'signin' | 'register'>('register');
  const [profileForm, setProfileForm] = useState({
    name: guestProfile.name,
    phone: guestProfile.phone,
    email: guestProfile.email,
    dietaryPreference: guestProfile.dietaryPreference,
    diningMode: guestProfile.diningMode,
    savedAddress: guestProfile.savedAddress || ''
  });

  useEffect(() => {
    if (!order) return;

    const updateTimer = () => {
      setRemainingSeconds(getOrderRemainingSeconds(order));
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [order, getOrderRemainingSeconds]);

  const openGatewayForOrder = async (
    targetOrder: Order,
    init: { keyId: string; razorpayOrderId: string; amount?: number; currency?: string }
  ) => {
    setIsRetryingPayment(true);
    try {
      await openRazorpayModal({
        keyId: init.keyId,
        razorpayOrderId: init.razorpayOrderId,
        amount: init.amount || Math.round(targetOrder.total * 100),
        currency: init.currency || 'INR',
        orderNumber: targetOrder.id,
        tableNumber: targetOrder.tableNumber,
        customerName: targetOrder.customerName,
        onSuccess: async (rpPayload) => {
          const verified = await verifyRazorpayPayment(targetOrder.id, {
            token: targetOrder.publicToken,
            ...rpPayload
          });
          setIsRetryingPayment(false);
          if (verified.ok) {
            setCheckoutError(null);
            showToast('Payment completed. Your order has been received.');
          } else {
            setCheckoutError("Payment wasn't completed. Please try again.");
          }
        },
        onFailure: async (reason) => {
          await recordRazorpayFailure(targetOrder.id, targetOrder.publicToken, reason);
          setIsRetryingPayment(false);
          setCheckoutError("Payment wasn't completed. Please try again.");
        },
        onDismiss: async () => {
          await recordRazorpayFailure(targetOrder.id, targetOrder.publicToken, 'cancelled');
          setIsRetryingPayment(false);
          setCheckoutError("Payment wasn't completed. Please try again.");
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start Razorpay Checkout.';
      await recordRazorpayFailure(targetOrder.id, targetOrder.publicToken, msg);
      setIsRetryingPayment(false);
      setCheckoutError(msg);
    }
  };

  const handleRetryOnlinePayment = async (targetOrder: Order) => {
    if (isRetryingPayment || isPaymentPaid(targetOrder.paymentStatus)) return;
    setIsRetryingPayment(true);
    setCheckoutError(null);
    const init = await initiateRazorpayPayment(targetOrder.id, targetOrder.publicToken);
    if (!init.ok || !init.razorpayOrderId || !init.keyId) {
      setIsRetryingPayment(false);
      setCheckoutError(init.error || "Payment wasn't completed. Please try again.");
      return;
    }
    await openGatewayForOrder(init.order || targetOrder, {
      keyId: init.keyId,
      razorpayOrderId: init.razorpayOrderId,
      amount: init.amount,
      currency: init.currency
    });
  };

  const liveMenuMap = new Map(menuItems.map((m) => [m.id, m]));
  const hasOutOfStockCartItem = cart.some((ci) => {
    const live = liveMenuMap.get(ci.menuItem.id);
    return !live || !live.isAvailable;
  });

  const handleTabCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPlacingTabOrder || cart.length === 0) return;
    if (hasOutOfStockCartItem) {
      setCheckoutError('One or more dishes in your cart are currently Out of Stock. Please remove them first.');
      return;
    }
    setCheckoutError(null);
    setIsPlacingTabOrder(true);

    if (checkoutPaymentMethod === 'PAY_AT_COUNTER' && pendingTabOrder) {
      const switched = await switchOrderToCounter(pendingTabOrder.id, pendingTabOrder.token);
      setIsPlacingTabOrder(false);
      if (switched.ok) {
        setPendingTabOrder(null);
        showToast('Order placed successfully. Please pay at the counter.');
      } else {
        setCheckoutError(switched.error || 'Could not switch payment method.');
      }
      return;
    }

    const res = await placeOrder({
      paymentMethod: checkoutPaymentMethod,
      orderType: 'dine-in',
      tableNumber: currentTable,
      customerName: checkoutCustomerName.trim() || undefined,
      customerPhone: checkoutCustomerPhone.trim() || undefined,
      specialInstructions: checkoutNotes.trim() || undefined,
      idempotencyKey: checkoutIdempotencyKey
    });

    if (!res.ok || !res.order) {
      setIsPlacingTabOrder(false);
      setCheckoutError(res.error || 'Could not place order. Please check your table and items.');
      return;
    }

    if (checkoutPaymentMethod === 'PAY_AT_COUNTER') {
      setIsPlacingTabOrder(false);
      setPendingTabOrder(null);
      setCheckoutNotes('');
      showToast('Order placed successfully. Please pay at the counter.');
      return;
    }

    const savedOrder = res.order;
    const init = await initiateRazorpayPayment(savedOrder.id, savedOrder.publicToken);
    if (!init.ok || !init.razorpayOrderId || !init.keyId) {
      setPendingTabOrder({ id: savedOrder.id, token: savedOrder.publicToken });
      setIsPlacingTabOrder(false);
      setCheckoutError(init.error || 'Unable to start online payment.');
      return;
    }

    clearCart();
    setPendingTabOrder(null);
    setIsPlacingTabOrder(false);
    await openGatewayForOrder(init.order || savedOrder, {
      keyId: init.keyId,
      razorpayOrderId: init.razorpayOrderId,
      amount: init.amount,
      currency: init.currency
    });
  };

  const handleOpenEdit = () => {
    if (!order) return;
    const isExpired = remainingSeconds <= 0 || order.editingLocked || order.status === 'rejected';
    if (isExpired) return;
    setEditingItems(order.items.map((i) => ({ ...i })));
    setEditingNotes(order.specialInstructions || '');
    setIsEditingModalOpen(true);
  };

  const handleQtyChange = (menuItemId: string, delta: number) => {
    setEditingItems((prev) =>
      prev
        .map((item) =>
          item.menuItemId === menuItemId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleAddNewItem = (menuItem: MenuItem) => {
    setEditingItems((prev) => {
      const exists = prev.find((i) => i.menuItemId === menuItem.id);
      if (exists) {
        return prev.map((i) =>
          i.menuItemId === menuItem.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          menuItemId: menuItem.id,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
          isVeg: menuItem.isVeg
        }
      ];
    });
  };

  const handleSaveEdits = () => {
    if (!order) return;
    updateExistingOrder(order.id, editingItems, editingNotes);
    setIsEditingModalOpen(false);
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateGuestProfile({
      name: profileForm.name.trim(),
      phone: profileForm.phone.trim(),
      email: profileForm.email.trim(),
      dietaryPreference: profileForm.dietaryPreference,
      diningMode: profileForm.diningMode,
      savedAddress: profileForm.savedAddress.trim(),
      isSignedIn: true
    });
    showToast(
      guestProfile.isSignedIn
        ? 'Guest dining preferences updated.'
        : `Welcome, ${profileForm.name.trim() || 'Guest'}. Dining pass saved locally.`
    );
  };

  const historySource = (authUser?.role === 'customer' ? myOrders : orders).filter(
    (o) => o.status !== 'CANCELLED'
  );
  const filteredHistory = historySource.filter((o) => {
    if (historyFilter === 'active') return o.status !== 'served' && o.status !== 'rejected';
    if (historyFilter === 'served') return o.status === 'served';
    if (historyFilter === 'rejected') return o.status === 'rejected';
    return true;
  });

  const handleOpenCancelConfirm = (targetOrder: Order) => {
    if (getOrderRemainingSeconds(targetOrder) <= 0) return;
    setCancelReason('');
    setCancelError(null);
    setCancelConfirmOrder(targetOrder);
  };

  const handleConfirmCancellation = async () => {
    if (!cancelConfirmOrder || isCancellingOrder) return;
    setIsCancellingOrder(true);
    setCancelError(null);
    const res = await cancelOrder(cancelConfirmOrder.id, cancelReason);
    setIsCancellingOrder(false);
    if (res.ok) {
      setCancelConfirmOrder(null);
      setCancelReason('');
      setCancelError(null);
    } else {
      setCancelError(res.error || 'Unable to cancel this order.');
    }
  };

  const statusSteps = [
    { key: 'pending', label: 'Pending', desc: 'Awaiting kitchen' },
    { key: 'accepted', label: 'Accepted', desc: 'Confirmed by chef' },
    { key: 'preparing', label: 'Preparing', desc: 'Over the coals' },
    { key: 'ready', label: 'Ready', desc: 'Plated & garnished' },
    { key: 'served', label: 'Served', desc: 'At your table' }
  ];

  const currentStepIndex = !order
    ? -1
    : order.status === 'rejected'
      ? -1
      : order.status === 'pending'
        ? 0
        : order.status === 'accepted'
          ? 1
          : order.status === 'preparing'
            ? 2
            : order.status === 'ready'
              ? 3
              : 4;

  const isExpired =
    !order ||
    remainingSeconds <= 0 ||
    order.editingLocked ||
    order.status === 'rejected' ||
    order.status === 'CANCELLED';
  const canCancelActiveOrder = Boolean(
    order &&
      !isExpired &&
      ['pending', 'accepted'].includes(order.status) &&
      remainingSeconds > 0
  );
  const progressPercent = Math.max(0, Math.min(100, (remainingSeconds / 120) * 100));

  if (authUser && ['admin', 'manager', 'staff'].includes(authUser.role)) {
    const dest = getPermittedRouteForRole(authUser.role);
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E2DBD0] p-7 sm:p-10 text-center space-y-5 shadow-lg">
          <div className="flex justify-center">
            <BrandLogo tone="dark" size="sm" align="center" />
          </div>
          <div className="type-eyebrow text-[#596B45]">Role Separation Notice</div>
          <h1 className="type-section text-[#20201E]">Customer Ordering Only</h1>
          <p className="type-body text-[#77736D]">
            The customer Order tab is exclusively for guests and customers. Use your{' '}
            <strong className="uppercase text-[#20201E]">{authUser.role}</strong> Dashboard or Staff Station to manage orders and calls.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => setActiveWorkspace(dest.workspace, dest.ownerTab)}
              className="btn-editorial-primary"
            >
              <span>Open Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveWorkspace('waiter')}
              className="btn-editorial-secondary"
            >
              <span>Open Staff Station</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#20201E] py-12 sm:py-16 lg:py-20">
      <div className="editorial-container space-y-10">
        {/* Top Page Title & Concierge Sub-Navigation */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2DBD0] pb-8">
          <div className="space-y-3">
            <BrandLogo size="sm" tone="dark" />
            <div className="type-eyebrow text-[#596B45]">Guest Concierge</div>
            <h1 className="type-section text-[#20201E]">
              {activeTab === 'track'
                ? 'Live Order & Confirmation'
                : activeTab === 'history'
                  ? 'Order History'
                  : 'Guest Dining Pass'}
            </h1>
          </div>

          <div className="inline-flex flex-wrap p-1.5 rounded-2xl bg-[#EDE7DC] border border-[#E2DBD0] self-start lg:self-auto gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('track')}
              className={`px-5 py-3 rounded-xl text-[15px] font-medium flex items-center gap-2 transition-colors ${activeTab === 'track'
                ? 'bg-[#171715] text-[#F7F4EE]'
                : 'text-[#77736D] hover:text-[#20201E]'
                }`}
            >
              <Clock className="w-4 h-4" />
              <span>Live Order</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`px-5 py-3 rounded-xl text-[15px] font-medium flex items-center gap-2 transition-colors ${activeTab === 'history'
                ? 'bg-[#171715] text-[#F7F4EE]'
                : 'text-[#77736D] hover:text-[#20201E]'
                }`}
            >
              <History className="w-4 h-4" />
              <span>History ({historySource.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`px-5 py-3 rounded-xl text-[15px] font-medium flex items-center gap-2 transition-colors ${activeTab === 'profile'
                ? 'bg-[#171715] text-[#F7F4EE]'
                : 'text-[#77736D] hover:text-[#20201E]'
                }`}
            >
              <User className="w-4 h-4" />
              <span>Guest Pass</span>
            </button>
          </div>
        </div>

        {/* TAB 1: LIVE ORDER CHECKOUT, TRACKING & CONFIRMATION */}
        {activeTab === 'track' && (
          <div className="space-y-8">
            {!posStatus.posOpen && (
              <div
                role="status"
                className="p-4 rounded-2xl bg-[#20201E] text-[#F7F4EE] border border-[#B69A63]/40 text-[15px] font-medium text-center"
              >
                Restaurant ordering is currently closed. Please check back later.
              </div>
            )}

            {cart.length > 0 && (
              <form
                onSubmit={handleTabCheckoutSubmit}
                className="bg-white editorial-card space-y-6 border border-[#E2DBD0]"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E2DBD0]">
                  <div>
                    <div className="type-eyebrow text-[#596B45]">
                      Current Selection · Guest Checkout
                    </div>
                    <h2 className="type-section text-[#20201E] mt-0.5">
                      Review &amp; Pay for Your Order
                    </h2>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label
                      htmlFor="tab-checkout-table"
                      className="text-[13px] font-medium text-[#77736D]"
                    >
                      Table:
                    </label>
                    <select
                      id="tab-checkout-table"
                      value={currentTable}
                      onChange={(e) => setCurrentTable(e.target.value)}
                      className="px-3.5 py-2 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[14px] font-mono font-semibold text-[#20201E] focus:border-[#596B45] focus:outline-none"
                    >
                      <option value="">Select Table...</option>
                      {tables
                        .filter((t) => t.isActive)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {formatTableLabel(t.id)} · {t.section}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* Selected Items */}
                <div className="space-y-3">
                  {cart.map(({ menuItem, quantity, notes }) => {
                    const liveItem = liveMenuMap.get(menuItem.id);
                    const outOfStock = !liveItem || !liveItem.isAvailable;
                    return (
                    <div
                      key={menuItem.id}
                      className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        outOfStock ? 'bg-rose-50/60 border-rose-300' : 'bg-[#F7F4EE]/70 border-[#E2DBD0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={menuItem.image}
                          alt={menuItem.name}
                          width={120}
                          height={90}
                          className={`w-14 h-14 rounded-lg object-cover shrink-0 bg-[#EDE7DC] ${
                            outOfStock ? 'grayscale opacity-70' : ''
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="font-semibold text-[15px] text-[#20201E] truncate">
                              {menuItem.name}
                            </div>
                            {outOfStock && (
                              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                                Out of Stock
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] font-mono text-[#77736D]">
                            ₹{menuItem.price} each
                          </div>
                          {notes && (
                            <div className="text-[12px] text-[#596B45] truncate">{notes}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="flex items-center gap-2 bg-white border border-[#E2DBD0] rounded-xl px-2.5 py-1">
                          <button
                            type="button"
                            disabled={quantity <= 1 || outOfStock}
                            onClick={() => updateCartQuantity(menuItem.id, quantity - 1)}
                            aria-label={`Decrease ${menuItem.name}`}
                            className="p-1 text-[#20201E] disabled:opacity-35"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-mono font-semibold text-[14px] w-5 text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => addToCart(menuItem, 1)}
                            aria-label={`Increase ${menuItem.name}`}
                            className="p-1 text-[#20201E] hover:text-[#596B45] disabled:opacity-35"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <span className="font-mono font-semibold text-[16px] text-[#493528] w-20 text-right">
                          ₹{menuItem.price * quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeFromCart(menuItem.id)}
                          aria-label={`Remove ${menuItem.name}`}
                          className="p-1.5 text-[#77736D] hover:text-rose-700"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="tab-guest-name"
                      className="block text-[14px] font-semibold text-[#20201E] mb-1.5"
                    >
                      Your Name (Optional)
                    </label>
                    <input
                      id="tab-guest-name"
                      type="text"
                      value={checkoutCustomerName}
                      onChange={(e) => setCheckoutCustomerName(e.target.value)}
                      placeholder="e.g. Arun Nair"
                      className="w-full px-4 py-2.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="tab-guest-phone"
                      className="block text-[14px] font-semibold text-[#20201E] mb-1.5"
                    >
                      Contact Number (Optional)
                    </label>
                    <input
                      id="tab-guest-phone"
                      type="tel"
                      value={checkoutCustomerPhone}
                      onChange={(e) => setCheckoutCustomerPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-4 py-2.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tab-kitchen-notes"
                    className="block text-[14px] font-semibold text-[#20201E] mb-1.5"
                  >
                    Kitchen Instructions (Optional)
                  </label>
                  <input
                    id="tab-kitchen-notes"
                    type="text"
                    value={checkoutNotes}
                    onChange={(e) => setCheckoutNotes(e.target.value)}
                    placeholder="e.g. Less spicy, No onion..."
                    className="w-full px-4 py-2.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                  />
                </div>

                {/* Order Total Summary */}
                <div className="p-4 sm:p-5 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] space-y-2 text-[14px] sm:text-[15px]">
                  <div className="flex justify-between text-[#77736D]">
                    <span>Subtotal</span>
                    <span className="font-mono text-[#20201E]">₹{cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#77736D]">
                    <span>GST (5%)</span>
                    <span className="font-mono text-[#20201E]">₹{cartTax.toFixed(2)}</span>
                  </div>
                  <div className="pt-2 border-t border-[#E2DBD0] flex justify-between font-semibold text-[18px] text-[#20201E]">
                    <span>Total Amount{currentTable ? ` · Table ${currentTable}` : ''}</span>
                    <span className="font-mono text-[#493528]">₹{cartGrandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment Options inside Order Tab (below summary, before action button) */}
                <PaymentMethodSelector
                  selectedMethod={checkoutPaymentMethod}
                  onChange={(method) => {
                    setCheckoutPaymentMethod(method);
                    setCheckoutError(null);
                  }}
                  totalAmount={cartGrandTotal}
                  tableNumber={currentTable}
                />

                {checkoutError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3 text-[14px]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{checkoutError}</span>
                    </div>
                    {pendingTabOrder && checkoutPaymentMethod === 'RAZORPAY' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCheckoutPaymentMethod('PAY_AT_COUNTER');
                          setCheckoutError(null);
                        }}
                        className="text-[13px] font-semibold underline shrink-0"
                      >
                        Pay at Counter
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveWorkspace('landing')}
                    className="btn-editorial-secondary"
                  >
                    Add More Dishes
                  </button>
                  <button
                    type="submit"
                    disabled={isPlacingTabOrder || hasOutOfStockCartItem || !posStatus.posOpen}
                    className="btn-editorial-primary flex-1 disabled:opacity-50"
                  >
                    <span>
                      {!posStatus.posOpen
                        ? 'Ordering Closed'
                        : isPlacingTabOrder
                          ? checkoutPaymentMethod === 'RAZORPAY'
                            ? 'Opening Payment...'
                            : 'Placing Order...'
                          : checkoutPaymentMethod === 'RAZORPAY'
                            ? `Pay Online · ₹${cartGrandTotal.toFixed(2)}`
                            : `Place Order · ₹${cartGrandTotal.toFixed(2)}`}
                    </span>
                    {!isPlacingTabOrder && posStatus.posOpen && <ArrowRight className="w-4 h-4" />}
                  </button>
                </div>
              </form>
            )}

            {!order && cart.length === 0 ? (
              <div className="bg-white p-10 sm:p-12 rounded-2xl border border-[#E2DBD0] text-center max-w-lg mx-auto space-y-5">
                <Clock className="w-12 h-12 text-[#B69A63] mx-auto" />
                <h2 className="type-section text-[#20201E]">No Active Order</h2>
                <p className="type-body text-[#77736D]">
                  You have no orders being tracked right now. Explore our seasonal menu to place an order.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveWorkspace('landing')}
                  className="btn-editorial-primary w-full"
                >
                  Explore Menu
                </button>
              </div>
            ) : order ? (
              <div className="space-y-8">
                {checkoutError && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center gap-2.5 text-[14px]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}
                {/* Order Summary Header Card */}
                <div className="bg-white editorial-card flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[14px] font-mono font-semibold bg-[#171715] text-[#F7F4EE] px-3.5 py-1 rounded-lg">
                        #{order.id}
                      </span>
                      <span className="text-[14px] font-semibold text-[#20201E] bg-[#EDE7DC] border border-[#B69A63]/40 px-3.5 py-1 rounded-lg">
                        Table {order.tableNumber}
                      </span>
                      <span
                        className={`text-[13px] font-semibold px-3.5 py-1 rounded-full uppercase ${order.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-[#596B45]/15 text-[#596B45]'
                          }`}
                      >
                        Order Confirmed · {order.status}
                      </span>
                      {canCancelActiveOrder && (
                        <button
                          type="button"
                          onClick={() => handleOpenCancelConfirm(order)}
                          className="inline-flex items-center gap-1.5 text-[13px] font-semibold px-3.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>
                            Cancel Order ({Math.floor(remainingSeconds / 60)}:
                            {String(remainingSeconds % 60).padStart(2, '0')})
                          </span>
                        </button>
                      )}
                    </div>
                    <h2 className="type-card text-[#20201E]">
                      {order.customerName || `Table ${order.tableNumber}`}
                    </h2>
                    <p className="text-[15px] text-[#77736D]">
                      Placed at{' '}
                      {new Date(order.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-end gap-3">
                    {allVisibleOrders.length > 1 && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="track-order-select"
                          className="block text-[13px] uppercase tracking-[0.14em] text-[#77736D] font-semibold"
                        >
                          Switch Table Order
                        </label>
                        <select
                          id="track-order-select"
                          value={order.id}
                          onChange={(e) => setActiveOrderId(e.target.value)}
                          className="text-[15px] bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-4 py-3 font-medium text-[#20201E]"
                        >
                          {allVisibleOrders.map((o) => (
                            <option key={o.id} value={o.id}>
                              #{o.id} · Table {o.tableNumber} ({o.status.toUpperCase()})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveWorkspace('landing')}
                      className="btn-editorial-primary"
                    >
                      <UtensilsCrossed className="w-4 h-4" />
                      <span>Order More</span>
                    </button>
                  </div>
                </div>

                {/* 2-MINUTE GRACE WINDOW */}
                {order.status !== 'rejected' && (
                  <div
                    className={`p-6 sm:p-9 rounded-2xl border transition-colors ${!isExpired
                      ? 'bg-[#171715] text-[#F7F4EE] border-[#B69A63]/45 shadow-xl'
                      : 'bg-[#EDE7DC]/75 text-[#20201E] border-[#E2DBD0]'
                      }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 mb-6">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${!isExpired
                            ? 'bg-[#B69A63] text-[#171715] animate-pulse-subtle'
                            : 'bg-white text-[#77736D] border border-[#E2DBD0]'
                            }`}
                        >
                          <Clock className="w-7 h-7" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <h3 className="type-card">
                              {!isExpired
                                ? '2-Minute Grace Window'
                                : 'Locked for Kitchen Preparation'}
                            </h3>
                            {!isExpired && (
                              <span className="text-[13px] font-semibold bg-[#596B45] text-[#F7F4EE] px-3 py-0.5 rounded-full">
                                Editable
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[15px] ${!isExpired ? 'text-[#B6B0A6]' : 'text-[#77736D]'
                              }`}
                          >
                            {!isExpired
                              ? 'Add extra dishes, change quantities, or cancel before kitchen firing.'
                              : 'The 2-minute window has closed. Our chefs are preparing your meal.'}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`px-5 py-3 rounded-xl text-center shrink-0 border ${!isExpired
                          ? 'bg-white/[0.07] border-[#B69A63]/40 text-[#B69A63]'
                          : 'bg-white border-[#E2DBD0] text-[#77736D]'
                          }`}
                      >
                        <div className="text-[12px] uppercase tracking-[0.14em] opacity-80">
                          {!isExpired ? 'Remaining' : 'Status'}
                        </div>
                        <div className="text-2xl sm:text-3xl font-mono font-semibold mt-0.5">
                          {!isExpired
                            ? `${Math.floor(remainingSeconds / 60)}:${String(
                              remainingSeconds % 60
                            ).padStart(2, '0')}`
                            : '00:00'}
                        </div>
                      </div>
                    </div>

                    {!isExpired && (
                      <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mb-6">
                        <div
                          className="bg-[#B69A63] h-full transition-all duration-1000 ease-linear rounded-full"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>
                    )}

                    <div
                      className={`flex flex-wrap items-center justify-between gap-4 pt-5 border-t ${!isExpired ? 'border-white/10' : 'border-[#E2DBD0]'
                        }`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        {!isExpired ? (
                          <>
                            <button
                              type="button"
                              onClick={handleOpenEdit}
                              className="btn-editorial-primary"
                            >
                              <Edit3 className="w-4 h-4" />
                              <span>Edit Order / Add Dishes</span>
                            </button>
                            <button
                              type="button"
                              disabled={!canCancelActiveOrder}
                              onClick={() => handleOpenCancelConfirm(order)}
                              className="px-6 py-4 rounded-[10px] bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 border border-rose-500/35 font-medium text-[15px] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                              Cancel Order
                            </button>
                          </>
                        ) : (
                          <div className="text-[15px] text-[#77736D] flex items-center gap-2.5">
                            <ShieldAlert className="w-5 h-5 shrink-0" />
                            <span>Need a late adjustment? Use “Call Waiter” below.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {order.status === 'rejected' && (
                  <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-[15px] flex items-center gap-3.5">
                    <XCircle className="w-6 h-6 text-rose-700 shrink-0" />
                    <div>
                      <strong>Order Cancelled / Rejected:</strong> This ticket is no longer active in the kitchen.
                    </div>
                  </div>
                )}

                {/* Progress Stepper (5 Dine-In Stages) */}
                {order.status !== 'rejected' && (
                  <div className="bg-white editorial-card">
                    <div className="type-eyebrow text-[#77736D] mb-8">
                      Kitchen &amp; Floor Progress
                    </div>

                    <div className="relative grid grid-cols-5 gap-1 sm:gap-3 text-center">
                      <div className="absolute top-3.5 sm:top-5 left-[10%] right-[10%] h-0.5 bg-[#EDE7DC]" />
                      <div
                        className="absolute top-3.5 sm:top-5 left-[10%] h-0.5 bg-[#596B45] transition-all duration-500"
                        style={{
                          width: `${Math.min(80, Math.max(0, currentStepIndex * 20))}%`
                        }}
                      />

                      {statusSteps.map((step, idx) => {
                        const isPassed = currentStepIndex >= idx;
                        const isCurrent = currentStepIndex === idx;

                        return (
                          <div key={step.key} className="flex flex-col items-center relative z-10">
                            <div
                              className={`w-7 h-7 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-[12px] sm:text-[15px] font-semibold transition-all ${isCurrent
                                ? 'bg-[#596B45] text-[#F7F4EE] ring-4 ring-[#B69A63]/35'
                                : isPassed
                                  ? 'bg-[#171715] text-[#F7F4EE]'
                                  : 'bg-[#EDE7DC] text-[#77736D]'
                                }`}
                            >
                              {isPassed ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" /> : idx + 1}
                            </div>
                            <div className="mt-2 sm:mt-3 text-[11px] sm:text-[14px] font-semibold text-[#20201E] leading-tight">
                              {step.label}
                            </div>
                            <div className="text-[12px] text-[#77736D] mt-0.5 hidden sm:block">
                              {step.desc}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Receipt & Items */}
                <div className="bg-white editorial-card">
                  <div className="flex items-center justify-between pb-4 border-b border-[#E2DBD0] mb-5">
                    <div className="type-eyebrow text-[#77736D] flex items-center gap-2">
                      <Receipt className="w-4 h-4 text-[#596B45]" />
                      <span>Order Receipt ({order.items.length} dishes)</span>
                    </div>
                    {!isExpired && (
                      <button
                        type="button"
                        onClick={handleOpenEdit}
                        className="text-[15px] font-semibold text-[#596B45] hover:underline flex items-center gap-1.5"
                      >
                        <Edit3 className="w-4 h-4" />
                        <span>Modify</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-4">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[16px] py-1">
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-3 h-3 rounded-full shrink-0 ${item.isVeg ? 'bg-[#596B45]' : 'bg-rose-700'
                              }`}
                          />
                          <span className="font-medium text-[#20201E]">{item.name}</span>
                          <span className="text-[#77736D] font-mono">× {item.quantity}</span>
                        </div>
                        <div className="font-mono font-semibold text-[#20201E]">
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {order.specialInstructions && (
                    <div className="mt-5 p-4 rounded-xl bg-[#EDE7DC]/60 border border-[#E2DBD0] text-[15px] text-[#20201E]">
                      <strong className="font-semibold">Kitchen Note:</strong>{' '}
                      {order.specialInstructions}
                    </div>
                  )}

                  <div className="mt-6 pt-5 border-t border-[#E2DBD0] space-y-2.5 text-[16px]">
                    <div className="flex justify-between text-[#77736D]">
                      <span>Subtotal</span>
                      <span className="font-mono text-[#20201E]">₹{order.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#77736D]">
                      <span>GST (5%)</span>
                      <span className="font-mono text-[#20201E]">₹{order.tax.toFixed(2)}</span>
                    </div>
                    {order.orderType === 'delivery' && (
                      <div className="flex justify-between text-[#77736D]">
                        <span>Delivery Charge</span>
                        <span className="font-mono text-[#20201E]">
                          {(order.deliveryFee || 0) > 0 ? `₹${order.deliveryFee?.toFixed(2)}` : 'Complimentary'}
                        </span>
                      </div>
                    )}
                    <div className="pt-3 border-t border-[#E2DBD0] flex justify-between font-semibold text-[21px] text-[#20201E]">
                      <span>Grand Total</span>
                      <span className="font-mono">₹{order.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Payment Status & Call Waiter */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white editorial-card flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="type-eyebrow text-[#77736D]">Payment Status</div>
                        <span
                          className={`text-[13px] font-semibold px-3 py-1 rounded-full border uppercase ${getPaymentStatusToneClass(
                            order.paymentStatus
                          )}`}
                        >
                          ● {formatPaymentStatusLabel(order.paymentStatus)}
                        </span>
                      </div>

                      <div className="text-[15px] font-medium text-[#20201E]">
                        {formatPaymentMethodLabel(order.paymentMethod)}
                      </div>

                      {isPaymentPaid(order.paymentStatus) ? (
                        <p className="text-[14px] text-[#596B45] font-medium">
                          Payment completed. Your order has been received.
                        </p>
                      ) : isOnlinePaymentMethod(order.paymentMethod) ? (
                        <p className="text-[14px] text-[#77736D]">
                          {isPaymentFailed(order.paymentStatus)
                            ? "Payment wasn't completed. Please try again or pay at the counter."
                            : 'Complete your online payment via Razorpay or switch to Pay at Counter.'}
                        </p>
                      ) : (
                        <p className="text-[14px] text-[#493528] font-medium">
                          Please pay at the counter.
                        </p>
                      )}

                      {(order.razorpayPaymentId || order.transactionRef) && (
                        <div className="text-[13px] font-mono text-[#77736D]">
                          Ref: {order.razorpayPaymentId || order.transactionRef}
                        </div>
                      )}
                    </div>

                    {!isPaymentPaid(order.paymentStatus) && order.status !== 'rejected' && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {isOnlinePaymentMethod(order.paymentMethod) && (
                          <>
                            <button
                              type="button"
                              disabled={isRetryingPayment || !posStatus.posOpen}
                              onClick={() => void handleRetryOnlinePayment(order)}
                              className="btn-editorial-primary disabled:opacity-50"
                            >
                              <CreditCard className="w-4 h-4" />
                              <span>
                                {!posStatus.posOpen
                                  ? 'Online Payments Closed'
                                  : isRetryingPayment
                                    ? 'Opening Payment...'
                                    : 'Retry Payment'}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={isRetryingPayment}
                              onClick={async () => {
                                const res = await switchOrderToCounter(order.id, order.publicToken);
                                if (res.ok) {
                                  setCheckoutError(null);
                                  showToast('Please pay at the counter.');
                                }
                              }}
                              className="btn-editorial-secondary"
                            >
                              Pay at Counter
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="bg-white editorial-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#EDE7DC] flex items-center justify-center text-[#596B45] shrink-0">
                        <Bell className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-[17px] font-semibold text-[#20201E]">
                          Table Concierge
                        </div>
                        <div className="text-[15px] text-[#77736D] mt-0.5">
                          {activeTableCall && activeTableCall.tableNumber === order.tableNumber
                            ? activeTableCall.status === 'acknowledged'
                              ? `Request acknowledged by ${activeTableCall.acknowledgedBy || 'team'} — arriving shortly`
                              : 'Waiting for Staff & Manager response…'
                            : 'Request water, cutlery, or waiter assistance'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isCallingStaff}
                      onClick={async () => {
                        setIsCallingStaff(true);
                        await requestStaffCall({
                          tableNumber: order.tableNumber,
                          customerName:
                            checkoutCustomerName || order.customerName || authUser?.name || undefined,
                          customerPhone:
                            checkoutCustomerPhone || order.customerPhone || authUser?.phone || undefined,
                          orderNumber: order.id
                        });
                        setIsCallingStaff(false);
                      }}
                      className={`btn-editorial-secondary shrink-0 ${
                        activeTableCall && activeTableCall.tableNumber === order.tableNumber
                          ? 'border-[#596B45] text-[#596B45] bg-[#596B45]/10'
                          : ''
                      }`}
                    >
                      {isCallingStaff
                        ? 'Notifying Team...'
                        : activeTableCall && activeTableCall.tableNumber === order.tableNumber
                          ? activeTableCall.status === 'acknowledged'
                            ? 'Help On The Way'
                            : 'Call Sent (Notify Again)'
                          : 'Call Staff & Manager'}
                    </button>
                  </div>
                </div>

                {/* All Rounds / Dishes Ordered at This Table */}
                {currentTableOrders.length > 0 && (
                  <div className="bg-white editorial-card space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2DBD0]">
                      <div>
                        <div className="type-eyebrow text-[#596B45]">
                          What You Ordered · Table {currentTable}
                        </div>
                        <h3 className="type-card text-[#20201E] mt-1">
                          All Rounds From Your Visit ({currentTableOrders.length})
                        </h3>
                      </div>
                      <div className="font-mono text-[17px] sm:text-[19px] font-semibold text-[#493528]">
                        Total: ₹
                        {currentTableOrders
                          .filter((o) => o.status !== 'rejected')
                          .reduce((s, o) => s + o.total, 0)
                          .toFixed(2)}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {currentTableOrders.map((round) => (
                        <div
                          key={round.id}
                          className={`p-4 rounded-xl border transition-colors ${round.id === order.id
                            ? 'bg-[#F7F4EE] border-[#596B45]'
                            : 'bg-white border-[#E2DBD0]'
                            }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold text-[14px] text-[#20201E]">
                                #{round.id}
                              </span>
                              <span className="text-[12px] uppercase font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE7DC] text-[#20201E]">
                                {round.status}
                              </span>
                            </div>
                            <span className="font-mono font-semibold text-[15px] text-[#493528]">
                              ₹{round.total.toFixed(2)}
                            </span>
                          </div>
                          <div className="text-[14px] text-[#77736D]">
                            {round.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                          </div>
                          {round.id !== order.id && (
                            <button
                              type="button"
                              onClick={() => setActiveOrderId(round.id)}
                              className="mt-2 text-[13px] font-semibold text-[#596B45] hover:underline"
                            >
                              View Status Details
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 2: ORDER HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'active', 'served', 'rejected'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setHistoryFilter(f)}
                    className={`px-5 py-3 rounded-xl text-[15px] font-medium capitalize transition-colors ${historyFilter === f
                      ? 'bg-[#596B45] text-[#F7F4EE]'
                      : 'bg-white border border-[#E2DBD0] text-[#77736D] hover:text-[#20201E]'
                      }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setActiveWorkspace('landing')}
                className="btn-editorial-dark"
              >
                <UtensilsCrossed className="w-4 h-4 text-[#B69A63]" />
                <span>Order More Dishes</span>
              </button>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="bg-white p-14 rounded-2xl border border-[#E2DBD0] text-center type-body text-[#77736D]">
                No orders found for this filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white editorial-card flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-[16px] font-semibold text-[#20201E]">
                          #{item.id}
                        </span>
                        <span className="text-[14px] bg-[#EDE7DC] text-[#20201E] px-3 py-0.5 rounded-lg font-medium">
                          {item.orderType === 'delivery'
                            ? 'Delivery'
                            : item.orderType === 'pickup'
                              ? 'Pickup'
                              : `Table ${item.tableNumber}`}
                        </span>
                        <span className="text-[13px] uppercase tracking-[0.12em] px-3 py-0.5 rounded-full bg-[#596B45]/15 text-[#596B45] font-semibold">
                          {item.status}
                        </span>
                        <span className="text-[14px] text-[#77736D]">
                          {new Date(item.createdAt).toLocaleString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                      <p className="text-[15px] text-[#77736D] truncate">
                        {item.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="font-mono type-price text-[#20201E]">
                          ₹{item.total.toFixed(2)}
                        </div>
                        <div className="text-[13px] uppercase text-[#77736D]">
                          {formatPaymentStatusLabel(item.paymentStatus)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveOrderId(item.id);
                          setActiveTab('track');
                        }}
                        className="btn-editorial-secondary"
                      >
                        Track / Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: GUEST PASS / PROFILE */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            <div className="lg:col-span-7 bg-white editorial-card">
              {!guestProfile.isSignedIn && (
                <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] mb-7 w-fit">
                  <button
                    type="button"
                    onClick={() => setAuthMode('register')}
                    className={`px-5 py-2.5 rounded-lg text-[15px] font-medium transition-colors ${authMode === 'register' ? 'bg-[#171715] text-[#F7F4EE]' : 'text-[#77736D]'
                      }`}
                  >
                    Create Guest Pass
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMode('signin')}
                    className={`px-5 py-2.5 rounded-lg text-[15px] font-medium transition-colors ${authMode === 'signin' ? 'bg-[#171715] text-[#F7F4EE]' : 'text-[#77736D]'
                      }`}
                  >
                    Quick Sign In
                  </button>
                </div>
              )}

              <div className="mb-7 space-y-2">
                <h2 className="type-section text-[#20201E]">
                  {guestProfile.isSignedIn
                    ? 'Your Dining Preferences'
                    : authMode === 'register'
                      ? 'Register Your Table Pass'
                      : 'Sign In to Your Guest Pass'}
                </h2>
                <p className="type-body text-[#77736D]">
                  Saved locally in this browser to pre-fill checkout details and dietary preferences.
                </p>
              </div>

              <form onSubmit={handleProfileSave} className="space-y-5 text-[15px]">
                <div>
                  <label htmlFor="guest-name" className="block font-semibold text-[#20201E] mb-2">
                    Full Name
                  </label>
                  <input
                    id="guest-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    placeholder="e.g. Ananya Deshmukh"
                    className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="guest-phone" className="block font-semibold text-[#20201E] mb-2">
                      Mobile Number
                    </label>
                    <input
                      id="guest-phone"
                      name="tel"
                      type="tel"
                      required
                      inputMode="tel"
                      autoComplete="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+91 98450 12345"
                      className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="guest-email" className="block font-semibold text-[#20201E] mb-2">
                      Email (For Receipts)
                    </label>
                    <input
                      id="guest-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      placeholder="guest@example.com"
                      className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                </div>

                {(authMode === 'register' || guestProfile.isSignedIn) && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label htmlFor="guest-diet" className="block font-semibold text-[#20201E] mb-2">
                          Dietary Preference
                        </label>
                        <select
                          id="guest-diet"
                          value={profileForm.dietaryPreference}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              dietaryPreference: e.target.value as 'all' | 'veg' | 'non-veg'
                            })
                          }
                          className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                        >
                          <option value="all">No Restriction</option>
                          <option value="veg">Pure Vegetarian</option>
                          <option value="non-veg">Non-Veg &amp; Grills</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="guest-mode" className="block font-semibold text-[#20201E] mb-2">
                          Preferred Service
                        </label>
                        <select
                          id="guest-mode"
                          value={profileForm.diningMode}
                          onChange={(e) =>
                            setProfileForm({
                              ...profileForm,
                              diningMode: e.target.value as 'dine-in' | 'pickup'
                            })
                          }
                          className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                        >
                          <option value="dine-in">Dine-In Table Service</option>
                          <option value="pickup">Counter Self-Pickup</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="guest-address" className="block font-semibold text-[#20201E] mb-2">
                        Saved Notes / Seating Preference (Optional)
                      </label>
                      <textarea
                        id="guest-address"
                        rows={2}
                        autoComplete="street-address"
                        value={profileForm.savedAddress}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, savedAddress: e.target.value })
                        }
                        placeholder="Preferred seating (e.g. Terrace Garden), allergies, or address notes"
                        className="w-full px-4 py-3.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                      />
                    </div>
                  </>
                )}

                <div className="pt-3 flex flex-wrap items-center gap-3.5">
                  <button type="submit" className="btn-editorial-primary">
                    {guestProfile.isSignedIn
                      ? 'Save Preferences'
                      : authMode === 'register'
                        ? 'Create Guest Pass'
                        : 'Sign In'}
                  </button>

                  {guestProfile.isSignedIn && (
                    <button
                      type="button"
                      onClick={() => {
                        signOutGuest();
                        setProfileForm({
                          name: '',
                          phone: '',
                          email: '',
                          dietaryPreference: 'all',
                          diningMode: 'dine-in',
                          savedAddress: ''
                        });
                      }}
                      className="btn-editorial-secondary hover:text-rose-700"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="bg-[#171715] text-[#F7F4EE] p-8 sm:p-10 rounded-2xl space-y-6 border border-[#B69A63]/30">
                <div className="flex items-center justify-between gap-4">
                  <BrandLogo size="sm" tone="light" />
                  <span className="text-[12px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold">
                    Guest Pass
                  </span>
                </div>
                <div className="font-display text-3xl sm:text-4xl font-medium">
                  {guestProfile.isSignedIn ? guestProfile.name || 'Valued Guest' : 'Walk-In Guest'}
                </div>
                <div className="text-[15px] text-[#B6B0A6] space-y-1.5">
                  <div>{guestProfile.phone || 'No mobile number saved'}</div>
                  <div>{guestProfile.email || 'Receipts shown on screen'}</div>
                </div>
                <div className="pt-5 border-t border-white/10 grid grid-cols-2 gap-5 text-[15px]">
                  <div>
                    <div className="text-[#A9A39A]">Orders Placed</div>
                    <div className="font-mono text-2xl font-semibold text-[#B69A63] mt-1">
                      {orders.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#A9A39A]">Diet Preference</div>
                    <div className="font-medium capitalize mt-1 text-[17px]">
                      {guestProfile.dietaryPreference}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL: 2-Minute Order Editing */}
      {order && (
        <ModalDialog
          open={isEditingModalOpen}
          onClose={() => setIsEditingModalOpen(false)}
          labelledBy="edit-order-title"
          maxWidthClass="max-w-2xl"
        >
          <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="edit-order-title" className="font-display text-3xl font-medium">
                  Modify Order #{order.id}
                </h1>
                <p className="text-[15px] text-[#B69A63] mt-1">
                  Editing window active: {remainingSeconds}s remaining
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                aria-label="Close modify dialog"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-[15px]">
              <div>
                <div className="type-eyebrow text-[#77736D] mb-3">Current Dishes</div>
                <div className="space-y-3">
                  {editingItems.map((item) => (
                    <div
                      key={item.menuItemId}
                      className="p-4 bg-white rounded-xl border border-[#E2DBD0] flex items-center justify-between gap-4"
                    >
                      <div className="truncate">
                        <div className="font-semibold text-[16px] text-[#20201E] truncate">
                          {item.name}
                        </div>
                        <div className="text-[14px] text-[#77736D] font-mono mt-0.5">
                          ₹{item.price}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2.5 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.menuItemId, -1)}
                            className="p-1 text-[#20201E] hover:text-rose-700"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="font-mono font-semibold px-1">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleQtyChange(item.menuItemId, 1)}
                            className="p-1 text-[#20201E] hover:text-[#596B45]"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="font-mono font-semibold text-[17px] text-[#20201E] w-20 text-right">
                          ₹{item.price * item.quantity}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="type-eyebrow text-[#77736D] mb-3">Add Extra Dishes</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-52 overflow-y-auto">
                  {menuItems
                    .filter((m) => m.isAvailable)
                    .slice(0, 6)
                    .map((m) => {
                      const alreadyIn = editingItems.find((i) => i.menuItemId === m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleAddNewItem(m)}
                          className="p-3.5 rounded-xl bg-white border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-2 transition-colors"
                        >
                          <div className="truncate">
                            <div className="font-semibold text-[15px] text-[#20201E] truncate">
                              {m.name}
                            </div>
                            <div className="text-[#77736D] font-mono text-[14px]">₹{m.price}</div>
                          </div>
                          <span className="text-[13px] bg-[#596B45] text-[#F7F4EE] px-3 py-1 rounded-lg font-semibold shrink-0">
                            {alreadyIn ? '+1' : '+ Add'}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>

              <div>
                <label htmlFor="edit-kitchen-notes" className="block font-semibold text-[#20201E] mb-2">
                  Kitchen Instructions
                </label>
                <input
                  id="edit-kitchen-notes"
                  type="text"
                  value={editingNotes}
                  onChange={(e) => setEditingNotes(e.target.value)}
                  placeholder="Extra napkins, mint chutney, less spice..."
                  className="w-full px-4 py-3.5 bg-white border border-[#E2DBD0] rounded-xl focus:border-[#596B45] focus:outline-none"
                />
              </div>

              {isPaymentPaid(order.paymentStatus) && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <strong>Payment Adjustment:</strong> You previously paid ₹{order.total.toFixed(2)}. Differences are reconciled automatically on your table bill.
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t border-[#E2DBD0] flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setIsEditingModalOpen(false)}
                className="btn-editorial-secondary"
              >
                Discard
              </button>
              <button type="button" onClick={handleSaveEdits} className="btn-editorial-primary">
                Confirm &amp; Update Ticket
              </button>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* 2-Minute Order Cancellation Confirmation Dialog */}
      {cancelConfirmOrder && (
        <ModalDialog
          open={Boolean(cancelConfirmOrder)}
          onClose={() => {
            if (!isCancellingOrder) setCancelConfirmOrder(null);
          }}
          labelledBy="cancel-order-modal-title"
          maxWidthClass="max-w-md"
        >
          <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden">
            <div className="p-5 sm:p-6 bg-[#171715] text-[#F7F4EE] flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#B69A63] font-semibold">
                  2-Minute Cancellation
                </div>
                <h2 id="cancel-order-modal-title" className="font-display text-2xl font-medium mt-0.5">
                  Cancel Order #{cancelConfirmOrder.id}?
                </h2>
              </div>
              <button
                type="button"
                disabled={isCancellingOrder}
                onClick={() => setCancelConfirmOrder(null)}
                aria-label="Close cancellation confirmation"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-40"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-[14px]">
              <div className="p-3.5 rounded-xl bg-white border border-[#E2DBD0] space-y-2">
                <div className="flex justify-between font-semibold text-[#20201E]">
                  <span>Table {cancelConfirmOrder.tableNumber}</span>
                  <span className="font-mono text-[#493528]">
                    ₹{cancelConfirmOrder.total.toFixed(2)}
                  </span>
                </div>
                <div className="text-[13px] text-[#77736D]">
                  {cancelConfirmOrder.items.map((i) => `${i.quantity}× ${i.name}`).join(' · ')}
                </div>
              </div>

              {isPaymentPaid(cancelConfirmOrder.paymentStatus) ? (
                <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[13px]">
                  Your verified online payment will be processed or marked for refund automatically—no duplicate charge will be made.
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#EDE7DC] border border-[#E2DBD0] text-[#493528] text-[13px]">
                  No payment is required for this order once cancelled.
                </div>
              )}

              <div>
                <label
                  htmlFor="cancel-order-reason"
                  className="block text-[13px] font-semibold text-[#20201E] mb-1.5"
                >
                  Reason (Optional)
                </label>
                <input
                  id="cancel-order-reason"
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Ordered by mistake, changing selection..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                />
              </div>

              {cancelError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[13px] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{cancelError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isCancellingOrder}
                  onClick={() => setCancelConfirmOrder(null)}
                  className="btn-editorial-secondary w-full sm:w-auto"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  disabled={isCancellingOrder || getOrderRemainingSeconds(cancelConfirmOrder) <= 0}
                  onClick={() => void handleConfirmCancellation()}
                  className="px-5 py-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-semibold text-[14px] transition-colors disabled:opacity-50 w-full sm:w-auto"
                >
                  {isCancellingOrder ? 'Cancelling...' : 'Yes, Cancel Order'}
                </button>
              </div>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
