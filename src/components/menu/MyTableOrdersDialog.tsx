import React from 'react';
import type { Order } from '../../types';
import { formatTableLabel } from '../../utils/tableDisplay';
import { ModalDialog } from '../common/ModalDialog';
import { BrandLogo } from '../common/BrandLogo';
import { X, ClipboardList, ArrowRight, UtensilsCrossed, Clock } from 'lucide-react';

interface MyTableOrdersDialogProps {
  open: boolean;
  onClose: () => void;
  currentTable: string;
  tableOrders: Order[];
  onTrackOrder: (orderId: string) => void;
}

const STATUS_STYLE: Record<Order['status'], string> = {
  pending: 'bg-blue-50 text-blue-900 border-blue-200',
  accepted: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  preparing: 'bg-amber-50 text-amber-900 border-amber-200',
  ready: 'bg-[#596B45]/15 text-[#596B45] border-[#596B45]/30',
  served: 'bg-[#EDE7DC] text-[#77736D] border-[#E2DBD0]',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-rose-50 text-rose-800 border-rose-200'
};

export const MyTableOrdersDialog: React.FC<MyTableOrdersDialogProps> = ({
  open,
  onClose,
  currentTable,
  tableOrders,
  onTrackOrder
}) => {
  const tableLabel = formatTableLabel(currentTable);
  const visibleTableOrders = tableOrders.filter((o) => o.status !== 'CANCELLED');
  const activeOrders = visibleTableOrders.filter((o) => o.status !== 'rejected');
  const combinedTotal = activeOrders.reduce((sum, o) => sum + o.total, 0);
  const totalDishes = activeOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, it) => s + it.quantity, 0),
    0
  );

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      labelledBy="my-ordered-title"
      maxWidthClass="max-w-2xl"
    >
      <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        <div className="p-5 sm:p-6 bg-[#20201E] text-[#F7F4EE] flex items-center justify-between gap-4">
          <div className="space-y-1.5">
            <BrandLogo tone="light" size="sm" />
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <h1 id="my-ordered-title" className="font-display text-2xl sm:text-3xl font-medium">
                What You Ordered{tableLabel ? ` · ${tableLabel}` : ''}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close my orders"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#F7F4EE] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-7 overflow-y-auto space-y-4 flex-1">
          {visibleTableOrders.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <ClipboardList className="w-11 h-11 text-[#B69A63] mx-auto opacity-70" />
              <div className="font-display text-2xl text-[#20201E]">
                No orders placed yet{tableLabel ? ` for ${tableLabel}` : ''}
              </div>
              <p className="text-[14px] text-[#77736D] max-w-sm mx-auto">
                Tap <strong>Add to Order</strong> on any Kerala dish and click <strong>View Order</strong> to send your order to the kitchen.
              </p>
            </div>
          ) : (
            <>
              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#596B45] font-semibold">
                    {tableLabel ? `${tableLabel} Summary` : 'Visit Summary'}
                  </div>
                  <div className="text-[14px] sm:text-[15px] text-[#20201E] font-medium mt-0.5">
                    {activeOrders.length} active {activeOrders.length === 1 ? 'round' : 'rounds'} · {totalDishes} dishes ordered
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#77736D]">
                    Visit Total
                  </div>
                  <div className="font-mono text-[18px] sm:text-[21px] font-semibold text-[#493528]">
                    ₹{combinedTotal.toFixed(2)}
                  </div>
                </div>
              </div>

              {visibleTableOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 sm:p-5 bg-white rounded-2xl border border-[#E2DBD0] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2DBD0]/80">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-[15px] text-[#20201E]">
                        #{ord.id}
                      </span>
                      <span
                        className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${
                          STATUS_STYLE[ord.status]
                        }`}
                      >
                        {ord.status}
                      </span>
                    </div>
                    <span className="text-[12px] text-[#77736D] inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {new Date(ord.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[14px] sm:text-[15px]">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              it.isVeg ? 'bg-[#596B45]' : 'bg-rose-700'
                            }`}
                          />
                          <span className="text-[#20201E] font-medium truncate">{it.name}</span>
                          <span className="font-mono text-[#77736D] shrink-0">× {it.quantity}</span>
                        </div>
                        <span className="font-mono font-semibold text-[#20201E] shrink-0">
                          ₹{(it.price * it.quantity).toFixed(0)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {ord.specialInstructions && (
                    <div className="text-[13px] text-[#493528] bg-[#EDE7DC]/70 px-3 py-2 rounded-lg">
                      <strong>Instructions:</strong> {ord.specialInstructions}
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-[#E2DBD0]/80 flex items-center justify-between gap-3">
                    <div className="font-mono font-semibold text-[15px] sm:text-[16px] text-[#493528]">
                      Total: ₹{ord.total.toFixed(2)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(ord.id)}
                      className="text-[13px] sm:text-[14px] font-semibold text-[#596B45] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Live Status</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="p-4 sm:p-5 bg-white border-t border-[#E2DBD0] flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-editorial-primary w-full sm:w-auto">
            <UtensilsCrossed className="w-4 h-4" />
            <span>Back to Menu</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
};
