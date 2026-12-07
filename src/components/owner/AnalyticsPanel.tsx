import React, { useEffect, useState } from 'react';
import { useDemo } from '../../context/DemoContext';
import { BarChart3, Calendar, RefreshCw, Star, TrendingUp, UtensilsCrossed } from 'lucide-react';

type TrendGranularity = 'daily' | 'weekly' | 'monthly';

export const AnalyticsPanel: React.FC = () => {
  const { analyticsData, analyticsLoading, analyticsVersion, loadAnalytics } = useDemo();

  const [range, setRange] = useState<'7d' | '30d' | '90d' | 'all' | 'custom'>('30d');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [granularity, setGranularity] = useState<TrendGranularity>('daily');

  useEffect(() => {
    if (range === 'custom') {
      if (fromDate && toDate) {
        void loadAnalytics({ range: 'custom', from: fromDate, to: toDate });
      }
      return;
    }
    void loadAnalytics({ range });
  }, [range, fromDate, toDate, analyticsVersion, loadAnalytics]);

  const activeSeries =
    granularity === 'weekly'
      ? analyticsData?.weeklyTrend || []
      : granularity === 'monthly'
        ? analyticsData?.monthlyTrend || []
        : analyticsData?.dailyTrend || [];

  const maxRevenue = Math.max(1, ...activeSeries.map((p) => p.revenue));
  const maxOrders = Math.max(1, ...activeSeries.map((p) => p.orders));
  const maxPopularQty = Math.max(
    1,
    ...(analyticsData?.popularDishes || []).map((d) => d.quantity)
  );
  const totalStatuses = Math.max(
    1,
    ...(analyticsData?.statusDistribution || []).map((s) => s.count)
  );
  const maxRatingCount = Math.max(
    1,
    ...(analyticsData?.ratingDistribution || []).map((r) => r.count)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="type-eyebrow text-[#596B45]">MongoDB Live Aggregation</div>
          <h1 className="type-section text-[#20201E]">Kitchen &amp; Revenue Analytics</h1>
          <p className="type-body text-[#77736D]">
            Collected revenue excludes cancelled and unpaid orders. Updates automatically as new orders arrive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: '90d', label: '90D' },
            { id: 'all', label: 'All' },
            { id: 'custom', label: 'Custom' }
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id as typeof range)}
              className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold border transition-colors ${
                range === opt.id
                  ? 'bg-[#20201E] text-[#F7F4EE] border-[#20201E]'
                  : 'bg-white text-[#20201E] border-[#E2DBD0] hover:border-[#596B45]'
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              void loadAnalytics(
                range === 'custom' ? { range, from: fromDate, to: toDate } : { range }
              )
            }
            disabled={analyticsLoading}
            className="px-3.5 py-2 rounded-xl text-[13px] font-semibold bg-white border border-[#E2DBD0] hover:border-[#596B45] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {range === 'custom' && (
        <div className="editorial-card bg-white flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#20201E]">
            <Calendar className="w-4 h-4 text-[#596B45]" />
            <span>Custom Date Range</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="analytics-from" className="block text-[12px] text-[#77736D] mb-1">
                From
              </label>
              <input
                id="analytics-from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[14px]"
              />
            </div>
            <div>
              <label htmlFor="analytics-to" className="block text-[12px] text-[#77736D] mb-1">
                To
              </label>
              <input
                id="analytics-to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] text-[14px]"
              />
            </div>
          </div>
        </div>
      )}

      {!analyticsData ? (
        <div className="editorial-card bg-white py-14 text-center text-[#77736D]">
          {analyticsLoading ? 'Loading MongoDB analytics…' : 'Select a date range to view analytics.'}
        </div>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="editorial-card bg-white">
              <div className="text-[12px] uppercase tracking-[0.12em] text-[#77736D]">Orders</div>
              <div className="font-mono text-2xl font-semibold text-[#20201E] mt-1">
                {analyticsData.summary.totalOrders}
              </div>
            </div>
            <div className="editorial-card bg-[#171715] text-[#F7F4EE] border-[#B69A63]/30 col-span-2 lg:col-span-2">
              <div className="text-[12px] uppercase tracking-[0.12em] text-[#B69A63]">
                Collected Revenue (Paid)
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-[#F7F4EE] mt-1">
                ₹{analyticsData.summary.collectedRevenue.toFixed(2)}
              </div>
            </div>
            <div className="editorial-card bg-white">
              <div className="text-[12px] uppercase tracking-[0.12em] text-[#77736D]">Served</div>
              <div className="font-mono text-2xl font-semibold text-[#596B45] mt-1">
                {analyticsData.summary.completedOrders}
              </div>
            </div>
            <div className="editorial-card bg-white">
              <div className="text-[12px] uppercase tracking-[0.12em] text-[#77736D]">Cancelled</div>
              <div className="font-mono text-2xl font-semibold text-rose-700 mt-1">
                {analyticsData.summary.cancelledOrders}
              </div>
            </div>
            <div className="editorial-card bg-white">
              <div className="text-[12px] uppercase tracking-[0.12em] text-[#77736D]">Avg Ticket</div>
              <div className="font-mono text-2xl font-semibold text-[#493528] mt-1">
                ₹{analyticsData.summary.avgOrderValue.toFixed(0)}
              </div>
            </div>
          </div>

          {/* Orders & Revenue Trend Chart */}
          <div className="editorial-card bg-white space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2DBD0] pb-4">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-5 h-5 text-[#596B45]" />
                <div>
                  <h2 className="type-card text-[#20201E]">Orders &amp; Revenue Trend</h2>
                  <p className="text-[13px] text-[#77736D]">
                    {granularity === 'daily'
                      ? 'Day-by-day activity'
                      : granularity === 'weekly'
                        ? 'ISO week breakdown'
                        : 'Monthly totals'}
                  </p>
                </div>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] self-start">
                {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold capitalize transition-colors ${
                      granularity === g
                        ? 'bg-[#596B45] text-[#F7F4EE]'
                        : 'text-[#77736D] hover:text-[#20201E]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {activeSeries.length === 0 ? (
              <div className="py-12 text-center text-[#77736D] space-y-2">
                <BarChart3 className="w-10 h-10 text-[#B69A63] mx-auto opacity-75" />
                <div className="font-semibold text-[#20201E]">No orders in selected range</div>
                <p className="text-[13px]">Try expanding the filter window to view trend bars.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-5 text-[12px] font-medium text-[#77736D]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#596B45]" /> Revenue (₹)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#B69A63]" /> Orders
                  </span>
                </div>
                <div className="overflow-x-auto pb-2">
                  <div
                    className="grid gap-3 items-end min-w-[420px] pt-4"
                    style={{
                      gridTemplateColumns: `repeat(${activeSeries.length}, minmax(44px, 1fr))`
                    }}
                  >
                    {activeSeries.slice(-16).map((point) => {
                      const revHeight = Math.max(8, Math.round((point.revenue / maxRevenue) * 140));
                      const ordHeight = Math.max(8, Math.round((point.orders / maxOrders) * 140));
                      return (
                        <div key={point.key} className="flex flex-col items-center gap-2 group">
                          <div className="text-[11px] font-mono text-[#493528] font-semibold">
                            ₹{point.revenue.toFixed(0)}
                          </div>
                          <div className="h-[148px] w-full flex items-end justify-center gap-1.5 border-b border-[#E2DBD0] pb-1">
                            <div
                              title={`${point.label}: ₹${point.revenue.toFixed(2)} revenue`}
                              style={{ height: `${revHeight}px` }}
                              className="w-3.5 sm:w-4 rounded-t-md bg-[#596B45] transition-all duration-300"
                            />
                            <div
                              title={`${point.label}: ${point.orders} orders`}
                              style={{ height: `${ordHeight}px` }}
                              className="w-3.5 sm:w-4 rounded-t-md bg-[#B69A63] transition-all duration-300"
                            />
                          </div>
                          <div className="text-[11px] font-mono text-[#77736D] truncate max-w-full">
                            {point.label}
                          </div>
                          <div className="text-[11px] font-mono text-[#20201E] font-medium">
                            {point.orders} ord
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Popular Dishes */}
            <div className="editorial-card bg-white space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E2DBD0] pb-3">
                <UtensilsCrossed className="w-4 h-4 text-[#596B45]" />
                <h2 className="type-card text-[#20201E]">Popular Dishes</h2>
              </div>
              {analyticsData.popularDishes.length === 0 ? (
                <p className="text-[14px] text-[#77736D] py-6 text-center">
                  No dish sales recorded in this range.
                </p>
              ) : (
                <div className="space-y-3">
                  {analyticsData.popularDishes.map((dish, idx) => {
                    const pct = Math.max(8, Math.round((dish.quantity / maxPopularQty) * 100));
                    return (
                      <div key={dish.menuItemId || dish.name} className="space-y-1">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-semibold text-[#20201E] truncate pr-2">
                            {idx + 1}. {dish.name}
                          </span>
                          <span className="font-mono text-[#493528] shrink-0">
                            {dish.quantity} sold · ₹{dish.revenue.toFixed(0)}
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#F7F4EE] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-[#596B45] transition-all duration-300"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Order Status Distribution */}
            <div className="editorial-card bg-white space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E2DBD0] pb-3">
                <BarChart3 className="w-4 h-4 text-[#B69A63]" />
                <h2 className="type-card text-[#20201E]">Order Status Breakdown</h2>
              </div>
              {analyticsData.statusDistribution.length === 0 ? (
                <p className="text-[14px] text-[#77736D] py-6 text-center">
                  No order statuses recorded in this range.
                </p>
              ) : (
                <div className="space-y-3">
                  {analyticsData.statusDistribution.map((item) => {
                    const pct = Math.max(6, Math.round((item.count / totalStatuses) * 100));
                    const isCancelled = item.status === 'CANCELLED' || item.status === 'rejected';
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-semibold text-[#20201E]">{item.label}</span>
                          <span className="font-mono text-[#77736D]">{item.count}</span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#F7F4EE] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full transition-all duration-300 ${
                              isCancelled ? 'bg-rose-600' : 'bg-[#B69A63]'
                            }`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Rating Distribution */}
            <div className="editorial-card bg-white space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2DBD0] pb-3">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  <h2 className="type-card text-[#20201E]">Dish Ratings</h2>
                </div>
                <span className="text-[12px] font-mono text-[#77736D]">
                  {analyticsData.summary.totalReviews} reviews
                </span>
              </div>
              <div className="space-y-3">
                {analyticsData.ratingDistribution.map((row) => {
                  const pct = row.count === 0 ? 0 : Math.max(8, Math.round((row.count / maxRatingCount) * 100));
                  return (
                    <div key={row.stars} className="flex items-center gap-3 text-[13px]">
                      <span className="font-mono font-semibold w-12 text-[#20201E]">
                        {row.stars} ★
                      </span>
                      <div className="flex-1 h-2.5 rounded-full bg-[#F7F4EE] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[#493528] transition-all duration-300"
                        />
                      </div>
                      <span className="font-mono text-[#77736D] w-8 text-right">{row.count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Business Sessions Comparison & Cancellation/Refund Trends */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 editorial-card bg-white space-y-4">
              <div className="border-b border-[#E2DBD0] pb-3 flex items-center justify-between gap-2">
                <h2 className="type-card text-[#20201E]">Business-Session Comparisons</h2>
                <span className="text-[12px] text-[#77736D]">By IST Business Session</span>
              </div>
              {!analyticsData.sessionComparison || analyticsData.sessionComparison.length === 0 ? (
                <p className="text-[14px] text-[#77736D] py-6 text-center">
                  No business session history recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="text-[11px] uppercase tracking-wider text-[#77736D] border-b border-[#E2DBD0]">
                      <tr>
                        <th className="py-2 pr-3">Session</th>
                        <th className="py-2 pr-3">Date (IST)</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Orders</th>
                        <th className="py-2 pr-3">Cash</th>
                        <th className="py-2 pr-3">Online</th>
                        <th className="py-2 text-right">Net Sales</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2DBD0]/60">
                      {analyticsData.sessionComparison.map((ses) => (
                        <tr key={ses.sessionCode}>
                          <td className="py-2.5 pr-3 font-mono font-semibold text-[#20201E]">
                            {ses.sessionCode}
                          </td>
                          <td className="py-2.5 pr-3 font-mono text-[#77736D]">{ses.businessDate}</td>
                          <td className="py-2.5 pr-3 uppercase text-[11px] font-bold">
                            {ses.status}
                          </td>
                          <td className="py-2.5 pr-3 font-mono">{ses.totalOrders}</td>
                          <td className="py-2.5 pr-3 font-mono">₹{ses.cashCollections.toFixed(0)}</td>
                          <td className="py-2.5 pr-3 font-mono text-[#596B45]">
                            ₹{ses.onlineCollections.toFixed(0)}
                          </td>
                          <td className="py-2.5 text-right font-mono font-semibold text-[#20201E]">
                            ₹{ses.netSales.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="editorial-card bg-white space-y-4">
              <div className="border-b border-[#E2DBD0] pb-3">
                <h2 className="type-card text-[#20201E]">Cancellation &amp; Refund Trends</h2>
              </div>
              <div className="space-y-4 text-[13px]">
                <div>
                  <div className="font-semibold text-[#20201E] mb-1.5">Recent Cancellations</div>
                  {!analyticsData.cancellationTrend || analyticsData.cancellationTrend.length === 0 ? (
                    <p className="text-[#77736D]">No cancellations in this range.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {analyticsData.cancellationTrend.slice(-5).map((c) => (
                        <div key={c.key} className="flex justify-between font-mono">
                          <span className="text-[#77736D]">{c.label}</span>
                          <span className="text-rose-700 font-semibold">
                            {c.count} ord (₹{c.amount.toFixed(0)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E2DBD0]">
                  <div className="font-semibold text-[#20201E] mb-1.5">Recent Refunds</div>
                  {!analyticsData.refundTrend || analyticsData.refundTrend.length === 0 ? (
                    <p className="text-[#77736D]">No refunds processed in this range.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {analyticsData.refundTrend.slice(-5).map((r) => (
                        <div key={r.key} className="flex justify-between font-mono">
                          <span className="text-[#77736D]">{r.label}</span>
                          <span className="text-purple-800 font-semibold">
                            {r.count} ref (₹{r.amount.toFixed(0)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
