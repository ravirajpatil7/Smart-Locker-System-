/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ToastContainer } from './components/ui/ToastContainer';
import { AdminPortal } from './pages/admin/AdminPortal';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { UserPortal } from './pages/user/UserPortal';
import { AppProvider, useAppStore } from './store/AppContext';

function AppRouter() {
  const { currentUser } = useAppStore();
  const [publicView, setPublicView] = useState<'landing' | 'login' | 'register'>(
    'landing'
  );

  // Role-based access control: authenticated Admin -> AdminPortal, User -> UserPortal
  if (currentUser) {
    if (currentUser.role === 'admin') {
      return <AdminPortal />;
    }
    return <UserPortal />;
  }

  if (publicView === 'login') {
    return (
      <LoginPage
        onBackLanding={() => setPublicView('landing')}
        onGoRegister={() => setPublicView('register')}
      />
    );
  }

  if (publicView === 'register') {
    return (
      <RegisterPage
        onBackLanding={() => setPublicView('landing')}
        onGoLogin={() => setPublicView('login')}
      />
    );
  }

  return <LandingPage onNavigateAuth={(v) => setPublicView(v)} />;
}

export default function App() {
  return (
    <AppProvider>
      <AppRouter />
      <ToastContainer />
    </AppProvider>
  );
}
