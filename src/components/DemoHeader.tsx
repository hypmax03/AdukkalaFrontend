import React, { useState, useEffect, useRef } from 'react';
import { useDemo } from '../context/DemoContext';
import type { WorkspaceType } from '../types';
import { BrandLogo } from './common/BrandLogo';
import {
  Timer,
  BellRing,
  LayoutDashboard,
  QrCode,
  Globe,
  RotateCcw,
  Sparkles,
  Zap,
  ChevronDown,
  Home,
  Menu,
  X,
  User,
  Sliders,
  LogIn,
  LogOut
} from 'lucide-react';

export const DemoHeader: React.FC = () => {
  const {
    activeWorkspace,
    setActiveWorkspace,
    currentTable,
    setCurrentTable,
    tables,
    orders,
    activeOrderId,
    cart,
    guestProfile,
    authUser,
    logoutStaff,
    simulateIncomingOrder,
    expireOrderTimer,
    resetDemoData,
    toastMessage,
    getOrderRemainingSeconds
  } = useDemo();

  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [, setTick] = useState(0);
  const tableMenuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!tableMenuOpen && !toolsMenuOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (tableMenuRef.current && !tableMenuRef.current.contains(e.target as Node)) {
        setTableMenuOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTableMenuOpen(false);
        setToolsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [tableMenuOpen, toolsMenuOpen]);

  const incomingCount = orders.filter((o) => o.status === 'pending').length;
  const activeOrder = orders.find((o) => o.id === activeOrderId);
  const remainingSeconds = activeOrder ? getOrderRemainingSeconds(activeOrder) : 0;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const allWorkspaces: {
    id: WorkspaceType;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: 'gold' | 'olive' | 'alert';
    group: 'guest' | 'operations';
    roles?: ('admin' | 'manager' | 'staff')[];
    ownerTab?: 'overview' | 'orders' | 'menu' | 'reviews';
  }[] = [
      {
        id: 'landing',
        label: 'Home',
        icon: <Home className="w-4 h-4" />,
        badge: cartCount > 0 ? cartCount : undefined,
        badgeTone: 'gold',
        group: 'guest'
      },
      {
        id: 'tracking',
        label: 'Orders',
        icon: <Timer className="w-4 h-4" />,
        badge:
          remainingSeconds > 0
            ? `${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`
            : activeOrder
              ? 'Live'
              : undefined,
        badgeTone: remainingSeconds > 0 ? 'gold' : 'olive',
        group: 'guest'
      },
      {
        id: 'waiter',
        label: 'Staff Terminal',
        icon: <BellRing className="w-4 h-4" />,
        badge: incomingCount > 0 ? incomingCount : undefined,
        badgeTone: 'alert',
        group: 'operations',
        roles: ['staff']
      },
      {
        id: 'owner',
        label: authUser?.role === 'staff' ? 'All Orders' : authUser?.role === 'manager' ? 'Manager' : 'Admin',
        icon: <LayoutDashboard className="w-4 h-4" />,
        group: 'operations',
        roles: ['admin', 'manager', 'staff'],
        ownerTab: authUser?.role === 'admin' ? 'overview' : 'orders'
      },
      {
        id: 'qr',
        label: 'Tables & QR',
        icon: <QrCode className="w-4 h-4" />,
        group: 'operations',
        roles: ['admin', 'manager']
      },
      {
        id: 'website',
        label: 'Studio',
        icon: <Globe className="w-4 h-4" />,
        group: 'operations',
        roles: ['admin']
      }
    ];

  const workspaces = allWorkspaces.filter(
    (w) => w.group === 'guest' || (authUser && (!w.roles || w.roles.includes(authUser.role)))
  );

  const handleSelectWorkspace = (
    ws: WorkspaceType,
    tab?: 'overview' | 'orders' | 'menu' | 'reviews'
  ) => {
    setActiveWorkspace(ws, tab);
    setMobileMenuOpen(false);
  };

  return (
    <>
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-24 right-5 z-[9999] max-w-md bg-[#20201E] text-[#F7F4EE] px-6 py-4 rounded-2xl shadow-2xl border border-[#B69A63]/50 flex items-center gap-3.5"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#B69A63] shrink-0" />
          <p className="text-[15px] font-medium leading-snug">{toastMessage}</p>
        </div>
      )}

      <header className="sticky top-0 z-50 bg-[#20201E]/95 backdrop-blur-md text-[#F7F4EE] border-b border-white/10 select-none">
        <div className="max-w-[1480px] mx-auto px-4 md:px-8 lg:px-[5%]">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-3">
            {/* Official ADUKKALA Brand Mark */}
            <button
              type="button"
              onClick={() => handleSelectWorkspace('landing')}
              className="flex items-center gap-3 text-left shrink-0"
              title="ADUKKALA | അടുക്കള Home"
            >
              <BrandLogo tone="light" size="sm" />
            </button>

            {/* Desktop Navigation */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-1.5 xl:gap-2.5">
              {workspaces.map((ws, idx) => {
                const isActive = activeWorkspace === ws.id;
                const isFirstOps =
                  idx > 0 && ws.group === 'operations' && workspaces[idx - 1].group === 'guest';
                return (
                  <React.Fragment key={ws.id}>
                    {isFirstOps && <span aria-hidden="true" className="h-5 w-px bg-white/15 mx-1.5" />}
                    <button
                      type="button"
                      onClick={() => handleSelectWorkspace(ws.id, ws.ownerTab)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[15px] xl:text-[16px] font-medium whitespace-nowrap transition-colors ${isActive
                        ? 'bg-[#596B45] text-[#F7F4EE]'
                        : 'text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/[0.08]'
                        }`}
                    >
                      {ws.icon}
                      <span>{ws.label}</span>
                      {ws.badge !== undefined && (
                        <span
                          className={`text-[12px] px-2 py-0.5 rounded-full font-semibold leading-none ${ws.badgeTone === 'gold'
                            ? 'bg-[#B69A63] text-[#20201E]'
                            : ws.badgeTone === 'alert'
                              ? 'bg-rose-600 text-white'
                              : 'bg-white/20 text-[#F7F4EE]'
                            }`}
                        >
                          {ws.badge}
                        </span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>

            {/* Right Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <div className="relative" ref={tableMenuRef}>
                <button
                  type="button"
                  onClick={() => setTableMenuOpen((prev) => !prev)}
                  aria-expanded={tableMenuOpen}
                  aria-haspopup="listbox"
                  className="flex items-center gap-1 text-[12px] sm:text-[14px] bg-white/[0.07] hover:bg-white/[0.14] text-[#F7F4EE] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-white/15 transition-colors font-medium"
                >
                  <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#B69A63]" />
                  <span>T-{currentTable}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B69A63] transition-transform ${tableMenuOpen ? 'rotate-180' : ''
                      }`}
                  />
                </button>

                {tableMenuOpen && (
                  <div className="absolute top-full right-0 mt-2.5 w-64 bg-[#20201E] border border-white/15 rounded-2xl shadow-2xl py-2.5 z-50">
                    <div className="px-4 py-2.5 text-[12px] uppercase tracking-[0.16em] font-semibold text-[#B69A63] border-b border-white/10">
                      Select Dining Table
                    </div>
                    <div className="max-h-72 overflow-y-auto py-1.5">
                      {tables.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setCurrentTable(t.id);
                            setTableMenuOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-[14px] flex items-center justify-between transition-colors ${currentTable === t.id
                            ? 'bg-[#596B45]/45 text-[#F7F4EE] font-semibold'
                            : 'text-[#D6D0C4] hover:bg-white/[0.07]'
                            }`}
                        >
                          <span>{t.label}</span>
                          <span className="text-[12px] text-[#A9A39A]">{t.section}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="hidden lg:flex items-center gap-2">
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => void logoutStaff()}
                    className="flex items-center gap-2 text-[14px] bg-white/[0.07] hover:bg-rose-950/60 text-[#F7F4EE] px-3.5 py-2 rounded-xl border border-white/15 transition-colors font-medium"
                    title={`Signed in as ${authUser.email}`}
                  >
                    <span className="uppercase text-[11px] font-bold px-2 py-0.5 rounded bg-[#B69A63] text-[#20201E]">
                      {authUser.role}
                    </span>
                    <LogOut className="w-4 h-4 text-[#D6D0C4]" />
                    <span>Logout</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSelectWorkspace('login')}
                    className="flex items-center gap-2 text-[14px] bg-white/[0.07] hover:bg-white/[0.14] text-[#F7F4EE] px-3.5 py-2 rounded-xl border border-white/15 transition-colors font-medium"
                  >
                    <LogIn className="w-4 h-4 text-[#B69A63]" />
                    <span>Staff Login</span>
                  </button>
                )}
              </div>

              {authUser && (
                <div className="relative hidden lg:block" ref={toolsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setToolsMenuOpen((prev) => !prev)}
                    aria-expanded={toolsMenuOpen}
                    aria-label="Operations controls"
                    className="flex items-center gap-2 text-[15px] bg-white/[0.07] hover:bg-white/[0.14] text-[#F7F4EE] px-4 py-2.5 rounded-xl border border-white/15 transition-colors font-medium"
                  >
                    <Sliders className="w-4 h-4 text-[#B69A63]" />
                    <span className="hidden xl:inline">Controls</span>
                  </button>

                  {toolsMenuOpen && (
                    <div className="absolute top-full right-0 mt-2.5 w-72 bg-[#20201E] border border-white/15 rounded-2xl shadow-2xl p-2.5 z-50 space-y-1.5">
                      {activeOrder && remainingSeconds > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            expireOrderTimer(activeOrder.id);
                            setToolsMenuOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] bg-[#B69A63]/15 hover:bg-[#B69A63]/25 text-[#E8D7B4] flex items-center gap-2.5 transition-colors"
                        >
                          <Zap className="w-4 h-4 text-[#B69A63]" />
                          <span>Expire 2m Timer Now</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          simulateIncomingOrder();
                          setToolsMenuOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                      >
                        <Sparkles className="w-4 h-4 text-[#B69A63]" />
                        <span>Simulate Incoming Order</span>
                      </button>

                      {guestProfile.isSignedIn && (
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectWorkspace('tracking');
                            setToolsMenuOpen(false);
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                        >
                          <User className="w-4 h-4 text-[#B69A63]" />
                          <span>Guest Pass: {guestProfile.name || 'Active'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          if (window.confirm('Clear current browser selection draft?')) {
                            resetDemoData();
                          }
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-rose-300 hover:bg-rose-950/50 flex items-center gap-2.5 transition-colors border-t border-white/10 mt-1 pt-2.5"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reset Draft</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="lg:hidden p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-[#F7F4EE] transition-colors"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#20201E] px-5 py-6 space-y-6">
            <div>
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold mb-3 px-2">
                Guest Experience
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {workspaces
                  .filter((w) => w.group === 'guest')
                  .map((ws) => {
                    const isActive = activeWorkspace === ws.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => handleSelectWorkspace(ws.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-[16px] font-medium transition-colors ${isActive
                          ? 'bg-[#596B45] text-[#F7F4EE]'
                          : 'text-[#D6D0C4] hover:bg-white/[0.06]'
                          }`}
                      >
                        <span className="flex items-center gap-3">
                          {ws.icon}
                          <span>{ws.label}</span>
                        </span>
                        {ws.badge !== undefined && (
                          <span className="text-[13px] px-2.5 py-0.5 rounded-full bg-[#B69A63] text-[#20201E] font-semibold">
                            {ws.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="border-t border-white/10 pt-5">
              <div className="text-[12px] uppercase tracking-[0.18em] text-[#B69A63] font-semibold mb-3 px-2">
                {authUser ? `Signed In · ${authUser.name} (${authUser.role.toUpperCase()})` : 'Staff & Admin Portal'}
              </div>
              {authUser ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {workspaces
                      .filter((w) => w.group === 'operations')
                      .map((ws) => {
                        const isActive = activeWorkspace === ws.id;
                        return (
                          <button
                            key={ws.id}
                            type="button"
                            onClick={() => handleSelectWorkspace(ws.id, ws.ownerTab)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`flex items-center justify-between px-4 py-3.5 rounded-xl text-[15px] font-medium transition-colors ${isActive
                              ? 'bg-[#596B45] text-[#F7F4EE]'
                              : 'text-[#D6D0C4] hover:bg-white/[0.06]'
                              }`}
                          >
                            <span className="flex items-center gap-2.5">
                              {ws.icon}
                              <span>{ws.label}</span>
                            </span>
                            {ws.badge !== undefined && (
                              <span className="text-[12px] px-2 py-0.5 rounded-full bg-rose-600 text-white font-semibold">
                                {ws.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void logoutStaff();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-rose-950/50 border border-rose-500/35 text-rose-200 text-[15px] font-medium flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectWorkspace('login')}
                  className="w-full py-3.5 px-4 rounded-xl bg-white/[0.08] text-[#F7F4EE] text-[15px] font-semibold flex items-center justify-center gap-2"
                >
                  <LogIn className="w-4 h-4 text-[#B69A63]" />
                  <span>Staff / Manager / Admin Login</span>
                </button>
              )}
            </div>

            {authUser && (
              <div className="border-t border-white/10 pt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    simulateIncomingOrder();
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 py-3.5 px-4 rounded-xl bg-white/[0.08] text-[15px] font-medium text-[#F7F4EE] flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-[#B69A63]" />
                  <span>+ Simulate Order</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Clear current selection draft?')) {
                      resetDemoData();
                      setMobileMenuOpen(false);
                    }
                  }}
                  className="py-3.5 px-5 rounded-xl border border-white/15 text-[15px] text-[#D6D0C4] flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>
        )}
      </header>
    </>
  );
};
