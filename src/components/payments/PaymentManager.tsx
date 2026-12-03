import React, { useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Order, PaymentStatus } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Banknote
} from 'lucide-react';

interface PaymentManagerProps {
  embedded?: boolean;
}

export const PaymentManager: React.FC<PaymentManagerProps> = ({ embedded = false }) => {
  const { orders, updatePaymentStatus } = useDemo();

  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [simulatorModalOrder, setSimulatorModalOrder] = useState<Order | null>(null);

  const filteredOrders = orders.filter((order) => {
    if (statusFilter !== 'all' && order.paymentStatus !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchId = order.id.toLowerCase().includes(q);
      const matchTable = `table ${order.tableNumber}`.toLowerCase().includes(q);
      const matchGuest = order.customerName?.toLowerCase().includes(q);
      const matchTxn = order.transactionRef?.toLowerCase().includes(q);
      if (!matchId && !matchTable && !matchGuest && !matchTxn) return false;
    }
    return true;
  });

  const totalPaid = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((a, b) => a + b.total, 0);
  const totalUnpaid = orders
    .filter((o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending')
    .reduce((a, b) => a + b.total, 0);
  const totalRefunded = orders
    .filter((o) => o.paymentStatus === 'refunded')
    .reduce((a, b) => a + b.total, 0);

  const getStatusBadge = (st: PaymentStatus) => {
    switch (st) {
      case 'paid':
        return 'bg-[#596B45]/15 text-[#596B45] border-[#596B45]/30';
      case 'unpaid':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'pending':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'failed':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'refunded':
        return 'bg-purple-100 text-purple-800 border-purple-200';
    }
  };

  return (
    <div className={embedded ? 'space-y-8' : 'min-h-screen bg-[#F7F4EE] text-[#20201E] py-12 sm:py-16'}>
      <div className={embedded ? 'space-y-8' : 'editorial-container space-y-8'}>
        {!embedded ? (
          <div className="bg-[#171715] text-[#F7F4EE] p-7 sm:p-10 rounded-2xl border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#B69A63]" />
                <span className="type-eyebrow text-[#B69A63]">
                  Financial Operations &amp; Ledger
                </span>
              </div>
              <h1 className="type-section text-[#F7F4EE]">Payment Management</h1>
              <p className="text-[16px] text-[#B6B0A6]">
                Reconcile table bills, instant UPI payments, card settlements, and refunds.
              </p>
            </div>
            <span className="text-[14px] bg-white/10 text-[#E2DBD0] px-4 py-2.5 rounded-xl border border-white/15 font-medium self-start md:self-auto">
              Simulated Gateway Sandbox
            </span>
          </div>
        ) : (
          <div className="space-y-1.5">
            <h1 className="type-section text-[#20201E]">Payments &amp; Settlement Ledger</h1>
            <p className="type-body text-[#77736D]">
              Reconcile guest bills, counter settlements, and simulated refunds.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="editorial-card bg-white">
            <div className="text-[15px] font-medium text-[#77736D]">Settled Payments</div>
            <div className="text-3xl font-mono font-semibold text-[#20201E] mt-2">
              ₹{totalPaid.toFixed(2)}
            </div>
            <div className="text-[14px] text-[#596B45] font-medium mt-1.5">
              {orders.filter((o) => o.paymentStatus === 'paid').length} transactions confirmed
            </div>
          </div>

          <div className="editorial-card bg-white">
            <div className="text-[15px] font-medium text-[#77736D]">Outstanding / In-Dining</div>
            <div className="text-3xl font-mono font-semibold text-amber-700 mt-2">
              ₹{totalUnpaid.toFixed(2)}
            </div>
            <div className="text-[14px] text-amber-800 font-medium mt-1.5">
              {orders.filter((o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending').length} tables pending
            </div>
          </div>

          <div className="editorial-card bg-white">
            <div className="text-[15px] font-medium text-[#77736D]">Refunds Processed</div>
            <div className="text-3xl font-mono font-semibold text-purple-800 mt-2">
              ₹{totalRefunded.toFixed(2)}
            </div>
            <div className="text-[14px] text-purple-700 font-medium mt-1.5">
              {orders.filter((o) => o.paymentStatus === 'refunded').length} refunds logged
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6 bg-white rounded-2xl border border-[#E2DBD0] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {(['all', 'paid', 'unpaid', 'pending', 'failed', 'refunded'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-4 py-2.5 rounded-xl text-[15px] font-medium whitespace-nowrap transition-colors ${
                  statusFilter === st
                    ? 'bg-[#171715] text-[#F7F4EE]'
                    : 'bg-[#F7F4EE] text-[#77736D] hover:text-[#20201E]'
                }`}
              >
                {st === 'all' ? 'All Transactions' : st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          <div className="w-full lg:w-80 relative">
            <Search className="w-4 h-4 text-[#77736D] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Order ID, Table, Guest..."
              aria-label="Search payment transactions"
              className="w-full pl-11 pr-4 py-3 bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl text-[15px] focus:border-[#596B45] focus:outline-none"
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden p-4 sm:p-0">
          <div
            tabIndex={0}
            role="region"
            aria-label="Payment transactions"
            className="responsive-table-wrapper stack-on-narrow"
          >
            <table className="w-full text-left text-[15px]">
              <thead className="bg-[#EDE7DC]/70 text-[#77736D] uppercase tracking-wider text-[13px]">
                <tr>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Order</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Table</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Guest</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Amount</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Method</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Reference</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0]">Status</th>
                  <th className="px-6 py-4 border-b border-[#E2DBD0] text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DBD0]/60">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-14 text-center text-[#77736D]">
                      No transactions match your query.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F7F4EE]/60 transition-colors">
                      <th data-label="Order" className="px-6 py-4 font-mono font-semibold text-[#20201E]">
                        #{order.id}
                      </th>
                      <td data-label="Table" className="px-6 py-4 font-semibold text-[#20201E]">
                        Table {order.tableNumber}
                      </td>
                      <td data-label="Guest" className="px-6 py-4 text-[#77736D]">
                        {order.customerName || 'Walk-In Guest'}
                      </td>
                      <td data-label="Amount" className="px-6 py-4 font-mono font-semibold text-[#20201E]">
                        ₹{order.total.toFixed(2)}
                      </td>
                      <td data-label="Method" className="px-6 py-4 uppercase text-[#77736D] font-medium">
                        {order.paymentMethod || 'COUNTER'}
                      </td>
                      <td data-label="Reference" className="px-6 py-4 font-mono text-[14px] text-[#77736D]">
                        {order.transactionRef || '—'}
                      </td>
                      <td data-label="Status" className="px-6 py-4">
                        <span
                          className={`text-[13px] font-semibold px-3 py-1 rounded-full border uppercase ${getStatusBadge(
                            order.paymentStatus
                          )}`}
                        >
                          ● {order.paymentStatus}
                        </span>
                      </td>
                      <td data-label="Action" className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSimulatorModalOrder(order)}
                          className="px-4 py-2 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] text-[14px] font-semibold transition-colors"
                        >
                          Settle
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-[#EDE7DC]/70 border border-[#E2DBD0] text-[15px] text-[#77736D] flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#596B45] shrink-0" />
          <span>
            <strong className="text-[#20201E]">Simulated Financial Sandbox:</strong> Transaction actions simulate settlement workflows for demonstration without processing real charges.
          </span>
        </div>
      </div>

      {simulatorModalOrder && (
        <ModalDialog
          open={Boolean(simulatorModalOrder)}
          onClose={() => setSimulatorModalOrder(null)}
          labelledBy="pm-sim-title"
          maxWidthClass="max-w-lg"
        >
          <div className="bg-white rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden">
            <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="pm-sim-title" className="font-display text-3xl font-medium">
                  Simulate Payment
                </h1>
                <p className="text-[15px] text-[#A9A39A] mt-0.5">
                  Order #{simulatorModalOrder.id} · Table {simulatorModalOrder.tableNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimulatorModalOrder(null)}
                aria-label="Close payment modal"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-4 text-[15px]">
              <div className="p-5 bg-[#F7F4EE] rounded-xl border border-[#E2DBD0] flex justify-between items-center">
                <span className="text-[#77736D]">Order Amount</span>
                <span className="text-[22px] font-mono font-semibold text-[#20201E]">
                  ₹{simulatorModalOrder.total.toFixed(2)}
                </span>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(simulatorModalOrder.id, 'paid', 'upi');
                    setSimulatorModalOrder(null);
                  }}
                  className="w-full p-4 rounded-xl border border-[#596B45]/40 bg-[#596B45]/10 hover:bg-[#596B45]/15 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#20201E]">Mark Paid (UPI Instant)</div>
                    <div className="text-[14px] text-[#77736D]">Simulated UPI capture</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-[#596B45]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(simulatorModalOrder.id, 'paid', 'counter');
                    setSimulatorModalOrder(null);
                  }}
                  className="w-full p-4 rounded-xl border border-[#E2DBD0] bg-[#F7F4EE] hover:bg-[#EDE7DC] text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-[#20201E]">Settle at Restaurant</div>
                    <div className="text-[14px] text-[#77736D]">Collected by floor staff</div>
                  </div>
                  <Banknote className="w-5 h-5 text-[#20201E]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(simulatorModalOrder.id, 'failed');
                    setSimulatorModalOrder(null);
                  }}
                  className="w-full p-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-rose-900">Simulate Failed Payment</div>
                    <div className="text-[14px] text-rose-700">Authorization declined</div>
                  </div>
                  <XCircle className="w-5 h-5 text-rose-700" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePaymentStatus(simulatorModalOrder.id, 'refunded');
                    setSimulatorModalOrder(null);
                  }}
                  className="w-full p-4 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-left flex items-center justify-between"
                >
                  <div>
                    <div className="font-semibold text-purple-900">Issue Refund</div>
                    <div className="text-[14px] text-purple-700">Return funds to guest</div>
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
