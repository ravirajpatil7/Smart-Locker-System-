import { useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  Boxes,
  Clock,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import { DashboardShell, NavItem } from '../../components/layout/DashboardShell';
import { useAppStore } from '../../store/AppContext';
import { AdminDashboardHome } from './AdminDashboardHome';
import { AdminSettingsPage } from './AdminSettingsPage';
import { AllBookingsPage } from './AllBookingsPage';
import { BookingRequestsPage } from './BookingRequestsPage';
import { MaintenancePage } from './MaintenancePage';
import { ManageLockersPage } from './ManageLockersPage';
import { ManageUsersPage } from './ManageUsersPage';
import { PaymentsPage } from './PaymentsPage';
import { RentalManagementPage } from './RentalManagementPage';
import { ReportsAnalyticsPage } from './ReportsAnalyticsPage';

type AdminPageId =
  | 'dashboard'
  | 'lockers'
  | 'users'
  | 'requests'
  | 'all-bookings'
  | 'rentals'
  | 'maintenance'
  | 'payments'
  | 'reports'
  | 'settings';

const PAGE_TITLES: Record<AdminPageId, string> = {
  dashboard: 'Dashboard',
  lockers: 'Manage Lockers',
  users: 'Manage Users',
  requests: 'Booking Requests',
  'all-bookings': 'All Bookings',
  rentals: 'Rental Management',
  maintenance: 'Maintenance',
  payments: 'Payments',
  reports: 'Reports & Analytics',
  settings: 'Settings',
};

export function AdminPortal() {
  const { db, currentUser } = useAppStore();
  const [activePage, setActivePage] = useState<AdminPageId>('dashboard');

  if (!currentUser || currentUser.role !== 'admin') return null;

  const pendingCount = db.locker_rentals.filter(
    (r) => r.booking_status === 'Pending'
  ).length;

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'lockers',
      label: 'Manage Lockers',
      icon: <Boxes className="w-4 h-4" />,
    },
    {
      id: 'users',
      label: 'Manage Users',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'requests',
      label: 'Booking Requests',
      icon: <Inbox className="w-4 h-4" />,
      badge: pendingCount,
    },
    {
      id: 'all-bookings',
      label: 'All Bookings',
      icon: <BookOpenCheck className="w-4 h-4" />,
    },
    {
      id: 'rentals',
      label: 'Rental Management',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'maintenance',
      label: 'Maintenance',
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      id: 'reports',
      label: 'Reports & Analytics',
      icon: <BarChart3 className="w-4 h-4" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  return (
    <DashboardShell
      title={PAGE_TITLES[activePage]}
      sectionLabel="Admin Console"
      navItems={navItems}
      activePage={activePage}
      onNavigate={(id) => setActivePage(id as AdminPageId)}
      onOpenNotifications={() => setActivePage('settings')}
    >
      {activePage === 'dashboard' && (
        <AdminDashboardHome
          onNavigate={(id) => setActivePage(id as AdminPageId)}
        />
      )}
      {activePage === 'lockers' && <ManageLockersPage />}
      {activePage === 'users' && <ManageUsersPage />}
      {activePage === 'requests' && <BookingRequestsPage />}
      {activePage === 'all-bookings' && <AllBookingsPage />}
      {activePage === 'rentals' && <RentalManagementPage />}
      {activePage === 'maintenance' && <MaintenancePage />}
      {activePage === 'payments' && <PaymentsPage />}
      {activePage === 'reports' && <ReportsAnalyticsPage />}
      {activePage === 'settings' && <AdminSettingsPage />}
    </DashboardShell>
  );
}
