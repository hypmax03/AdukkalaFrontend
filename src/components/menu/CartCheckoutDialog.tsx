import React, { useState } from 'react';
import type { CartItem, MenuItem, TableInfo, GuestProfile } from '../../types';
import { formatTableLabel } from '../../utils/tableDisplay';
import { ModalDialog } from '../common/ModalDialog';
import { ThemedSelect } from '../common/ThemedSelect';
import { BrandLogo } from '../common/BrandLogo';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  UtensilsCrossed,
  AlertCircle
} from 'lucide-react';
import { PaymentMethodSelector } from './PaymentMethodSelector';
import { useDemo } from '../../context/DemoContext';

interface CartCheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  currentTable: string;
  tables: TableInfo[];
  onChangeTable: (tableId: string) => void;
  onAddItem: (item: MenuItem, qty?: number) => void;
  onUpdateQty: (itemId: string, qty: number) => void;
  onRemoveItem: (itemId: string) => void;
  cartTotal: number;
  cartTax: number;
  cartGrandTotal: number;
  guestProfile?: GuestProfile;
  menuItems?: MenuItem[];
  onSubmitOrder: (payload: {
    paymentMethod: 'PAY_AT_COUNTER' | 'RAZORPAY';
    orderType?: 'dine-in';
    tableNumber?: string;
    customerName?: string;
    customerPhone?: string;
    specialInstructions?: string;
    idempotencyKey?: string;
  }) => Promise<{ ok: boolean; error?: string; pendingOrderId?: string; pendingOrderToken?: string }>;
  onSwitchPendingToCounter?: (orderId: string, token?: string) => Promise<{ ok: boolean; error?: string }>;
  isSubmitting: boolean;
}

const QUICK_INSTRUCTION_CHIPS = [
  'Less spicy',
  'No onion',
  'No garlic',
  'Medium spice',
  'Serve hot together'
];

export const CartCheckoutDialog: React.FC<CartCheckoutDialogProps> = ({
  open,
  onClose,
  cart,
  currentTable,
  tables,
  onChangeTable,
  onAddItem,
  onUpdateQty,
  onRemoveItem,
  cartTotal,
  cartTax,
  cartGrandTotal,
  guestProfile,
  menuItems,
  onSubmitOrder,
  onSwitchPendingToCounter,
  isSubmitting
}) => {
  const { posStatus } = useDemo();
  const isPosClosed = !posStatus.posOpen;
  const [customerName, setCustomerName] = useState(guestProfile?.name || '');
  const [customerPhone, setCustomerPhone] = useState(guestProfile?.phone || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'PAY_AT_COUNTER' | 'RAZORPAY'>(
    'PAY_AT_COUNTER'
  );
  const [pendingRetryOrder, setPendingRetryOrder] = useState<{ id: string; token?: string } | null>(
    null
  );
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionKey] = useState(
    () => `sub_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
  );

  const activeTableInfo = tables.find((t) => t.id === currentTable);
  const tableLabel = formatTableLabel(currentTable);
  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const liveCatalogMap = menuItems ? new Map(menuItems.map((m) => [m.id, m])) : null;
  const isItemOutOfStock = (menuItem: MenuItem) => {
    const live = liveCatalogMap ? liveCatalogMap.get(menuItem.id) : menuItem;
    return !live || !live.isAvailable;
  };
  const hasOutOfStockItem = cart.some((ci) => isItemOutOfStock(ci.menuItem));

  const appendInstructionChip = (chip: string) => {
    setSpecialInstructions((prev) => {
      if (prev.toLowerCase().includes(chip.toLowerCase())) return prev;
      return prev.trim() ? `${prev.trim()}, ${chip}` : chip;
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPosClosed) {
      setSubmitError('Restaurant ordering is currently closed. Please check back later.');
      return;
    }
    if (isSubmitting || cart.length === 0) return;
    if (hasOutOfStockItem) {
      setSubmitError('One or more dishes in your cart are Out of Stock. Please remove them to continue.');
      return;
    }
    setSubmitError(null);

    if (selectedPaymentMethod === 'PAY_AT_COUNTER' && pendingRetryOrder && onSwitchPendingToCounter) {
      const switched = await onSwitchPendingToCounter(
        pendingRetryOrder.id,
        pendingRetryOrder.token
      );
      if (!switched.ok) {
        setSubmitError(switched.error || 'Could not update payment method.');
      }
      return;
    }

    const res = await onSubmitOrder({
      paymentMethod: selectedPaymentMethod,
      orderType: 'dine-in',
      tableNumber: currentTable,
      customerName: customerName.trim() || undefined,
      customerPhone: customerPhone.trim() || undefined,
      specialInstructions: specialInstructions.trim() || undefined,
      idempotencyKey: submissionKey
    });

    if (!res.ok) {
      if (res.pendingOrderId) {
        setPendingRetryOrder({ id: res.pendingOrderId, token: res.pendingOrderToken });
      }
      setSubmitError(res.error || 'Could not place order. Please verify table and items.');
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy="table-order-title"
      maxWidthClass="max-w-2xl"
    >
      <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="p-5 sm:p-7 bg-[#20201E] text-[#F7F4EE] flex items-center justify-between gap-4">
          <div className="space-y-2">
            <BrandLogo tone="light" size="sm" />
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <h1 id="table-order-title" className="font-display text-2xl sm:text-3xl font-medium">
                {tableLabel ? `${tableLabel} Order` : 'Your Table Order'}
              </h1>
              <span className="px-3 py-1 rounded-full bg-[#B69A63] text-[#20201E] text-[12px] sm:text-[13px] font-semibold">
                {activeTableInfo ? activeTableInfo.section : 'Dine-In Kitchen Ticket'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close table order summary"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F7F4EE] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePlaceOrder} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 sm:p-7 overflow-y-auto space-y-5 flex-1">
            {/* Table Confirmation Bar */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-white border border-[#E2DBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-[11px] uppercase tracking-[0.14em] text-[#596B45] font-semibold">
                  Serving Directly To
                </div>
                <div className="text-[15px] sm:text-[17px] font-semibold text-[#20201E]">
                  {tableLabel ? `${tableLabel} · No login required` : 'Select a table to place your order'}
                </div>
              </div>

              <ThemedSelect
                ariaLabel="Confirm dining table"
                value={currentTable}
                onChange={onChangeTable}
                placeholder="Select Table..."
                menuMinWidth={240}
                triggerClassName="font-mono font-semibold"
                className="min-w-[190px]"
                options={[
                  { value: '', label: 'Select Table...' },
                  ...tables
                    .filter((t) => t.isActive)
                    .map((t) => ({
                      value: t.id,
                      label: `${formatTableLabel(t.id)} · ${t.section}`
                    }))
                ]}
              />
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-10 px-4 bg-white rounded-2xl border border-[#E2DBD0] space-y-3">
                <UtensilsCrossed className="w-11 h-11 text-[#B69A63] mx-auto opacity-75" />
                <div className="font-display text-2xl text-[#20201E]">Your Table Order Is Empty</div>
                <p className="text-[14px] text-[#77736D] max-w-sm mx-auto">
                  Select dishes from our Kerala menu and tap <strong>Add to Order</strong> to send freshly cooked dishes straight to {tableLabel || 'your table'}.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-editorial-primary mt-2"
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {cart.map(({ menuItem, quantity, notes }) => {
                    const outOfStock = isItemOutOfStock(menuItem);
                    return (
                    <div
                      key={menuItem.id}
                      className={`p-3.5 sm:p-4 bg-white rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                        outOfStock ? 'border-rose-300 bg-rose-50/40' : 'border-[#E2DBD0]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={menuItem.image}
                          alt={menuItem.name}
                          width={800}
                          height={600}
                          className={`w-16 h-16 rounded-xl object-cover shrink-0 bg-[#EDE7DC] ${
                            outOfStock ? 'grayscale opacity-70' : ''
                          }`}
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                menuItem.isVeg ? 'bg-[#596B45]' : 'bg-rose-700'
                              }`}
                            />
                            <div className="text-[15px] sm:text-[17px] font-semibold text-[#20201E] truncate">
                              {menuItem.name}
                            </div>
                            {outOfStock && (
                              <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                                Out of Stock
                              </span>
                            )}
                          </div>
                          <div className="text-[13px] sm:text-[14px] text-[#77736D] font-mono">
                            ₹{menuItem.price} each
                          </div>
                          {notes && (
                            <div className="text-[12px] sm:text-[13px] text-[#596B45] truncate">
                              {notes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="flex items-center gap-2 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-2.5 py-1.5">
                          <button
                            type="button"
                            disabled={quantity <= 1 || outOfStock}
                            onClick={() => onUpdateQty(menuItem.id, quantity - 1)}
                            aria-label={`Decrease ${menuItem.name}`}
                            className="p-1 text-[#20201E] hover:text-[#493528] disabled:opacity-35 disabled:cursor-not-allowed"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-[15px] font-mono font-semibold w-5 text-center">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            disabled={outOfStock}
                            onClick={() => onAddItem(menuItem, 1)}
                            aria-label={`Increase ${menuItem.name}`}
                            className="p-1 text-[#20201E] hover:text-[#596B45] disabled:opacity-35"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="text-[16px] sm:text-[18px] font-mono font-semibold text-[#493528] w-20 text-right">
                          ₹{menuItem.price * quantity}
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(menuItem.id)}
                          aria-label={`Remove ${menuItem.name}`}
                          className="p-2 text-[#77736D] hover:text-rose-700 transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>

                {/* Guest Name & Contact Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="table-order-name"
                      className="block font-semibold text-[#20201E] text-[13px] mb-1"
                    >
                      Guest Name (Optional)
                    </label>
                    <input
                      id="table-order-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Arun"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="table-order-phone"
                      className="block font-semibold text-[#20201E] text-[13px] mb-1"
                    >
                      Contact Number (Optional)
                    </label>
                    <input
                      id="table-order-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Optional Special Instructions */}
                <div className="space-y-2.5">
                  <label
                    htmlFor="table-order-instructions"
                    className="block font-semibold text-[#20201E] text-[14px]"
                  >
                    Kitchen Instructions (Optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_INSTRUCTION_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => appendInstructionChip(chip)}
                        className="px-3 py-1 rounded-full bg-white border border-[#E2DBD0] hover:border-[#596B45] text-[12px] sm:text-[13px] font-medium text-[#20201E] transition-colors"
                      >
                        + {chip}
                      </button>
                    ))}
                  </div>
                  <textarea
                    id="table-order-instructions"
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="e.g. Less spicy, No onion, serve chaya after meals..."
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E2DBD0] rounded-xl text-[14px] focus:border-[#596B45] focus:outline-none"
                  />
                </div>

                {/* Order Total Summary */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#E2DBD0] space-y-2 text-[14px] sm:text-[15px]">
                  <div className="flex justify-between text-[#77736D]">
                    <span>
                      Subtotal ({totalCount} {totalCount === 1 ? 'dish' : 'dishes'})
                    </span>
                    <span className="font-mono text-[#20201E]">₹{cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[#77736D]">
                    <span>GST (5%)</span>
                    <span className="font-mono text-[#20201E]">₹{cartTax.toFixed(2)}</span>
                  </div>
                  <div className="pt-2.5 border-t border-[#E2DBD0] flex justify-between font-semibold text-[18px] sm:text-[20px] text-[#20201E]">
                    <span>Total Amount{currentTable ? ` · Table ${currentTable}` : ''}</span>
                    <span className="font-mono text-[#493528]">₹{cartGrandTotal.toFixed(2)}</span>
                  </div>
                </div>

                {/* Payment Method Selection (below summary, before final action) */}
                <PaymentMethodSelector
                  selectedMethod={selectedPaymentMethod}
                  onChange={(method) => {
                    setSelectedPaymentMethod(method);
                    setSubmitError(null);
                  }}
                  totalAmount={cartGrandTotal}
                  tableNumber={currentTable}
                />
              </>
            )}
          </div>

          {isPosClosed && (
            <div
              role="status"
              className="mx-4 sm:mx-5 mb-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center gap-2.5 text-[13px] sm:text-[14px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Restaurant ordering is currently closed. Please check back later.</span>
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="mx-4 sm:mx-5 mb-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3 text-[13px] sm:text-[14px]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
              {pendingRetryOrder && onSwitchPendingToCounter && selectedPaymentMethod === 'RAZORPAY' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPaymentMethod('PAY_AT_COUNTER');
                    setSubmitError(null);
                  }}
                  className="text-[12px] font-semibold underline whitespace-nowrap shrink-0 text-[#493528]"
                >
                  Pay at Counter Instead
                </button>
              )}
            </div>
          )}

          <div className="p-4 sm:p-5 bg-white border-t border-[#E2DBD0] flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={onClose} className="btn-editorial-secondary">
              Add More Dishes
            </button>
            <button
              type="submit"
              disabled={isSubmitting || cart.length === 0 || hasOutOfStockItem || isPosClosed}
              className="btn-editorial-primary flex-1 disabled:opacity-40"
            >
              <span>
                {isPosClosed
                  ? 'Ordering Closed'
                  : isSubmitting
                    ? selectedPaymentMethod === 'RAZORPAY'
                      ? 'Opening Payment...'
                      : 'Placing Order...'
                    : selectedPaymentMethod === 'RAZORPAY'
                      ? `Pay Online · ₹${cartGrandTotal.toFixed(2)}`
                      : `Place Order · ₹${cartGrandTotal.toFixed(2)}`}
              </span>
              {!isSubmitting && !isPosClosed && <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
};

export const TableOrderDialog = CartCheckoutDialog;
