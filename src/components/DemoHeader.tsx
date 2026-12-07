import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useDemo } from '../context/DemoContext';
import type { WorkspaceType, UserRole, OwnerTabType, MenuItem } from '../types';
import { formatTableLabel } from '../utils/tableDisplay';
import { getFoodSearchSuggestions } from '../utils/menuFilter';
import { SearchSuggestionsDropdown } from './menu/SearchSuggestionsDropdown';
import { BrandLogo } from './common/BrandLogo';
import { ModalDialog } from './common/ModalDialog';
import {
  Timer,
  BellRing,
  LayoutDashboard,
  QrCode,
  RotateCcw,
  ChevronDown,
  Home,
  Sliders,
  LogOut,
  LogIn,
  User,
  ClipboardList,
  Search,
  X,
  Check,
  AlertCircle,
  Clock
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
    getPermittedRouteForRole,
    resetDemoData,
    toastMessage,
    toastAction,
    dismissToast,
    notificationPopup,
    dismissNotificationPopup,
    getOrderRemainingSeconds,
    menuItems,
    requestedSearchQuery,
    setRequestedSearchQuery,
    setRequestedDetailItem
  } = useDemo();

  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(Boolean(requestedSearchQuery));
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [highlightedSuggestionIdx, setHighlightedSuggestionIdx] = useState(-1);
  const [, setTick] = useState(0);
  const tableMenuRef = useRef<HTMLDivElement>(null);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchWrapperRef = useRef<HTMLDivElement>(null);
  const mobileSearchWrapperRef = useRef<HTMLDivElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const hasScrolledForSearchRef = useRef(false);

  const { suggestions: searchSuggestions, totalMatches: totalSearchMatches } = useMemo(
    () => getFoodSearchSuggestions(menuItems, requestedSearchQuery || '', 6),
    [menuItems, requestedSearchQuery]
  );
  const hasViewAllSuggestionOption = Boolean(
    (requestedSearchQuery || '').trim() && totalSearchMatches > searchSuggestions.length
  );
  const totalSelectableSuggestions =
    searchSuggestions.length + (hasViewAllSuggestionOption ? 1 : 0);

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
    setSuggestionsOpen(false);
    setHighlightedSuggestionIdx(-1);
    setSearchOpen(false);
  };

  const scrollToMenuSection = () => {
    window.setTimeout(() => {
      const isMobile = window.innerWidth < 768;
      const target = document.getElementById(
        isMobile ? 'home-menu-mobile' : 'home-menu-desktop'
      );
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleHeaderSearchChange = (value: string) => {
    setRequestedSearchQuery(value ? value : null);
    setSuggestionsOpen(true);
    setHighlightedSuggestionIdx(-1);
    if (value.trim()) {
      if (activeWorkspace !== 'landing') {
        setActiveWorkspace('landing');
      }
      if (!hasScrolledForSearchRef.current) {
        hasScrolledForSearchRef.current = true;
        scrollToMenuSection();
      }
    } else {
      hasScrolledForSearchRef.current = false;
    }
  };

  const handleSelectSuggestion = (item: MenuItem) => {
    setSuggestionsOpen(false);
    setHighlightedSuggestionIdx(-1);
    desktopSearchInputRef.current?.blur();
    mobileSearchInputRef.current?.blur();
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    setRequestedDetailItem(item);
  };

  const handleViewAllSearchResults = () => {
    setSuggestionsOpen(false);
    setHighlightedSuggestionIdx(-1);
    desktopSearchInputRef.current?.blur();
    mobileSearchInputRef.current?.blur();
    if (activeWorkspace !== 'landing') {
      setActiveWorkspace('landing');
    }
    scrollToMenuSection();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!suggestionsOpen) {
        setSuggestionsOpen(true);
        if (totalSelectableSuggestions > 0) {
          setHighlightedSuggestionIdx(0);
        }
        return;
      }
      if (totalSelectableSuggestions > 0) {
        setHighlightedSuggestionIdx((prev) => (prev + 1) % totalSelectableSuggestions);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!suggestionsOpen) {
        setSuggestionsOpen(true);
        if (totalSelectableSuggestions > 0) {
          setHighlightedSuggestionIdx(totalSelectableSuggestions - 1);
        }
        return;
      }
      if (totalSelectableSuggestions > 0) {
        setHighlightedSuggestionIdx((prev) =>
          prev <= 0 ? totalSelectableSuggestions - 1 : prev - 1
        );
      }
    } else if (e.key === 'Enter') {
      if (suggestionsOpen && highlightedSuggestionIdx >= 0) {
        e.preventDefault();
        if (highlightedSuggestionIdx < searchSuggestions.length) {
          handleSelectSuggestion(searchSuggestions[highlightedSuggestionIdx]);
        } else if (hasViewAllSuggestionOption) {
          handleViewAllSearchResults();
        }
      } else if ((requestedSearchQuery || '').trim()) {
        e.preventDefault();
        handleViewAllSearchResults();
      }
    } else if (e.key === 'Escape') {
      if (suggestionsOpen) {
        e.preventDefault();
        e.stopPropagation();
        setSuggestionsOpen(false);
        setHighlightedSuggestionIdx(-1);
      }
    }
  };

  useEffect(() => {
    if (!tableMenuOpen && !toolsMenuOpen && !accountMenuOpen && !searchOpen && !suggestionsOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (tableMenuRef.current && !tableMenuRef.current.contains(e.target as Node)) {
        setTableMenuOpen(false);
      }
      if (toolsMenuRef.current && !toolsMenuRef.current.contains(e.target as Node)) {
        setToolsMenuOpen(false);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
      const inDesktopSearch = desktopSearchWrapperRef.current?.contains(e.target as Node);
      const inMobileSearch = mobileSearchWrapperRef.current?.contains(e.target as Node);
      if (!inDesktopSearch && !inMobileSearch) {
        setSuggestionsOpen(false);
        setHighlightedSuggestionIdx(-1);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTableMenuOpen(false);
        setToolsMenuOpen(false);
        setAccountMenuOpen(false);
        if (suggestionsOpen) {
          setSuggestionsOpen(false);
          setHighlightedSuggestionIdx(-1);
        } else if (searchOpen) {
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
  }, [tableMenuOpen, toolsMenuOpen, accountMenuOpen, searchOpen, suggestionsOpen, setRequestedSearchQuery]);

  const isSimplifiedLandingHeader = activeWorkspace === 'landing';
  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );

  const incomingCount = orders.filter((o) => o.status === 'pending').length;
  const activeOrder = orders.find(
    (o) => o.id === activeOrderId && o.status !== 'CANCELLED' && o.status !== 'rejected'
  );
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
      badge: !isOperationsUser && cartCount > 0 ? cartCount : undefined,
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
      group: 'guest',
      roles: ['customer']
    },
    {
      id: 'waiter',
      label: 'Staff Station',
      icon: <BellRing className="w-4 h-4" />,
      badge: incomingCount > 0 ? incomingCount : undefined,
      badgeTone: 'alert',
      group: 'operations',
      roles: ['admin', 'manager', 'staff']
    },
    {
      id: 'owner',
      label: 'Dashboard',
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
    }
  ];

  const workspaces = allWorkspaces.filter((w) => {
    if (w.id === 'tracking') {
      // Customer Order tab is strictly for customers and public guest visitors
      return !isOperationsUser;
    }
    return w.group === 'guest' || (authUser && (!w.roles || w.roles.includes(authUser.role)));
  });

  const handleSelectWorkspace = (ws: WorkspaceType, tab?: OwnerTabType) => {
    setActiveWorkspace(ws, tab);
  };

  return (
    <>
      {toastMessage && !notificationPopup && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 sm:top-24 left-1/2 -translate-x-1/2 z-[9999] w-[min(calc(100vw-2rem),26rem)] bg-[#20201E] text-[#F7F4EE] px-4 py-3 rounded-xl shadow-[0_12px_32px_rgba(32,32,30,0.22)] border border-[#B69A63]/40 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#B69A63] shrink-0" />
            <p className="text-[14px] font-medium leading-snug text-[#F7F4EE]">
              {toastMessage}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {toastAction && (
              <button
                type="button"
                onClick={() => {
                  const act = toastAction;
                  dismissToast();
                  act.onClick();
                }}
                className="px-3 py-1 rounded-lg bg-[#B69A63] hover:bg-[#C6AA73] text-[#20201E] text-[12px] font-bold uppercase tracking-[0.08em] transition-colors"
              >
                {toastAction.label}
              </button>
            )}
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 rounded-lg text-[#A9A39A] hover:text-[#F7F4EE] hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {notificationPopup && (
        <ModalDialog
          open={Boolean(notificationPopup)}
          onClose={dismissNotificationPopup}
          labelledBy="centered-notification-title"
          maxWidthClass="max-w-sm"
        >
          <div className="w-[min(calc(100vw-2rem),24rem)] mx-auto bg-[#F7F4EE] text-[#20201E] rounded-xl border border-[#E2DBD0] shadow-[0_20px_50px_rgba(32,32,30,0.28)] p-6 sm:p-7 text-center space-y-5">
            <div
              className={`w-11 h-11 rounded-full mx-auto flex items-center justify-center border ${
                notificationPopup.tone === 'error'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : notificationPopup.tone === 'warning'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : notificationPopup.tone === 'info'
                      ? 'bg-[#EDE7DC] text-[#493528] border-[#B69A63]/40'
                      : 'bg-[#596B45]/12 text-[#596B45] border-[#596B45]/30'
              }`}
            >
              {notificationPopup.tone === 'error' || notificationPopup.tone === 'warning' ? (
                <AlertCircle className="w-5 h-5" />
              ) : notificationPopup.tone === 'info' ? (
                <Clock className="w-5 h-5" />
              ) : (
                <Check className="w-5 h-5" />
              )}
            </div>

            <div className="space-y-1.5">
              <h1
                id="centered-notification-title"
                className="font-display text-2xl font-semibold text-[#20201E] leading-tight"
              >
                {notificationPopup.title}
              </h1>
              <p className="text-[15px] text-[#493528] font-medium leading-relaxed">
                {notificationPopup.message}
              </p>
              {notificationPopup.subtext && (
                <p className="text-[13px] font-mono text-[#77736D] pt-0.5">
                  {notificationPopup.subtext}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              {notificationPopup.primaryAction && (
                <button
                  type="button"
                  onClick={() => {
                    const action = notificationPopup.primaryAction;
                    dismissNotificationPopup();
                    action?.onClick();
                  }}
                  className="btn-editorial-primary w-full sm:w-auto sm:min-w-[130px]"
                >
                  {notificationPopup.primaryAction.label}
                </button>
              )}
              <button
                type="button"
                onClick={dismissNotificationPopup}
                className={`${
                  notificationPopup.primaryAction ? 'btn-editorial-secondary' : 'btn-editorial-primary'
                } w-full sm:w-auto sm:min-w-[110px]`}
              >
                {notificationPopup.secondaryLabel || 'Close'}
              </button>
            </div>
          </div>
        </ModalDialog>
      )}

      <header className="sticky top-0 z-50 bg-[#20201E] text-[#F7F4EE] border-b border-white/10 shadow-[0_1px_12px_rgba(32,32,30,0.12)] select-none">
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-10">
          <div className="flex items-center justify-between h-16 sm:h-[72px] gap-3 sm:gap-4 min-w-0">
            {/* Official ADUKKALA Brand Mark */}
            <button
              type="button"
              onClick={() => handleSelectWorkspace('landing')}
              className="flex items-center gap-3 text-left shrink-0"
              title="ADUKKALA | അടുക്കള Home"
            >
              <BrandLogo tone="light" size="sm" />
            </button>

            {/* Desktop Primary Navigation */}
            {!isSimplifiedLandingHeader ? (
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
            ) : (
              isOperationsUser &&
              authUser && (
                <nav aria-label="Primary" className="hidden lg:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = getPermittedRouteForRole(authUser.role);
                      handleSelectWorkspace(target.workspace, target.ownerTab);
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-semibold bg-[#596B45] hover:bg-[#495A37] text-[#F7F4EE] transition-colors shadow-sm"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#B69A63]" />
                    <span>Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectWorkspace('waiter')}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-medium bg-white/[0.08] hover:bg-white/[0.15] text-[#F7F4EE] border border-white/15 transition-colors"
                  >
                    <BellRing className="w-4 h-4 text-[#B69A63]" />
                    <span>Staff Station</span>
                  </button>
                </nav>
              )
            )}

            {/* Right Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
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
              <div ref={desktopSearchWrapperRef} className="relative hidden sm:block">
                <div
                  className={`flex items-center h-[38px] overflow-hidden rounded-xl border transition-all duration-200 ease-out ${
                    searchOpen
                      ? 'w-56 md:w-64 lg:w-72 bg-white/[0.1] border-[#B69A63]/60 px-2.5 gap-2'
                      : 'w-[38px] bg-white/[0.07] hover:bg-white/[0.14] border-white/15 justify-center'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (searchOpen) {
                        desktopSearchInputRef.current?.focus();
                        setSuggestionsOpen(true);
                      } else {
                        setSearchOpen(true);
                        setSuggestionsOpen(true);
                      }
                    }}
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
                        type="text"
                        role="combobox"
                        aria-autocomplete="list"
                        aria-expanded={suggestionsOpen}
                        aria-controls="desktop-search-suggestions"
                        aria-activedescendant={
                          suggestionsOpen && highlightedSuggestionIdx >= 0
                            ? `desktop-search-suggestions-option-${highlightedSuggestionIdx}`
                            : undefined
                        }
                        inputMode="search"
                        enterKeyHint="search"
                        value={requestedSearchQuery || ''}
                        onFocus={() => setSuggestionsOpen(true)}
                        onClick={() => setSuggestionsOpen(true)}
                        onKeyDown={handleSearchKeyDown}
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

                <SearchSuggestionsDropdown
                  id="desktop-search-suggestions"
                  variant="desktop"
                  isOpen={searchOpen && suggestionsOpen}
                  query={requestedSearchQuery || ''}
                  suggestions={searchSuggestions}
                  totalMatches={totalSearchMatches}
                  highlightedIndex={highlightedSuggestionIdx}
                  onHighlightIndex={setHighlightedSuggestionIdx}
                  onSelectSuggestion={handleSelectSuggestion}
                  onViewAllResults={handleViewAllSearchResults}
                />
              </div>

              {!isOperationsUser && (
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
              )}

              {!isSimplifiedLandingHeader && isOperationsUser && authUser && (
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
                      <button
                        type="button"
                        onClick={() => {
                          setToolsMenuOpen(false);
                          if (window.confirm('Clear current browser selection draft?')) {
                            resetDemoData();
                          }
                        }}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-rose-300 hover:bg-rose-950/50 flex items-center gap-2.5 transition-colors"
                      >
                        <RotateCcw className="w-4 h-4" />
                        <span>Reset Draft</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Desktop Login / Authenticated Account Control */}
              <div className="hidden lg:block relative shrink-0" ref={accountMenuRef}>
                {authUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((prev) => !prev)}
                      aria-expanded={accountMenuOpen}
                      aria-haspopup="menu"
                      className="flex items-center gap-2 text-[14px] bg-white/[0.08] hover:bg-white/[0.15] text-[#F7F4EE] px-3.5 py-2 rounded-xl border border-white/15 transition-colors font-medium max-w-[200px]"
                    >
                      <User className="w-4 h-4 text-[#B69A63] shrink-0" />
                      <span className="truncate">{authUser.name}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#D6D0C4] shrink-0" />
                    </button>

                    {accountMenuOpen && (
                      <div
                        role="menu"
                        className="absolute top-full right-0 mt-2.5 w-60 bg-[#20201E] border border-white/15 rounded-2xl shadow-2xl p-2 z-50 space-y-1"
                      >
                        <div className="px-3.5 py-2 border-b border-white/10">
                          <p className="text-[13px] font-semibold text-[#F7F4EE] truncate">{authUser.name}</p>
                          <p className="text-[11px] uppercase tracking-wider text-[#B69A63]">{authUser.role}</p>
                        </div>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setActiveWorkspace('profile');
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                        >
                          <User className="w-4 h-4 text-[#B69A63]" />
                          <span>My Profile</span>
                        </button>

                        {authUser.role === 'customer' && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setAccountMenuOpen(false);
                              setActiveWorkspace('tracking');
                            }}
                            className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                          >
                            <ClipboardList className="w-4 h-4 text-[#B69A63]" />
                            <span>My Orders</span>
                          </button>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            void logoutStaff();
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-xl text-[14px] text-rose-300 hover:bg-rose-950/50 flex items-center gap-2.5 transition-colors border-t border-white/10 mt-1 pt-2.5"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Logout</span>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveWorkspace('login')}
                    className="flex items-center gap-2 text-[14px] bg-[#B69A63] hover:bg-[#C6AA73] text-[#20201E] px-4 py-2 rounded-xl transition-colors font-semibold shadow-sm"
                  >
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>Login</span>
                  </button>
                )}
              </div>

              {isOperationsUser && authUser && (
                <button
                  type="button"
                  onClick={() => void logoutStaff()}
                  className="lg:hidden flex items-center gap-1.5 text-[13px] sm:text-[14px] bg-white/[0.07] hover:bg-rose-950/60 text-[#F7F4EE] px-3 py-1.5 sm:py-2 rounded-xl border border-white/15 transition-colors font-medium"
                  title={`Logout ${authUser.name}`}
                >
                  <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#D6D0C4]" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Expandable Search Row (< 640px) */}
          <div
            className={`sm:hidden transition-all duration-200 ease-out ${
              searchOpen
                ? 'max-h-24 opacity-100 pb-3 overflow-visible'
                : 'max-h-0 opacity-0 pointer-events-none overflow-hidden'
            }`}
          >
            <div ref={mobileSearchWrapperRef} className="relative">
              <div className="flex items-center gap-2 bg-white/[0.09] border border-[#B69A63]/50 rounded-xl px-3 py-2">
                <Search className="w-4 h-4 text-[#B69A63] shrink-0" />
                <input
                  ref={mobileSearchInputRef}
                  type="text"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={suggestionsOpen}
                  aria-controls="mobile-search-suggestions"
                  aria-activedescendant={
                    suggestionsOpen && highlightedSuggestionIdx >= 0
                      ? `mobile-search-suggestions-option-${highlightedSuggestionIdx}`
                      : undefined
                  }
                  inputMode="search"
                  enterKeyHint="search"
                  value={requestedSearchQuery || ''}
                  onFocus={() => setSuggestionsOpen(true)}
                  onClick={() => setSuggestionsOpen(true)}
                  onKeyDown={handleSearchKeyDown}
                  onChange={(e) => handleHeaderSearchChange(e.target.value)}
                  placeholder="Search biryani, appam, sadya..."
                  aria-label="Search Kerala dishes"
                  className="w-full min-w-0 bg-transparent text-[14px] text-[#F7F4EE] placeholder:text-[#A9A39A] focus:outline-none"
                />
                {requestedSearchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      handleHeaderSearchChange('');
                      mobileSearchInputRef.current?.focus();
                    }}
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

              <SearchSuggestionsDropdown
                id="mobile-search-suggestions"
                variant="mobile"
                isOpen={searchOpen && suggestionsOpen}
                query={requestedSearchQuery || ''}
                suggestions={searchSuggestions}
                totalMatches={totalSearchMatches}
                highlightedIndex={highlightedSuggestionIdx}
                onHighlightIndex={setHighlightedSuggestionIdx}
                onSelectSuggestion={handleSelectSuggestion}
                onViewAllResults={handleViewAllSearchResults}
              />
            </div>
          </div>
        </div>
      </header>
    </>
  );
};
