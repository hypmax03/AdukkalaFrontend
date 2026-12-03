import React, { useState, useEffect, useRef } from 'react';
import { useDemo } from '../context/DemoContext';
import type { WorkspaceType, UserRole, OwnerTabType } from '../types';
import { formatTableLabel } from '../utils/tableDisplay';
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
  Sliders,
  LogOut,
  Search,
  X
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
    authUser,
    logoutStaff,
    simulateIncomingOrder,
    expireOrderTimer,
    resetDemoData,
    toastMessage,
    getOrderRemainingSeconds,
    requestedSearchQuery,
    setRequestedSearchQuery
  } = useDemo();

  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(requestedSearchQuery));
  const [, setTick] = useState(0);
  const tableMenuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const hasScrolledForSearchRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!searchOpen) {
      hasScrolledForSearchRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (window.innerWidth >= 640) {
        desktopSearchInputRef.current?.focus();
      } else {
        mobileSearchInputRef.current?.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  const handleCloseSearch = () => {
    setRequestedSearchQuery(null);
    setSearchOpen(false);
  };

  const handleHeaderSearchChange = (value: string) => {
    setRequestedSearchQuery(value ? value : null);
    if (value.trim()) {
      if (activeWorkspace !== 'landing') {
        setActiveWorkspace('landing');
      }
      if (!hasScrolledForSearchRef.current) {
        hasScrolledForSearchRef.current = true;
        window.setTimeout(() => {
          const isMobile = window.innerWidth < 768;
          const target = document.getElementById(
            isMobile ? 'home-menu-mobile' : 'home-menu-desktop'
          );
          target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } else {
      hasScrolledForSearchRef.current = false;
    }
  };

  useEffect(() => {
    if (!tableMenuOpen && !toolsMenuOpen && !searchOpen) return;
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
        if (searchOpen) {
          setRequestedSearchQuery(null);
          setSearchOpen(false);
        }
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [tableMenuOpen, toolsMenuOpen, searchOpen, setRequestedSearchQuery]);

  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );

  const incomingCount = orders.filter((o) => o.status === 'pending').length;
  const activeOrder = orders.find((o) => o.id === activeOrderId);
  const remainingSeconds = activeOrder ? getOrderRemainingSeconds(activeOrder) : 0;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const tableDisplayLabel = formatTableLabel(currentTable);

  const allWorkspaces: {
    id: WorkspaceType;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
    badgeTone?: 'gold' | 'olive' | 'alert';
    group: 'guest' | 'operations';
    roles?: UserRole[];
    ownerTab?: OwnerTabType;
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

  const handleSelectWorkspace = (ws: WorkspaceType, tab?: OwnerTabType) => {
    setActiveWorkspace(ws, tab);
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
                      className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[15px] xl:text-[16px] font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[#596B45] text-[#F7F4EE]'
                          : 'text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/[0.08]'
                      }`}
                    >
                      {ws.icon}
                      <span>{ws.label}</span>
                      {ws.badge !== undefined && (
                        <span
                          className={`text-[12px] px-2 py-0.5 rounded-full font-semibold leading-none ${
                            ws.badgeTone === 'gold'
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
            <div className="flex items-center gap-2 shrink-0">
              {/* Mobile Search Trigger Icon (< 640px) */}
              <button
                type="button"
                onClick={() => (searchOpen ? handleCloseSearch() : setSearchOpen(true))}
                aria-expanded={searchOpen}
                aria-label={searchOpen ? 'Close menu search' : 'Search menu'}
                className={`sm:hidden p-2 rounded-xl border transition-colors ${
                  searchOpen || requestedSearchQuery
                    ? 'bg-[#596B45] border-[#596B45] text-[#F7F4EE]'
                    : 'bg-white/[0.07] hover:bg-white/[0.14] border-white/15 text-[#F7F4EE]'
                }`}
              >
                {searchOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Search className="w-4 h-4 text-[#B69A63]" />
                )}
              </button>

              {/* Tablet & Desktop Expandable Search (>= 640px) */}
              <div
                className={`hidden sm:flex items-center h-[38px] overflow-hidden rounded-xl border transition-all duration-200 ease-out ${
                  searchOpen
                    ? 'w-56 md:w-64 bg-white/[0.1] border-[#B69A63]/60 px-2.5 gap-2'
                    : 'w-[38px] bg-white/[0.07] hover:bg-white/[0.14] border-white/15 justify-center'
                }`}
              >
                <button
                  type="button"
                  onClick={() => (searchOpen ? desktopSearchInputRef.current?.focus() : setSearchOpen(true))}
                  aria-expanded={searchOpen}
                  aria-label="Search menu"
                  className="shrink-0 p-1.5 text-[#F7F4EE] flex items-center justify-center"
                >
                  <Search className="w-4 h-4 text-[#B69A63]" />
                </button>

                {searchOpen && (
                  <>
                    <input
                      ref={desktopSearchInputRef}
                      type="search"
                      value={requestedSearchQuery || ''}
                      onChange={(e) => handleHeaderSearchChange(e.target.value)}
                      placeholder="Search dishes..."
                      aria-label="Search Kerala dishes"
                      className="w-full min-w-0 bg-transparent text-[13px] md:text-[14px] text-[#F7F4EE] placeholder:text-[#A9A39A] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleCloseSearch}
                      aria-label="Clear and close search"
                      className="shrink-0 p-1 rounded-lg text-[#D6D0C4] hover:text-[#F7F4EE] hover:bg-white/10 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>

              <div className="relative" ref={tableMenuRef}>
                <button
                  type="button"
                  onClick={() => setTableMenuOpen((prev) => !prev)}
                  aria-expanded={tableMenuOpen}
                  aria-haspopup="listbox"
                  className="flex items-center gap-1.5 text-[13px] sm:text-[14px] bg-white/[0.07] hover:bg-white/[0.14] text-[#F7F4EE] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border border-white/15 transition-colors font-medium whitespace-nowrap"
                >
                  <span
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                      tableDisplayLabel ? 'bg-[#B69A63]' : 'bg-white/40'
                    }`}
                  />
                  <span>{tableDisplayLabel || 'Select Table'}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B69A63] transition-transform ${
                      tableMenuOpen ? 'rotate-180' : ''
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
                          className={`w-full text-left px-4 py-2.5 text-[14px] flex items-center justify-between transition-colors ${
                            currentTable === t.id
                              ? 'bg-[#596B45]/45 text-[#F7F4EE] font-semibold'
                              : 'text-[#D6D0C4] hover:bg-white/[0.07]'
                          }`}
                        >
                          <span>{formatTableLabel(t.id)}</span>
                          <span className="text-[12px] text-[#A9A39A]">{t.section}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {isOperationsUser && authUser && (
                <>
                  <div className="relative hidden lg:block" ref={toolsMenuRef}>
                    <button
                      type="button"
                      onClick={() => setToolsMenuOpen((prev) => !prev)}
                      aria-expanded={toolsMenuOpen}
                      aria-label="Operations controls"
                      className="flex items-center gap-2 text-[14px] bg-white/[0.07] hover:bg-white/[0.14] text-[#F7F4EE] px-3.5 py-2 rounded-xl border border-white/15 transition-colors font-medium"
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

                  <button
                    type="button"
                    onClick={() => void logoutStaff()}
                    className="flex items-center gap-1.5 text-[13px] sm:text-[14px] bg-white/[0.07] hover:bg-rose-950/60 text-[#F7F4EE] px-3 py-1.5 sm:py-2 rounded-xl border border-white/15 transition-colors font-medium"
                    title={`Logout ${authUser.name}`}
                  >
                    <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D6D0C4]" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile Expandable Search Row (< 640px) */}
          <div
            className={`sm:hidden overflow-hidden transition-all duration-200 ease-out ${
              searchOpen ? 'max-h-20 opacity-100 pb-3' : 'max-h-0 opacity-0 pointer-events-none'
            }`}
          >
            <div className="flex items-center gap-2 bg-white/[0.09] border border-[#B69A63]/50 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-[#B69A63] shrink-0" />
              <input
                ref={mobileSearchInputRef}
                type="search"
                value={requestedSearchQuery || ''}
                onChange={(e) => handleHeaderSearchChange(e.target.value)}
                placeholder="Search biryani, appam, sadya..."
                aria-label="Search Kerala dishes"
                className="w-full min-w-0 bg-transparent text-[14px] text-[#F7F4EE] placeholder:text-[#A9A39A] focus:outline-none"
              />
              {requestedSearchQuery && (
                <button
                  type="button"
                  onClick={() => handleHeaderSearchChange('')}
                  className="text-[12px] font-semibold text-[#B69A63] shrink-0 px-1"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={handleCloseSearch}
                aria-label="Close search"
                className="p-1 rounded-lg text-[#D6D0C4] hover:text-[#F7F4EE] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
