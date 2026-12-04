import React, { useEffect } from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import { formatPaymentStatusLabel } from '../../utils/paymentDisplay';
import type { OrderStatus } from '../../types';
import {
  User,
  Mail,
  ShieldCheck,
  AtSign,
  Calendar,
  ArrowRight,
  LogOut,
  ShoppingBag,
  UtensilsCrossed,
  LayoutDashboard,
  QrCode,
  Globe,
  BellRing,
  Settings
} from 'lucide-react';

function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'pending':
      return 'bg-blue-50 text-blue-900 border-blue-200';
    case 'accepted':
      return 'bg-indigo-50 text-indigo-900 border-indigo-200';
    case 'preparing':
      return 'bg-amber-50 text-amber-900 border-amber-200';
    case 'ready':
      return 'bg-[#596B45]/15 text-[#596B45] border-[#596B45]/30';
    case 'served':
      return 'bg-[#EDE7DC] text-[#77736D] border-[#E2DBD0]';
    case 'rejected':
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-800 border-rose-200';
  }
}

export const ProfilePage: React.FC = () => {
  const {
    authUser,
    myOrders,
    refreshAuth,
    refreshMyOrders,
    setActiveWorkspace,
    setActiveOrderId,
    getPermittedRouteForRole,
    logoutStaff
  } = useDemo();

  useEffect(() => {
    void refreshAuth();
    void refreshMyOrders();
  }, [refreshAuth, refreshMyOrders]);

  if (!authUser) {
    return null;
  }

  const displayUsername =
    authUser.username ||
    (authUser.email.includes('@') ? authUser.email.split('@')[0] : authUser.name);

  const memberSince = authUser.createdAt
    ? new Date(authUser.createdAt).toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    : 'Active Account';

  const permitted = getPermittedRouteForRole(authUser.role);
  const isOperations = ['admin', 'manager', 'staff'].includes(authUser.role);
  const visibleMyOrders = myOrders.filter((o) => o.status !== 'CANCELLED');

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] text-[#20201E] py-10 sm:py-16">
      <div className="editorial-container space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E2DBD0] pb-6">
          <div className="space-y-1.5">
            <div className="type-eyebrow text-[#596B45]">Personal Account</div>
            <h1 className="type-section text-[#20201E]">My Profile</h1>
            <p className="type-body text-[#77736D]">
              Signed-in account details and authorized workspace access for {authUser.name}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isOperations && (
              <button
                type="button"
                onClick={() => setActiveWorkspace(permitted.workspace, permitted.ownerTab)}
                className="btn-editorial-primary"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Open {authUser.role.toUpperCase()} Dashboard</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveWorkspace('landing')}
              className="btn-editorial-secondary"
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Menu Home</span>
            </button>
            <button
              type="button"
              onClick={() => void logoutStaff()}
              className="btn-editorial-secondary hover:text-rose-700"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Account Card */}
          <div className="lg:col-span-5">
            <div className="bg-[#171715] text-[#F7F4EE] p-7 sm:p-9 rounded-2xl border border-[#B69A63]/30 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <BrandLogo size="sm" tone="light" />
                <span className="uppercase text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#B69A63] text-[#20201E] tracking-[0.12em]">
                  {authUser.role}
                </span>
              </div>

              <div>
                <div className="font-display text-3xl font-medium">{authUser.name}</div>
                <div className="text-[14px] text-[#B69A63] mt-1 font-mono">@{displayUsername}</div>
              </div>

              <div className="space-y-3 pt-4 border-t border-white/10 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#A9A39A] flex items-center gap-2">
                    <User className="w-4 h-4 text-[#B69A63]" />
                    Full Name
                  </span>
                  <span className="font-medium text-right">{authUser.name}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#A9A39A] flex items-center gap-2">
                    <AtSign className="w-4 h-4 text-[#B69A63]" />
                    Username
                  </span>
                  <span className="font-mono text-right">{displayUsername}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#A9A39A] flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#B69A63]" />
                    Email
                  </span>
                  <span className="text-right break-all">{authUser.email}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#A9A39A] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#B69A63]" />
                    Role
                  </span>
                  <span className="uppercase font-semibold text-[#B69A63]">{authUser.role}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#A9A39A] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#B69A63]" />
                    Account Status
                  </span>
                  <span className="text-right">
                    {authUser.isActive === false ? 'Inactive' : 'Active'} · {memberSince}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Role-Specific Panel */}
          <div className="lg:col-span-7 space-y-6">
            {authUser.role === 'customer' ? (
              <div className="editorial-card bg-white space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DBD0] pb-4">
                  <div>
                    <div className="type-eyebrow text-[#596B45]">Customer History</div>
                    <h2 className="type-card text-[#20201E] mt-1">
                      My Orders ({myOrders.length})
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveWorkspace('tracking')}
                    className="btn-editorial-secondary"
                  >
                    <span>Live Table Tracker</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {visibleMyOrders.length === 0 ? (
                  <div className="py-10 text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#F7F4EE] border border-[#E2DBD0] flex items-center justify-center mx-auto text-[#596B45]">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-[16px] text-[#20201E]">
                        No account orders yet
                      </p>
                      <p className="text-[14px] text-[#77736D]">
                        Orders placed while signed in appear here automatically with live status updates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveWorkspace('landing')}
                      className="btn-editorial-primary"
                    >
                      <span>Browse ADUKKALA Menu</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {visibleMyOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono font-semibold text-[15px] text-[#20201E]">
                              #{ord.id}
                            </span>
                            <span className="text-[12px] px-2.5 py-0.5 rounded-lg bg-white border border-[#E2DBD0] font-medium">
                              Table {ord.tableNumber}
                            </span>
                            <span
                              className={`text-[11px] uppercase font-semibold px-2.5 py-0.5 rounded-full border ${statusBadgeClass(
                                ord.status
                              )}`}
                            >
                              {ord.status}
                            </span>
                          </div>
                          <div className="text-[14px] text-[#77736D] truncate">
                            {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(' · ')}
                          </div>
                          <div className="text-[12px] text-[#77736D]">
                            {new Date(ord.createdAt).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short'
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                          <div className="text-left sm:text-right">
                            <div className="font-mono font-semibold text-[16px] text-[#20201E]">
                              ₹{ord.total.toFixed(2)}
                            </div>
                            <div className="text-[12px] uppercase text-[#77736D]">
                              {formatPaymentStatusLabel(ord.paymentStatus)}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveOrderId(ord.id);
                              setActiveWorkspace('tracking');
                            }}
                            className="btn-editorial-secondary"
                          >
                            View
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="editorial-card bg-white space-y-6">
                <div className="border-b border-[#E2DBD0] pb-4">
                  <div className="type-eyebrow text-[#596B45]">Authorized Workspaces</div>
                  <h2 className="type-card text-[#20201E] mt-1">
                    {authUser.role === 'admin'
                      ? 'Administrator Controls'
                      : authUser.role === 'manager'
                        ? 'Manager Operations'
                        : 'Staff Service Terminal'}
                  </h2>
                  <p className="text-[14px] text-[#77736D] mt-1">
                    Quick navigation to the portals authorized for your role.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {authUser.role === 'staff' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('waiter')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <BellRing className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Staff Terminal</div>
                            <div className="text-[13px] text-[#77736D]">Live floor &amp; kitchen queue</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('owner', 'orders')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <ShoppingBag className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">All Orders</div>
                            <div className="text-[13px] text-[#77736D]">Order statuses &amp; payments</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>
                    </>
                  )}

                  {authUser.role === 'manager' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('owner', 'orders')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <LayoutDashboard className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Manager Dashboard</div>
                            <div className="text-[13px] text-[#77736D]">Orders, menu &amp; reviews</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('qr')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <QrCode className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Tables &amp; QR</div>
                            <div className="text-[13px] text-[#77736D]">Manage table status &amp; QR codes</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>
                    </>
                  )}

                  {authUser.role === 'admin' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('owner', 'overview')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <LayoutDashboard className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Admin Dashboard</div>
                            <div className="text-[13px] text-[#77736D]">Full overview &amp; analytics</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('owner', 'users')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <ShieldCheck className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Team &amp; Users</div>
                            <div className="text-[13px] text-[#77736D]">Manage user roles &amp; access</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('qr')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <QrCode className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Tables &amp; QR</div>
                            <div className="text-[13px] text-[#77736D]">Dining tables &amp; QR printing</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('website')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <Globe className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Site Studio</div>
                            <div className="text-[13px] text-[#77736D]">Storefront branding &amp; content</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveWorkspace('owner', 'settings')}
                        className="p-4 rounded-xl bg-[#F7F4EE] border border-[#E2DBD0] hover:border-[#596B45] text-left flex items-center justify-between gap-3 transition-colors sm:col-span-2"
                      >
                        <div className="flex items-center gap-3">
                          <Settings className="w-5 h-5 text-[#596B45]" />
                          <div>
                            <div className="font-semibold text-[15px]">Venue Settings</div>
                            <div className="text-[13px] text-[#77736D]">Hours, contact &amp; restaurant config</div>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#77736D]" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
