import React, { useEffect, useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { Order, OrderStatus } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import {
  formatPaymentMethodLabel,
  formatPaymentStatusLabel,
  getPaymentStatusToneClass,
  isPaymentPaid
} from '../../utils/paymentDisplay';
import {
  Bell,
  Clock,
  CheckCircle,
  ChefHat,
  Check,
  Eye,
  History,
  XCircle,
  Phone,
  ChevronDown,
  Archive
} from 'lucide-react';

const SERVED_HISTORY_MS = 60 * 60 * 1000;

export const WaiterDashboard: React.FC = () => {
  const {
    staffStationData,
    loadStaffStationTickets,
    staffCalls,
    loadStaffCalls,
    acknowledgeStaffCall,
    resolveStaffCall,
    tables,
    posStatus,
    updateOrderStatus,
    updatePaymentStatus,
    getOrderRemainingSeconds,
    websiteConfig
  } = useDemo();

  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [tableFilter, setTableFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [groupByTable, setGroupByTable] = useState<boolean>(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [showServedHistory, setShowServedHistory] = useState<boolean>(false);
  const [showArchiveFolder, setShowArchiveFolder] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    void loadStaffStationTickets();
    void loadStaffCalls();
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
      void loadStaffStationTickets();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [loadStaffStationTickets, loadStaffCalls]);

  const runOrderMutation = async (orderId: string, fn: () => Promise<unknown>) => {
    if (busyOrderId === orderId) return;
    setBusyOrderId(orderId);
    try {
      await fn();
    } finally {
      setBusyOrderId((prev) => (prev === orderId ? null : prev));
    }
  };

  const activeKitchenOrders = staffStationData.liveTickets.filter((o) =>
    ['pending', 'accepted', 'preparing', 'ready'].includes(o.status)
  );
  const servedHistoryOrders = staffStationData.servedHistory || [];
  const archivedTickets = staffStationData.archivedTickets || [];
  const openStaffCalls = staffCalls.filter((c) => c.status !== 'resolved');

  const filteredOrders = activeKitchenOrders.filter((order) => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (tableFilter !== 'all' && order.tableNumber !== tableFilter) return false;
    if (paymentFilter === 'paid' && !isPaymentPaid(order.paymentStatus)) return false;
    if (paymentFilter === 'unpaid' && isPaymentPaid(order.paymentStatus)) return false;
    return true;
  });

  const pendingOrders = activeKitchenOrders.filter((o) => o.status === 'pending');
  const preparingOrders = activeKitchenOrders.filter(
    (o) => o.status === 'accepted' || o.status === 'preparing'
  );
  const readyOrders = activeKitchenOrders.filter((o) => o.status === 'ready');

  const ordersByTable = Array.from(
    filteredOrders.reduce((map, ord) => {
      const arr = map.get(ord.tableNumber) || [];
      arr.push(ord);
      map.set(ord.tableNumber, arr);
      return map;
    }, new Map<string, Order[]>())
  ).sort(([a], [b]) => a.localeCompare(b));

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return { label: 'Pending', bg: 'bg-blue-50 text-blue-900 border-blue-200' };
      case 'accepted':
        return { label: 'Accepted', bg: 'bg-indigo-50 text-indigo-900 border-indigo-200' };
      case 'preparing':
        return { label: 'Preparing', bg: 'bg-amber-50 text-amber-900 border-amber-200' };
      case 'ready':
        return { label: 'Ready', bg: 'bg-[#596B45]/15 text-[#596B45] border-[#596B45]/30' };
      case 'served':
        return { label: 'Served', bg: 'bg-[#EDE7DC] text-[#77736D] border-[#E2DBD0]' };
      case 'rejected':
        return { label: 'Rejected', bg: 'bg-rose-50 text-rose-800 border-rose-200' };
      case 'CANCELLED':
        return { label: 'Cancelled', bg: 'bg-rose-50 text-rose-800 border-rose-200' };
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F4EE] text-[#20201E] py-12 sm:py-16">
      <div className="editorial-container space-y-8">
        {/* Service Station Header — Editorial Minimal Style */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-[#E2DBD0] pb-7">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#596B45]" />
              <span className="type-eyebrow text-[#596B45]">Live Floor &amp; Kitchen Terminal</span>
            </div>
            <h1 className="type-section text-[#20201E]">Service Station</h1>
            <p className="text-[16px] text-[#77736D]">
              {websiteConfig.restaurantName} · Head Waiter Station #1
            </p>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {[
              { key: 'pending' as const, label: 'Pending', count: pendingOrders.length, tone: 'text-[#20201E]' },
              { key: 'preparing' as const, label: 'Preparing', count: preparingOrders.length, tone: 'text-[#493528]' },
              { key: 'ready' as const, label: 'Ready', count: readyOrders.length, tone: 'text-[#596B45]' }
            ].map((stat) => {
              const active = statusFilter === stat.key;
              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => setStatusFilter(stat.key)}
                  className={`p-3.5 sm:p-4 rounded-xl border text-center min-w-[100px] transition-colors ${
                    active
                      ? 'bg-[#20201E] border-[#20201E] text-[#F7F4EE]'
                      : 'bg-white border-[#E2DBD0] text-[#20201E] hover:border-[#B69A63]'
                  }`}
                >
                  <div className={`text-[11px] uppercase tracking-[0.14em] font-semibold ${active ? 'text-[#B69A63]' : 'text-[#77736D]'}`}>
                    {stat.label}
                  </div>
                  <div className={`text-2xl font-mono font-semibold mt-1 ${active ? 'text-[#F7F4EE]' : stat.tone}`}>
                    {stat.count}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters Bar */}
        <div className="p-5 sm:p-6 bg-white rounded-2xl border border-[#E2DBD0] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
            {(['all', 'pending', 'accepted', 'preparing', 'ready'] as const).map(
              (st) => (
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
                  {st === 'all' ? 'Live Tickets' : st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 justify-end">
            <button
              type="button"
              onClick={() => setGroupByTable((prev) => !prev)}
              className={`px-4 py-2.5 rounded-xl text-[14px] font-semibold border transition-colors ${
                groupByTable
                  ? 'bg-[#596B45] text-[#F7F4EE] border-[#596B45]'
                  : 'bg-[#F7F4EE] text-[#20201E] border-[#E2DBD0]'
              }`}
            >
              {groupByTable ? 'Grouped by Table' : 'Group by Table'}
            </button>

            <select
              aria-label="Filter by table"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              className="bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-4 py-2.5 text-[15px] font-medium text-[#20201E]"
            >
              <option value="all">All Tables</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by payment status"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as 'all' | 'paid' | 'unpaid')}
              className="bg-[#F7F4EE] border border-[#E2DBD0] rounded-xl px-4 py-2.5 text-[15px] font-medium text-[#20201E]"
            >
              <option value="all">All Bills</option>
              <option value="paid">Paid Only</option>
              <option value="unpaid">Unpaid Only</option>
            </select>
          </div>
        </div>

        {/* POS Closed Alert for Staff */}
        {!posStatus.posOpen && (
          <div className="p-4 rounded-2xl bg-[#20201E] text-[#F7F4EE] border border-[#B69A63]/40 flex flex-wrap items-center justify-between gap-3 text-[14px]">
            <span>
              <strong className="text-[#B69A63]">POS Closed:</strong> New customer orders cannot be accepted until Admin or Manager reopens POS. Existing active tickets can still be completed.
            </span>
          </div>
        )}

        {/* Live Staff Assistance Calls */}
        {openStaffCalls.length > 0 && (
          <div className="p-5 rounded-2xl bg-[#171715] text-[#F7F4EE] border border-[#B69A63]/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Bell className="w-5 h-5 text-[#B69A63]" />
                <span className="font-semibold text-[16px]">
                  Live Guest Assistance Requests ({openStaffCalls.length})
                </span>
              </div>
              <span className="text-[12px] uppercase tracking-[0.14em] text-[#B69A63]">
                Instant Staff &amp; Manager Sync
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

        {/* Pending Alert */}
        {pendingOrders.length > 0 && statusFilter !== 'pending' && (
          <div className="p-5 rounded-2xl bg-[#EDE7DC] border border-[#B69A63]/50 text-[#20201E] flex flex-wrap items-center justify-between gap-4 text-[15px]">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-[#596B45]" />
              <span>
                <strong>{pendingOrders.length} Pending Table Order(s)</strong> awaiting kitchen confirmation.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStatusFilter('pending')}
              className="btn-editorial-dark"
            >
              Review Pending
            </button>
          </div>
        )}

        {/* Separated by Table View */}
        {groupByTable && ordersByTable.length > 0 && (
          <div className="space-y-6">
            {ordersByTable.map(([tblNum, tblOrders]) => {
              const tableBill = tblOrders
                .filter((o) => o.status !== 'rejected' && o.status !== 'CANCELLED')
                .reduce((sum, o) => sum + o.total, 0);
              return (
                <section
                  key={tblNum}
                  className="bg-white rounded-2xl border border-[#E2DBD0] p-6 sm:p-7 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2DBD0]">
                    <div>
                      <h2 className="type-card text-[#20201E]">Table {tblNum}</h2>
                      <p className="text-[14px] text-[#77736D]">
                        {tblOrders.length} order(s) during visit
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-[12px] uppercase tracking-[0.14em] text-[#77736D]">
                        Table Bill
                      </div>
                      <div className="font-mono text-2xl font-semibold text-[#493528]">
                        ₹{tableBill.toFixed(2)}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {tblOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-semibold text-[#20201E]">#{ord.id}</span>
                            <span
                              className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full border ${
                                getStatusBadge(ord.status).bg
                              }`}
                            >
                              {getStatusBadge(ord.status).label}
                            </span>
                          </div>
                          <div className="text-[14px] text-[#20201E] space-y-1">
                            {ord.items.map((it, idx) => (
                              <div key={idx} className="flex justify-between">
                                <span>
                                  {it.quantity}× {it.name}
                                </span>
                                <span className="font-mono">₹{it.price * it.quantity}</span>
                              </div>
                            ))}
                          </div>
                          {ord.specialInstructions && (
                            <div className="text-[13px] text-[#493528] bg-[#EDE7DC] px-3 py-1.5 rounded-lg">
                              <strong>Note:</strong> {ord.specialInstructions}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2DBD0]">
                          {ord.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(ord.id, 'accepted')}
                                className="flex-1 py-2 px-3 rounded-lg bg-[#596B45] text-[#F7F4EE] text-[13px] font-semibold"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => updateOrderStatus(ord.id, 'rejected')}
                                className="py-2 px-3 rounded-lg bg-rose-100 text-rose-800 text-[13px] font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {ord.status === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, 'preparing')}
                              className="flex-1 py-2 px-3 rounded-lg bg-[#171715] text-[#F7F4EE] text-[13px] font-semibold"
                            >
                              Start Preparing
                            </button>
                          )}
                          {ord.status === 'preparing' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, 'ready')}
                              className="flex-1 py-2 px-3 rounded-lg bg-[#B69A63] text-[#171715] text-[13px] font-semibold"
                            >
                              Mark Ready
                            </button>
                          )}
                          {ord.status === 'ready' && (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(ord.id, 'served')}
                              className="flex-1 py-2 px-3 rounded-lg bg-[#596B45] text-[#F7F4EE] text-[13px] font-semibold"
                            >
                              Mark Served
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Tickets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
          {filteredOrders.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-[#E2DBD0] p-8 space-y-3">
              <ChefHat className="w-12 h-12 text-[#B69A63] mx-auto" />
              <h2 className="type-section text-[#20201E]">No matching tickets</h2>
              <p className="type-body text-[#77736D]">No orders match the selected filters.</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setTableFilter('all');
                  setPaymentFilter('all');
                }}
                className="btn-editorial-dark mt-2"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            filteredOrders.map((order) => {
              const statusBadge = getStatusBadge(order.status);
              const remainingSec = getOrderRemainingSeconds(order);
              const hasGraceTime = remainingSec > 0 && !order.editingLocked;

              return (
                <article
                  key={order.id}
                  className="editorial-card bg-white flex flex-col justify-between transition-colors hover:border-[#B69A63]"
                >
                  <div>
                    <div className="flex items-center justify-between pb-4 border-b border-[#E2DBD0] mb-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[22px] font-mono font-semibold text-[#20201E]">
                          {order.orderType === 'delivery'
                            ? 'Delivery'
                            : order.orderType === 'pickup'
                            ? 'Pickup'
                            : `Table ${order.tableNumber}`}
                        </span>
                        <span className="text-[14px] font-mono text-[#77736D]">#{order.id}</span>
                      </div>
                      <span
                        className={`text-[13px] font-semibold px-3 py-1 rounded-full border ${statusBadge.bg}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    {hasGraceTime && (
                      <div className="p-3.5 rounded-xl bg-[#EDE7DC] border border-[#B69A63]/40 text-[14px] text-[#20201E] flex items-center justify-between mb-4 font-medium">
                        <span className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-[#B69A63]" />
                          <span>Guest Grace Window</span>
                        </span>
                        <span className="font-mono font-semibold text-[16px]">
                          {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')}
                        </span>
                      </div>
                    )}

                    <div className="space-y-2.5 mb-4">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-[15px]">
                          <div className="flex items-center gap-2.5 truncate pr-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                item.isVeg ? 'bg-[#596B45]' : 'bg-rose-700'
                              }`}
                            />
                            <span className="font-semibold text-[#20201E]">{item.quantity}×</span>
                            <span className="text-[#77736D] truncate">{item.name}</span>
                          </div>
                          <span className="font-mono text-[#20201E] shrink-0">
                            ₹{item.price * item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.specialInstructions && (
                      <div className="p-3.5 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[14px] text-[#20201E] mb-4">
                        <strong className="font-semibold text-[#596B45]">Note:</strong>{' '}
                        {order.specialInstructions}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-[#77736D] mb-5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="font-medium text-[#20201E]">
                          {order.customerName || `Table ${order.tableNumber} Guest`}
                        </span>
                        {order.customerPhone && (
                          <span className="inline-flex items-center gap-1 font-mono text-[12px] bg-[#F7F4EE] border border-[#E2DBD0] px-2 py-0.5 rounded-full text-[#20201E]">
                            <Phone className="w-3 h-3 text-[#596B45]" />
                            {order.customerPhone}
                          </span>
                        )}
                      </div>
                      <span className="font-mono shrink-0">
                        {new Date(order.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2DBD0]">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <span className="text-[14px] text-[#77736D]">Total </span>
                        <span className="font-mono type-price text-[#20201E]">
                          ₹{order.total.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[13px] font-semibold px-3 py-1 rounded-full border uppercase ${getPaymentStatusToneClass(
                            order.paymentStatus
                          )}`}
                        >
                          ● {formatPaymentStatusLabel(order.paymentStatus)}
                        </span>
                        {!isPaymentPaid(order.paymentStatus) &&
                          order.paymentMethod !== 'RAZORPAY' &&
                          order.status !== 'CANCELLED' &&
                          order.status !== 'rejected' && (
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() =>
                              void runOrderMutation(order.id, () =>
                                updatePaymentStatus(order.id, 'PAID', 'PAY_AT_COUNTER')
                              )
                            }
                            className="text-[13px] bg-[#F7F4EE] hover:bg-[#EDE7DC] text-[#20201E] px-3 py-1 rounded-lg border border-[#E2DBD0] font-medium disabled:opacity-50"
                          >
                            Settle
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busyOrderId === order.id || !posStatus.posOpen}
                            title={
                              !posStatus.posOpen
                                ? 'POS is closed — cannot accept new customer orders'
                                : undefined
                            }
                            onClick={() =>
                              void runOrderMutation(order.id, () =>
                                updateOrderStatus(order.id, 'accepted')
                              )
                            }
                            className="flex-1 py-3.5 px-4 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] font-semibold text-[15px] transition-colors disabled:opacity-50"
                          >
                            Accept Order
                          </button>
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() =>
                              void runOrderMutation(order.id, () =>
                                updateOrderStatus(order.id, 'rejected')
                              )
                            }
                            className="py-3.5 px-4 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-semibold text-[15px] transition-colors disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {order.status === 'accepted' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() =>
                            void runOrderMutation(order.id, () =>
                              updateOrderStatus(order.id, 'preparing')
                            )
                          }
                          className="flex-1 py-3.5 px-4 rounded-xl bg-[#171715] hover:bg-[#2C2C28] text-[#F7F4EE] font-semibold text-[15px] transition-colors disabled:opacity-50"
                        >
                          Start Preparing
                        </button>
                      )}

                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() =>
                            void runOrderMutation(order.id, () =>
                              updateOrderStatus(order.id, 'ready')
                            )
                          }
                          className="flex-1 py-3.5 px-4 rounded-xl bg-[#B69A63] hover:bg-[#A68A53] text-[#171715] font-semibold text-[15px] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          <span>Mark Ready</span>
                        </button>
                      )}

                      {order.status === 'ready' && (
                        <button
                          type="button"
                          disabled={busyOrderId === order.id}
                          onClick={() =>
                            void runOrderMutation(order.id, () =>
                              updateOrderStatus(order.id, 'served')
                            )
                          }
                          className="flex-1 py-3.5 px-4 rounded-xl bg-[#596B45] hover:bg-[#4A5939] text-[#F7F4EE] font-semibold text-[15px] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                        >
                          <CheckCircle className="w-4 h-4" />
                          <span>Mark Served</span>
                        </button>
                      )}

                      {order.status === 'served' && (
                        <div className="flex-1 py-3.5 rounded-xl bg-[#EDE7DC] text-[#77736D] font-medium text-[15px] text-center">
                          Served
                        </div>
                      )}

                      {order.status === 'rejected' && (
                        <div className="flex-1 py-3.5 rounded-xl bg-rose-50 text-rose-700 font-medium text-[15px] text-center">
                          Rejected
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="p-3.5 rounded-xl border border-[#E2DBD0] hover:border-[#596B45] text-[#77736D] hover:text-[#20201E]"
                        aria-label={`Inspect ticket ${order.id}`}
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        {/* Served History (1-Hour Retention, Collapsed by Default) */}
        <section className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowServedHistory((prev) => !prev)}
            aria-expanded={showServedHistory}
            className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-[#F7F4EE]/60 transition-colors"
          >
            <div className="flex items-center gap-3">
              <History className="w-5 h-5 text-[#596B45]" />
              <div>
                <div className="font-semibold text-[16px] text-[#20201E]">
                  Served History · Last 1 Hour ({servedHistoryOrders.length})
                </div>
                <div className="text-[13px] text-[#77736D]">
                  Recently served tickets remain here for 60 minutes before moving to Archive.
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#77736D] transition-transform duration-200 ${
                showServedHistory ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showServedHistory && (
            <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-[#E2DBD0] space-y-3">
              {servedHistoryOrders.length === 0 ? (
                <p className="text-[14px] text-[#77736D] py-4 text-center">
                  No tickets served in the last hour.
                </p>
              ) : (
                servedHistoryOrders.map((ord) => {
                  const servedTime = ord.servedAt || ord.createdAt;
                  const archiveAt = servedTime + SERVED_HISTORY_MS;
                  const minsLeft = Math.max(0, Math.ceil((archiveAt - nowTick) / 60000));
                  return (
                    <div
                      key={ord.id}
                      className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] flex flex-wrap items-center justify-between gap-3 text-[14px]"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#20201E]">#{ord.id}</span>
                          <span className="px-2 py-0.5 rounded bg-[#171715] text-[#B69A63] font-mono text-[12px]">
                            Table {ord.tableNumber}
                          </span>
                          <span className="text-[12px] text-[#596B45] font-medium">
                            {ord.customerName || 'Guest'}
                            {ord.customerPhone ? ` · ${ord.customerPhone}` : ''}
                          </span>
                        </div>
                        <div className="text-[13px] text-[#77736D] truncate">
                          {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right text-[12px] text-[#77736D]">
                          <div>
                            Served {new Date(servedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="font-mono text-[#493528]">Archives in {minsLeft}m</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="p-2 rounded-lg border border-[#E2DBD0] bg-white hover:border-[#596B45]"
                          aria-label={`Inspect served ticket ${ord.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>

        {/* Minimized Archive Folder (1-Day Auto Expiry) */}
        <section className="bg-white rounded-2xl border border-[#E2DBD0] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowArchiveFolder((prev) => !prev)}
            aria-expanded={showArchiveFolder}
            className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left hover:bg-[#F7F4EE]/60 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Archive className="w-5 h-5 text-[#493528]" />
              <div>
                <div className="font-semibold text-[15px] text-[#20201E]">
                  Archive Folder ({archivedTickets.length})
                </div>
                <div className="text-[12px] text-[#77736D]">
                  Tickets older than 1 hour after serving. Auto-clears from this station folder after 24 hours (permanent Admin history retained).
                </div>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-[#77736D] transition-transform duration-200 ${
                showArchiveFolder ? 'rotate-180' : ''
              }`}
            />
          </button>

          {showArchiveFolder && (
            <div className="px-5 sm:px-6 pb-5 pt-2 border-t border-[#E2DBD0] space-y-2.5">
              {archivedTickets.length === 0 ? (
                <p className="text-[13px] text-[#77736D] py-3 text-center">
                  No archived staff-station tickets within the 24-hour retention window.
                </p>
              ) : (
                archivedTickets.map((arch) => {
                  const hoursLeft = Math.max(0, Math.ceil((arch.expiresAt - nowTick) / 3600000));
                  return (
                    <div
                      key={arch.id}
                      className="p-3.5 rounded-xl bg-[#F7F4EE]/80 border border-[#E2DBD0] flex flex-wrap items-center justify-between gap-3 text-[13px]"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#20201E]">#{arch.id}</span>
                          <span className="text-[#493528] font-medium">Table {arch.tableNumber}</span>
                          {arch.customerPhone && (
                            <span className="font-mono text-[#596B45]">{arch.customerPhone}</span>
                          )}
                        </div>
                        <div className="text-[#77736D] truncate">
                          {arch.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                        </div>
                      </div>
                      <div className="text-right font-mono text-[12px] text-[#77736D] shrink-0">
                        <div>₹{arch.total.toFixed(2)}</div>
                        <div>Expires in {hoursLeft}h</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </section>
      </div>

      {/* Ticket Audit Modal */}
      {selectedOrder && (
        <ModalDialog
          open={Boolean(selectedOrder)}
          onClose={() => setSelectedOrder(null)}
          labelledBy="waiter-ticket-title"
          maxWidthClass="max-w-lg"
        >
          <div className="bg-white rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="p-6 sm:p-7 bg-[#171715] text-[#F7F4EE] flex items-center justify-between">
              <div>
                <h1 id="waiter-ticket-title" className="font-display text-3xl font-medium">
                  Ticket #{selectedOrder.id} · Table {selectedOrder.tableNumber}
                </h1>
                <p className="text-[15px] text-[#A9A39A] mt-0.5">Kitchen summary &amp; activity log</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close ticket details"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-7 overflow-y-auto space-y-5 flex-1 text-[15px]">
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]">
                <div>
                  <div className="text-[#77736D]">Table</div>
                  <div className="font-semibold text-[#20201E] mt-0.5">
                    Table {selectedOrder.tableNumber}
                  </div>
                </div>
                <div>
                  <div className="text-[#77736D]">Guest</div>
                  <div className="font-semibold text-[#20201E] mt-0.5">
                    {selectedOrder.customerName || 'Walk-In Guest'}
                    {selectedOrder.customerPhone && (
                      <div className="text-[13px] font-mono text-[#596B45] mt-0.5">
                        {selectedOrder.customerPhone}
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[#77736D]">Placed</div>
                  <div className="font-mono font-semibold text-[#20201E] mt-0.5">
                    {new Date(selectedOrder.createdAt).toLocaleTimeString()}
                  </div>
                </div>
                <div>
                  <div className="text-[#77736D]">Payment</div>
                  <div className="font-semibold text-[#596B45] mt-0.5">
                    {formatPaymentStatusLabel(selectedOrder.paymentStatus)} ({formatPaymentMethodLabel(selectedOrder.paymentMethod)})
                  </div>
                </div>
              </div>

              <div className="border border-[#E2DBD0] rounded-xl p-5 space-y-2.5">
                {selectedOrder.items.map((i, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between py-1.5 border-b border-[#E2DBD0]/60 last:border-0"
                  >
                    <span>
                      <strong className="text-[#20201E]">{i.quantity}×</strong> {i.name}
                    </span>
                    <span className="font-mono">₹{i.price * i.quantity}</span>
                  </div>
                ))}
                <div className="pt-3 flex justify-between font-semibold text-[18px] text-[#20201E]">
                  <span>Total Amount</span>
                  <span className="font-mono">₹{selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>

              <div>
                <div className="type-eyebrow text-[#77736D] mb-2.5 flex items-center gap-2">
                  <History className="w-4 h-4" />
                  <span>Activity Audit</span>
                </div>
                <div className="space-y-2.5 border border-[#E2DBD0] rounded-xl p-4 bg-[#F7F4EE]/60">
                  {selectedOrder.history.map((h, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-[14px]">
                      <span className="text-[#77736D] font-mono shrink-0">
                        {new Date(h.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <span className="text-[#20201E]">
                        <strong className="capitalize">{h.actor}:</strong> {h.action}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
