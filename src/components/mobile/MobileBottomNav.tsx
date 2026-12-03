import React from 'react';
import { useDemo } from '../../context/DemoContext';
import { Home, ClipboardList, Sparkles, LayoutDashboard } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const {
    activeWorkspace,
    setActiveWorkspace,
    openMenuWithDietary,
    cart,
    orders,
    currentTable,
    authUser,
    getPermittedRouteForRole
  } = useDemo();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const tableOrderCount = currentTable
    ? orders.filter((o) => o.tableNumber === currentTable).length
    : 0;

  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );
  const isPortalActive =
    activeWorkspace === 'owner' || activeWorkspace === 'waiter' || activeWorkspace === 'qr';

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#F7F4EE]/95 backdrop-blur-md border-t border-[#E2DBD0] shadow-[0_-4px_20px_rgba(32,32,30,0.06)]"
    >
      <div
        className={`grid ${isOperationsUser ? 'grid-cols-4' : 'grid-cols-3'} h-16 max-w-lg mx-auto px-1`}
      >
        <button
          type="button"
          onClick={() => setActiveWorkspace('landing')}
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
          onClick={() => setActiveWorkspace('tracking')}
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
          onClick={() => openMenuWithDietary('bestseller')}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#77736D] hover:text-[#596B45] transition-colors"
        >
          <Sparkles className="w-5 h-5" />
          <span>Specials</span>
        </button>

        {isOperationsUser && authUser && (
          <button
            type="button"
            onClick={() => {
              const dest = getPermittedRouteForRole(authUser.role);
              setActiveWorkspace(dest.workspace, dest.ownerTab);
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium min-w-0 px-1 transition-colors ${
              isPortalActive ? 'text-[#596B45] font-semibold' : 'text-[#77736D]'
            }`}
          >
            <LayoutDashboard className="w-5 h-5 shrink-0" />
            <span className="max-w-full truncate capitalize">{authUser.role}</span>
          </button>
        )}
      </div>
    </nav>
  );
};
