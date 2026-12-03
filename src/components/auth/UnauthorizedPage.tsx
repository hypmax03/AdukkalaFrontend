import React from 'react';
import { useDemo } from '../../context/DemoContext';
import { BrandLogo } from '../common/BrandLogo';
import { ShieldAlert, ArrowRight, Home, LogOut } from 'lucide-react';

export const UnauthorizedPage: React.FC = () => {
  const { authUser, lastDeniedPath, getPermittedRouteForRole, setActiveWorkspace, logoutStaff } =
    useDemo();

  const permitted = authUser ? getPermittedRouteForRole(authUser.role) : null;

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F7F4EE] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-[#E2DBD0] p-6 sm:p-10 text-center space-y-6 shadow-xl">
        <div className="flex justify-center">
          <BrandLogo tone="dark" size="sm" align="center" />
        </div>

        <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="type-eyebrow text-rose-700">HTTP 403</div>
          <h1 className="type-section text-[#20201E]">403 – Access Denied</h1>
          <p className="type-body text-[#77736D]">
            {authUser ? (
              <>
                Your account (<strong>{authUser.email}</strong>, role:{' '}
                <strong className="uppercase">{authUser.role}</strong>) does not have permission to access{' '}
                <span className="font-mono text-[#20201E]">{lastDeniedPath || 'this route'}</span>.
              </>
            ) : (
              'You do not have permission to access this protected area.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 justify-center pt-2">
          <button
            type="button"
            onClick={() => setActiveWorkspace('landing')}
            className="btn-editorial-secondary"
          >
            <Home className="w-4 h-4" />
            <span>Return to Homepage</span>
          </button>

          {permitted ? (
            <button
              type="button"
              onClick={() => setActiveWorkspace(permitted.workspace, permitted.ownerTab)}
              className="btn-editorial-primary"
            >
              <span>Open My {authUser?.role.toUpperCase()} Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveWorkspace('login')}
              className="btn-editorial-primary"
            >
              <span>Staff Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {authUser && (
            <button
              type="button"
              onClick={() => void logoutStaff()}
              className="btn-editorial-secondary"
            >
              <LogOut className="w-4 h-4" />
              <span>Switch Account</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
