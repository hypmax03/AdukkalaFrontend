import React, { Suspense, lazy } from 'react';
import { DemoProvider, useDemo } from './context/DemoContext';
import { DemoHeader } from './components/DemoHeader';
import { SeoHead } from './components/common/SeoHead';
import { LandingPage } from './components/landing/LandingPage';
import { MobileBottomNav } from './components/mobile/MobileBottomNav';
import { routeRolesFor } from './context/DemoContext';

// Lazy-load secondary workspaces for faster initial LCP
const OrderTracking = lazy(() =>
  import('./components/tracking/OrderTracking').then((m) => ({ default: m.OrderTracking }))
);
const WaiterDashboard = lazy(() =>
  import('./components/waiter/WaiterDashboard').then((m) => ({ default: m.WaiterDashboard }))
);
const OwnerDashboard = lazy(() =>
  import('./components/owner/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard }))
);
const QRCodeManager = lazy(() =>
  import('./components/qr/QRCodeManager').then((m) => ({ default: m.QRCodeManager }))
);
const WebsitePreview = lazy(() =>
  import('./components/website/WebsitePreview').then((m) => ({ default: m.WebsitePreview }))
);
const LoginPage = lazy(() =>
  import('./components/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const ProfilePage = lazy(() =>
  import('./components/auth/ProfilePage').then((m) => ({ default: m.ProfilePage }))
);
const UnauthorizedPage = lazy(() =>
  import('./components/auth/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);
const NotFoundPage = lazy(() =>
  import('./components/auth/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

const WorkspaceFallback: React.FC = () => (
  <div className="editorial-container py-20 space-y-6" aria-busy="true" aria-label="Loading view">
    <div className="h-10 w-64 rounded-xl bg-[#EDE7DC] animate-pulse" />
    <div className="h-64 w-full rounded-2xl bg-[#EDE7DC]/70 animate-pulse" />
  </div>
);

const AppContent: React.FC = () => {
  const { activeWorkspace, ownerTab, authLoading } = useDemo();
  const isProtectedChecking = authLoading && routeRolesFor(activeWorkspace, ownerTab) !== null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EE] text-[#20201E]">
      <SeoHead />
      <DemoHeader />

      <main key={activeWorkspace} className="flex-1 animate-workspace pb-16 lg:pb-0">
        {isProtectedChecking ? (
          <WorkspaceFallback />
        ) : (
          <Suspense fallback={<WorkspaceFallback />}>
            {activeWorkspace === 'landing' && <LandingPage />}
            {activeWorkspace === 'tracking' && <OrderTracking />}
            {activeWorkspace === 'profile' && <ProfilePage />}
            {activeWorkspace === 'waiter' && <WaiterDashboard />}
            {activeWorkspace === 'owner' && <OwnerDashboard />}
            {activeWorkspace === 'qr' && <QRCodeManager />}
            {activeWorkspace === 'website' && <WebsitePreview />}
            {activeWorkspace === 'login' && <LoginPage />}
            {activeWorkspace === 'unauthorized' && <UnauthorizedPage />}
            {activeWorkspace === 'not-found' && <NotFoundPage />}
          </Suspense>
        )}
      </main>
      <MobileBottomNav />
    </div>
  );
};

export function App() {
  return (
    <DemoProvider>
      <AppContent />
    </DemoProvider>
  );
}

export default App;
