import React from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import { Compass, Home, ClipboardList, LogIn } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const { authUser, setActiveWorkspace, getPermittedRouteForRole } = useDemo();
  const isOperationsUser = Boolean(
    authUser && ['admin', 'manager', 'staff'].includes(authUser.role)
  );
  const requestedPath =
    typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '';

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E2DBD0] p-6 sm:p-10 text-center space-y-6 shadow-xl">
        <div className="flex justify-center">
          <BrandLogo tone="dark" size="sm" align="center" />
        </div>

        <div className="w-14 h-14 rounded-2xl bg-[#FBF9F5] border border-[#E2DBD0] text-[#B69A63] flex items-center justify-center mx-auto">
          <Compass className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="type-eyebrow text-[#596B45]">HTTP 404</div>
          <h1 className="type-section text-[#20201E]">404 – Page Not Found</h1>
          <p className="type-body text-[#77736D]">
            We could not find{' '}
            {requestedPath ? (
              <span className="font-mono text-[#20201E] break-all">{requestedPath}</span>
            ) : (
              'the page you requested'
            )}{' '}
            on ADUKKALA. Check the address or return to our Kerala kitchen homepage.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-2">
          <button
            type="button"
            onClick={() => setActiveWorkspace('landing')}
            className="btn-editorial-primary"
          >
            <Home className="w-4 h-4" />
            <span>Return to Homepage</span>
          </button>

          {isOperationsUser && authUser ? (
            <button
              type="button"
              onClick={() => {
                const dest = getPermittedRouteForRole(authUser.role);
                setActiveWorkspace(dest.workspace, dest.ownerTab);
              }}
              className="btn-editorial-secondary"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Operations Dashboard</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveWorkspace('tracking')}
              className="btn-editorial-secondary"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Order Status</span>
            </button>
          )}

          {!authUser && (
            <button
              type="button"
              onClick={() => setActiveWorkspace('login')}
              className="btn-editorial-secondary"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
