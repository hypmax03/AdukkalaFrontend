import React, { useEffect, useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import type { DailySettlementRecord } from '../../types';
import { ModalDialog } from '../common/ModalDialog';
import { ThemedSelect } from '../common/ThemedSelect';
import { FileText, Printer, Search, Lock, RefreshCw, X } from 'lucide-react';

export const SettlementHistoryPanel: React.FC = () => {
  const { settlements, settlementsLoading, loadSettlements } = useDemo();

  const [dateFilter, setDateFilter] = useState('');
  const [fromFilter, setFromFilter] = useState('');
  const [toFilter, setToFilter] = useState('');
  const [closedByFilter, setClosedByFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'FINALIZED' | 'LOCKED'>('all');
  const [selectedSettlement, setSelectedSettlement] = useState<DailySettlementRecord | null>(null);

  useEffect(() => {
    void loadSettlements();
  }, [loadSettlements]);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    void loadSettlements({
      businessDate: dateFilter || undefined,
      from: fromFilter || undefined,
      to: toFilter || undefined,
      closedBy: closedByFilter.trim() || undefined,
      status: statusFilter === 'all' ? undefined : statusFilter
    });
  };

  const resetFilters = () => {
    setDateFilter('');
    setFromFilter('');
    setToFilter('');
    setClosedByFilter('');
    setStatusFilter('all');
    void loadSettlements();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="type-eyebrow text-[#596B45]">Immutable POS Audit Records</div>
          <h1 className="type-section text-[#20201E]">Settlement History</h1>
          <p className="type-body text-[#77736D]">
            Closed daily business sessions, cash variance logs, and online gateway totals.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSettlements()}
          disabled={settlementsLoading}
          className="btn-editorial-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${settlementsLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <form
        onSubmit={applyFilters}
        className="editorial-card bg-white grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-[13px]"
      >
        <div>
          <label htmlFor="stl-date" className="block font-semibold text-[#20201E] mb-1">
            Business Date
          </label>
          <input
            id="stl-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]"
          />
        </div>
        <div>
          <label htmlFor="stl-from" className="block font-semibold text-[#20201E] mb-1">
            From Date
          </label>
          <input
            id="stl-from"
            type="date"
            value={fromFilter}
            onChange={(e) => setFromFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]"
          />
        </div>
        <div>
          <label htmlFor="stl-to" className="block font-semibold text-[#20201E] mb-1">
            To Date
          </label>
          <input
            id="stl-to"
            type="date"
            value={toFilter}
            onChange={(e) => setToFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]"
          />
        </div>
        <div>
          <label htmlFor="stl-closed-by" className="block font-semibold text-[#20201E] mb-1">
            Closed By
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#77736D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="stl-closed-by"
              type="text"
              value={closedByFilter}
              onChange={(e) => setClosedByFilter(e.target.value)}
              placeholder="Admin or Manager name"
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0]"
            />
          </div>
        </div>
        <div>
          <label htmlFor="stl-status" className="block font-semibold text-[#20201E] mb-1">
            Status
          </label>
          <ThemedSelect
            id="stl-status"
            value={statusFilter}
            onChange={(next) => setStatusFilter(next as typeof statusFilter)}
            size="sm"
            options={[
              { value: 'all', label: 'All' },
              { value: 'FINALIZED', label: 'Finalized' },
              { value: 'LOCKED', label: 'Locked' }
            ]}
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn-editorial-primary flex-1 py-2 text-[13px]">
            Filter
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-editorial-secondary py-2 px-3 text-[13px]"
          >
            Clear
          </button>
        </div>
      </form>

      {settlements.length === 0 ? (
        <div className="editorial-card bg-white py-14 text-center space-y-2">
          <FileText className="w-10 h-10 text-[#B69A63] mx-auto opacity-80" />
          <div className="font-semibold text-[17px] text-[#20201E]">
            {settlementsLoading ? 'Loading settlement records…' : 'No closed settlements recorded yet'}
          </div>
          <p className="text-[14px] text-[#77736D]">
            Use Close POS &amp; Get Settlement at end of day to generate a permanent report.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {settlements.map((s) => (
            <article
              key={s.id}
              className="editorial-card bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:border-[#B69A63] transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-semibold text-[16px] text-[#20201E]">
                    {s.businessDate}
                  </span>
                  <span className="text-[12px] font-mono px-2.5 py-0.5 rounded-lg bg-[#171715] text-[#B69A63]">
                    {s.sessionCode}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[#596B45]/15 text-[#596B45]">
                    <Lock className="w-3 h-3" />
                    {s.status}
                  </span>
                </div>
                <div className="text-[13px] text-[#77736D]">
                  Opened {new Date(s.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · Closed{' '}
                  {new Date(s.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · By{' '}
                  <strong className="text-[#20201E]">
                    {s.closedBy?.name || 'Admin'} ({s.closedBy?.role || 'admin'})
                  </strong>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] pt-1">
                  <span>
                    Orders: <strong className="font-mono">{s.orderSummary.totalOrders}</strong>
                  </span>
                  <span>
                    Gross: <strong className="font-mono">₹{s.grossSales.toFixed(2)}</strong>
                  </span>
                  <span>
                    Net: <strong className="font-mono">₹{s.netSales.toFixed(2)}</strong>
                  </span>
                  <span>
                    Cash: <strong className="font-mono">₹{s.cashSummary.expectedCashCollections.toFixed(2)}</strong>
                  </span>
                  <span>
                    Online: <strong className="font-mono text-[#596B45]">₹{s.onlineSummary.netOnlineCollections.toFixed(2)}</strong>
                  </span>
                  <span>
                    Refunds: <strong className="font-mono text-rose-700">₹{s.refunds.toFixed(2)}</strong>
                  </span>
                  <span>
                    Cash Diff:{' '}
                    <strong
                      className={`font-mono ${
                        s.cashDifference === 0
                          ? 'text-[#596B45]'
                          : s.cashDifference > 0
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {s.cashDifference >= 0 ? '+' : ''}₹{s.cashDifference.toFixed(2)}
                    </strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSettlement(s)}
                className="btn-editorial-dark shrink-0 self-start lg:self-center"
              >
                <FileText className="w-4 h-4 text-[#B69A63]" />
                <span>View Report</span>
              </button>
            </article>
          ))}
        </div>
      )}

      {selectedSettlement && (
        <ModalDialog
          open={Boolean(selectedSettlement)}
          onClose={() => setSelectedSettlement(null)}
          labelledBy="settlement-report-title"
          maxWidthClass="max-w-2xl"
        >
          <div className="bg-[#F7F4EE] rounded-2xl border border-[#E2DBD0] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
            <div className="p-6 bg-[#20201E] text-[#F7F4EE] flex items-center justify-between gap-4">
              <div>
                <div className="text-[12px] uppercase tracking-[0.16em] text-[#B69A63] font-semibold">
                  {selectedSettlement.settlementNumber} · Immutable Report
                </div>
                <h1 id="settlement-report-title" className="font-display text-2xl sm:text-3xl font-medium">
                  Settlement {selectedSettlement.businessDate}
                </h1>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSettlement(null)}
                aria-label="Close report modal"
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-[14px]">
              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[#77736D]">Session Code</div>
                  <div className="font-mono font-semibold">{selectedSettlement.sessionCode}</div>
                </div>
                <div>
                  <div className="text-[#77736D]">Closed By</div>
                  <div className="font-semibold">
                    {selectedSettlement.closedBy?.name} ({selectedSettlement.closedBy?.role})
                  </div>
                </div>
                <div>
                  <div className="text-[#77736D]">Opened At</div>
                  <div className="font-mono">
                    {new Date(selectedSettlement.openedAt).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[#77736D]">Closed At</div>
                  <div className="font-mono">
                    {new Date(selectedSettlement.closedAt).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-2">
                <div className="font-semibold text-[#20201E] border-b border-[#E2DBD0] pb-2">
                  Business &amp; Sales Totals
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Total Orders</span>
                  <span className="font-mono font-semibold">{selectedSettlement.orderSummary.totalOrders}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Completed / Cancelled</span>
                  <span className="font-mono">
                    {selectedSettlement.orderSummary.completedOrders} / {selectedSettlement.orderSummary.cancelledOrders}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Gross Sales</span>
                  <span className="font-mono">₹{selectedSettlement.grossSales.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Discounts / Refunds</span>
                  <span className="font-mono">
                    ₹{selectedSettlement.discounts.toFixed(2)} / ₹{selectedSettlement.refunds.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-[#20201E] pt-1 border-t border-[#E2DBD0]">
                  <span>Net Sales</span>
                  <span className="font-mono">₹{selectedSettlement.netSales.toFixed(2)}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-2">
                <div className="font-semibold text-[#20201E] border-b border-[#E2DBD0] pb-2">
                  Cash Reconciliation &amp; Online Collections
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Expected Cash</span>
                  <span className="font-mono">₹{selectedSettlement.expectedCash.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Actual Cash Counted</span>
                  <span className="font-mono font-semibold">₹{selectedSettlement.actualCash.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#77736D]">Cash Variance</span>
                  <span className="font-mono font-semibold">
                    {selectedSettlement.cashDifference >= 0 ? '+' : ''}₹{selectedSettlement.cashDifference.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#E2DBD0]">
                  <span className="text-[#77736D]">Net Online Collections</span>
                  <span className="font-mono text-[#596B45] font-semibold">
                    ₹{selectedSettlement.onlineSummary.netOnlineCollections.toFixed(2)}
                  </span>
                </div>
              </div>

              {selectedSettlement.closingNotes && (
                <div className="p-4 rounded-xl bg-white border border-[#E2DBD0]">
                  <div className="text-[12px] uppercase text-[#77736D] font-semibold">Closing Notes</div>
                  <div className="mt-1 text-[#20201E]">{selectedSettlement.closingNotes}</div>
                </div>
              )}
            </div>

            <div className="p-5 bg-white border-t border-[#E2DBD0] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-editorial-secondary"
              >
                <Printer className="w-4 h-4" />
                <span>Print Report</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedSettlement(null)}
                className="btn-editorial-primary"
              >
                Close
              </button>
            </div>
          </div>
        </ModalDialog>
      )}
    </div>
  );
};
