import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import BottomNavBar from './shared/BottomNavBar';
import SideMenu from './shared/SideMenu';

const Layout = () => {
  const { pathname } = useLocation();
  const isAddingTransaction = pathname === '/add-transaction';
  const isDashboard = pathname === '/' || pathname === '/dashboard';

  return (
    <div className={`${isAddingTransaction ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'} flex flex-col bg-background text-foreground font-sans`}>
      <SideMenu />
      
      <main className={isAddingTransaction
        ? 'flex-1 min-h-0 w-full px-0 pt-0 pb-0'
        : `flex-grow container mx-auto px-4 pt-4 ${isDashboard ? 'pb-16' : 'pb-32'}`}
      >
        <Outlet />
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-50">
        <BottomNavBar />
      </div>
    </div>
  );
};

export default Layout;