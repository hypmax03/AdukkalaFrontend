import React, { useState, useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Order, MenuItem } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import { BrandLogo } from '../common/BrandLogo';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  Edit3,
  XCircle,
  Plus,
  Minus,
  CreditCard,
  Bell,
  RotateCcw,
  ShieldAlert,
  Zap,
  Receipt,
  User,
  LogOut,
  History,
  UtensilsCrossed
} from 'lucide-react';

export const OrderTracking: React.FC = () => {
  const {
    currentTable,
    orders,
    myOrders,
    authUser,
    activeOrderId,
    setActiveOrderId,
    menuItems,
    updateExistingOrder,
    cancelOrder,
    expireOrderTimer,
    resetOrderTimer,
    getOrderRemainingSeconds,
    updatePaymentStatus,
    guestProfile,
    updateGuestProfile,
    signOutGuest,
    showToast,
    setActiveWorkspace
  } = useDemo();

  const [activeTab, setActiveTab] = useState<'track' | 'history' | 'profile'>('track');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'served' | 'rejected'>('all');

  const currentTableOrders = orders.filter((o) => o.tableNumber === currentTable);
  const allVisibleOrders = authUser?.role === 'customer'
    ? Array.from(
        new Map([...myOrders, ...orders].map((o) => [o.id, o])).values()
      ).sort((a, b) => b.createdAt - a.createdAt)
    : orders;
  const order: Order | undefined =
    allVisibleOrders.find((o) => o.id === activeOrderId) || currentTableOrders[0] || allVisibleOrders[0];

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [isEditingModalOpen, setIsEditingModalOpen] = useState<boolean>(false);
  const [editingItems, setEditingItems] = useState<
    { menuItemId: string; name: string; price: number; quantity: number; isVeg: boolean }[]
  >([]);
  const [editingNotes, setEditingNotes] = useState<string>('');
  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false);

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
      const remaining = getOrderRemainingSeconds(order);
      setRemainingSeconds(remaining);
      if (remaining === 0 && !order.editingLocked) {
        expireOrderTimer(order.id);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [order, getOrderRemainingSeconds, expireOrderTimer]);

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

  const historySource = authUser?.role === 'customer' ? myOrders : orders;
  const filteredHistory = historySource.filter((o) => {
    if (historyFilter === 'active') return o.status !== 'served' && o.status !== 'rejected';
    if (historyFilter === 'served') return o.status === 'served';
    if (historyFilter === 'rejected') return o.status === 'rejected';
    return true;
  });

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

  const isExpired = !order || remainingSeconds <= 0 || order.editingLocked || order.status === 'rejected';
  const progressPercent = Math.max(0, Math.min(100, (remainingSeconds / 120) * 100));

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#20201E] py-12 sm:py-16 lg:py-20">
      <div className="editorial-container space-y-10">
        {/* Top Page Title & Concierge Sub-Navigation */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2DBD0] pb-8">
          <div className="space-y-3">
            <BrandLogo size="sm" tone="dark" />
            <div className="type-eyebrow text-[#596B45]">ADUKKALA Guest Concierge</div>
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
              <span>History ({orders.length})</span>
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

        {/* TAB 1: LIVE ORDER TRACKING & CONFIRMATION */}
        {activeTab === 'track' && (
          <>
            {!order ? (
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
            ) : (
              <div className="space-y-8">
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
                    {orders.length > 1 && (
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
                          {orders.map((o) => (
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
                              onClick={() => {
                                if (window.confirm('Cancel this entire order?')) {
                                  cancelOrder(order.id);
                                }
                              }}
                              className="px-6 py-4 rounded-[10px] bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 border border-rose-500/35 font-medium text-[15px] transition-colors"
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

                      <div className="ml-auto">
                        {!isExpired ? (
                          <button
                            type="button"
                            onClick={() => expireOrderTimer(order.id)}
                            className="px-4 py-2.5 rounded-xl bg-[#B69A63]/15 hover:bg-[#B69A63]/25 text-[#E8D7B4] border border-[#B69A63]/35 text-[14px] font-medium flex items-center gap-2 transition-colors"
                          >
                            <Zap className="w-4 h-4 text-[#B69A63]" />
                            <span>Simulate Expiration</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => resetOrderTimer(order.id)}
                            className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#F7F4EE] text-[#20201E] border border-[#E2DBD0] text-[14px] font-medium flex items-center gap-2 transition-colors"
                          >
                            <RotateCcw className="w-4 h-4" />
                            <span>Reset 2m Timer</span>
                          </button>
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
                  <div className="bg-white editorial-card flex flex-col justify-between gap-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-2">
                        <div className="type-eyebrow text-[#77736D]">Payment Status</div>
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`text-[13px] font-semibold px-3 py-1 rounded-full uppercase ${order.paymentStatus === 'paid'
                              ? 'bg-[#596B45]/15 text-[#596B45]'
                              : order.paymentStatus === 'failed'
                                ? 'bg-rose-100 text-rose-800'
                                : order.paymentStatus === 'refunded'
                                  ? 'bg-purple-100 text-purple-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                          >
                            ● {order.paymentStatus}
                          </span>
                          <span className="text-[15px] text-[#77736D]">
                            {order.paymentMethod?.toUpperCase() || 'COUNTER'}
                          </span>
                        </div>
                        {order.transactionRef && (
                          <div className="text-[14px] font-mono text-[#77736D]">
                            Ref: {order.transactionRef}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setPaymentModalOpen(true)}
                        className="btn-editorial-dark shrink-0"
                      >
                        <CreditCard className="w-4 h-4 text-[#B69A63]" />
                        <span>Settle</span>
                      </button>
                    </div>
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
                          Request water, cutlery, or waiter assistance
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showToast(
                          `Waiter notified for Table ${order.tableNumber}. Service arriving shortly.`
                        )
                      }
                      className="btn-editorial-secondary shrink-0"
                    >
                      Call Waiter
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
            )}
          </>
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
                          {item.paymentStatus}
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

              {order.paymentStatus === 'paid' && (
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

      {/* MODAL: Payment Simulator */}
      {order && (
        <ModalDialog
          open={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          labelledBy="payment-sim-title"
          maxWidthClass="max-w-lg"
        >
          <div className="bg-white rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden">
            <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="payment-sim-title" className="font-display text-3xl font-medium">
                  Payment Settlement
                </h1>
                <p className="text-[15px] text-[#A9A39A] mt-0.5">
                  Simulated gateway for Order #{order.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentModalOpen(false)}
                aria-label="Close payment dialog"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-5 text-[15px]">
              <div className="p-5 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] flex justify-between items-center">
                <span className="text-[#77736D]">Table {order.tableNumber} Amount</span>
                <span className="text-[22px] font-mono font-semibold text-[#20201E]">
                  ₹{order.total.toFixed(2)}
                </span>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(order.id, 'paid', 'upi');
                    setPaymentModalOpen(false);
                  }}
                  className="w-full p-4 rounded-xl border border-[#596B45]/40 bg-[#596B45]/10 hover:bg-[#596B45]/15 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#20201E]">Pay via Instant UPI (Simulated)</div>
                    <div className="text-[14px] text-[#77736D]">GPay, PhonePe, Paytm QR</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#596B45]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(order.id, 'paid', 'card');
                    setPaymentModalOpen(false);
                  }}
                  className="w-full p-4 rounded-xl border border-[#E2DBD0] bg-[#F7F4EE] hover:bg-[#EDE7DC] text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#20201E]">Card Terminal Payment (Simulated)</div>
                    <div className="text-[14px] text-[#77736D]">Contactless Visa / Mastercard</div>
                  </div>
                  <CreditCard className="w-5 h-5 text-[#20201E]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(order.id, 'failed');
                    setPaymentModalOpen(false);
                  }}
                  className="w-full p-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-rose-900">Simulate Payment Failure</div>
                    <div className="text-[14px] text-rose-700">Gateway timeout / decline</div>
                  </div>
                  <AlertCircle className="w-5 h-5 text-rose-700" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(order.id, 'refunded');
                    setPaymentModalOpen(false);
                  }}
                  className="w-full p-4 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-purple-900">Simulate Refund Issued</div>
                    <div className="text-[14px] text-purple-700">Return funds to guest account</div>
                  </div>
                  <RotateCcw className="w-5 h-5 text-purple-700" />
                </button>
              </div>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
