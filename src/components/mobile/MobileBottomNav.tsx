import React, { useState, useEffect, useRef } from 'react';
import { useDemo } from '../../context/DemoContext';
import { Home, ClipboardList, User, LayoutDashboard, LogOut } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const {
    activeWorkspace,
    setActiveWorkspace,
    cart,
    orders,
    currentTable,
    authUser,
    getPermittedRouteForRole,
    logoutStaff
  } = useDemo();

  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [accountMenuOpen]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const tableOrderCount = currentTable
    ? orders.filter((o) => o.tableNumber === currentTable).length
    : 0;

  const isAccountActive =
    activeWorkspace === 'login' ||
    activeWorkspace === 'profile' ||
    activeWorkspace === 'owner' ||
    activeWorkspace === 'waiter' ||
    activeWorkspace === 'qr' ||
    activeWorkspace === 'website';

  const handleAccountTap = () => {
    if (authUser) {
      setAccountMenuOpen((prev) => !prev);
    } else {
      setAccountMenuOpen(false);
      setActiveWorkspace('login');
    }
  };

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F7F4EE]/95 backdrop-blur-md border-t border-[#E2DBD0] shadow-[0_-4px_20px_rgba(32,32,30,0.06)]"
    >
      <div ref={menuRef} className="relative grid grid-cols-3 h-16 max-w-lg mx-auto px-1">
        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            setActiveWorkspace('landing');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeWorkspace === 'landing' ? 'text-[#596B45] font-semibold' : 'text-[#77736D]'
          }`}
        >
          <div className="relative">
            <Home className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#B69A63] text-[#20201E] text-[10px] font-mono font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountMenuOpen(false);
            setActiveWorkspace('tracking');
          }}
          className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            activeWorkspace === 'tracking' ? 'text-[#596B45] font-semibold' : 'text-[#77736D]'
          }`}
        >
          <div className="relative">
            <ClipboardList className="w-5 h-5" />
            {tableOrderCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#596B45] text-[#F7F4EE] text-[10px] font-mono font-bold min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {tableOrderCount}
              </span>
            )}
          </div>
          <span>Orders</span>
        </button>

        <button
          type="button"
          onClick={handleAccountTap}
          aria-expanded={authUser ? accountMenuOpen : undefined}
          aria-haspopup={authUser ? 'menu' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium min-w-0 px-1 transition-colors ${
            isAccountActive ? 'text-[#596B45] font-semibold' : 'text-[#77736D]'
          }`}
        >
          <User className="w-5 h-5 shrink-0" />
          <span className="max-w-full truncate">{authUser ? authUser.name : 'Login'}</span>
        </button>

        {authUser && accountMenuOpen && (
          <div
            role="menu"
            className="absolute bottom-full right-2 mb-2 w-56 bg-[#20201E] text-[#F7F4EE] border border-white/15 rounded-2xl shadow-2xl py-2 z-50"
          >
            <div className="px-4 py-2 border-b border-white/10">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold truncate">{authUser.name}</span>
                <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded bg-[#B69A63] text-[#20201E] shrink-0">
                  {authUser.role}
                </span>
              </div>
              <div className="text-[12px] text-[#A9A39A] truncate mt-0.5">{authUser.email}</div>
            </div>

            <div className="p-1.5 space-y-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setActiveWorkspace('profile');
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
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
                  className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <ClipboardList className="w-4 h-4 text-[#B69A63]" />
                  <span>My Orders</span>
                </button>
              )}

              {authUser.role === 'admin' && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    setActiveWorkspace('owner', 'overview');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#B69A63]" />
                  <span>Admin Dashboard</span>
                </button>
              )}

              {(authUser.role === 'manager' || authUser.role === 'staff') && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    const dest = getPermittedRouteForRole(authUser.role);
                    setActiveWorkspace(dest.workspace, dest.ownerTab);
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-[#F7F4EE] hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#B69A63]" />
                  <span>
                    {authUser.role === 'manager' ? 'Manager Dashboard' : 'Staff Dashboard'}
                  </span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAccountMenuOpen(false);
                  void logoutStaff();
                }}
                className="w-full text-left px-3 py-2 rounded-xl text-[14px] text-rose-300 hover:bg-rose-950/50 flex items-center gap-2.5 transition-colors border-t border-white/10 mt-1 pt-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};
