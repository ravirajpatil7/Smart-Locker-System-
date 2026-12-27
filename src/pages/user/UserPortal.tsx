import { useState } from 'react';
import {
  Bell,
  CalendarPlus,
  ClipboardList,
  Grid,
  History,
  LayoutDashboard,
  Lock,
  UserCircle,
} from 'lucide-react';
import { DashboardShell, NavItem } from '../../components/layout/DashboardShell';
import { useAppStore } from '../../store/AppContext';
import { BookLockerPage } from './BookLockerPage';
import { BrowseLockersPage } from './BrowseLockersPage';
import { MyActiveLockerPage } from './MyActiveLockerPage';
import { MyBookingsPage } from './MyBookingsPage';
import { RentalHistoryPage } from './RentalHistoryPage';
import { UserDashboardHome } from './UserDashboardHome';
import { UserNotificationsPage } from './UserNotificationsPage';
import { UserProfilePage } from './UserProfilePage';

type UserPageId =
  | 'dashboard'
  | 'browse'
  | 'book'
  | 'my-bookings'
  | 'active-locker'
  | 'history'
  | 'notifications'
  | 'profile';

const PAGE_TITLES: Record<UserPageId, string> = {
  dashboard: 'Dashboard',
  browse: 'Browse Lockers',
  book: 'Book a Locker',
  'my-bookings': 'My Bookings',
  'active-locker': 'My Active Locker',
  history: 'Rental History',
  notifications: 'Notifications',
  profile: 'My Profile',
};

export function UserPortal() {
  const { db, currentUser } = useAppStore();
  const [activePage, setActivePage] = useState<UserPageId>('dashboard');
  const [selectedLockerId, setSelectedLockerId] = useState<string | null>(null);

  if (!currentUser) return null;

  const unreadNotifs = db.notifications.filter(
    (n) => n.recipient_id === currentUser.user_id && !n.read
  ).length;

  const navItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'browse',
      label: 'Browse Lockers',
      icon: <Grid className="w-4 h-4" />,
    },
    {
      id: 'book',
      label: 'Book a Locker',
      icon: <CalendarPlus className="w-4 h-4" />,
    },
    {
      id: 'my-bookings',
      label: 'My Bookings',
      icon: <ClipboardList className="w-4 h-4" />,
    },
    {
      id: 'active-locker',
      label: 'My Active Locker',
      icon: <Lock className="w-4 h-4" />,
    },
    {
      id: 'history',
      label: 'Rental History',
      icon: <History className="w-4 h-4" />,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadNotifs,
    },
    {
      id: 'profile',
      label: 'My Profile',
      icon: <UserCircle className="w-4 h-4" />,
    },
  ];

  const handleSelectLockerToBook = (lockerId: string) => {
    setSelectedLockerId(lockerId);
    setActivePage('book');
  };

  return (
    <DashboardShell
      title={PAGE_TITLES[activePage]}
      sectionLabel="User Portal"
      navItems={navItems}
      activePage={activePage}
      onNavigate={(id) => setActivePage(id as UserPageId)}
      onOpenNotifications={() => setActivePage('notifications')}
      headerAction={
        activePage !== 'book' && (
          <button
            type="button"
            onClick={() => setActivePage('book')}
            className="hidden sm:inline-flex px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-blue-700 rounded-lg whitespace-nowrap"
          >
            Book a Locker
          </button>
        )
      }
    >
      {activePage === 'dashboard' && (
        <UserDashboardHome
          onNavigate={(p) => setActivePage(p as UserPageId)}
          onSelectLockerToBook={handleSelectLockerToBook}
        />
      )}
      {activePage === 'browse' && (
        <BrowseLockersPage onSelectLockerToBook={handleSelectLockerToBook} />
      )}
      {activePage === 'book' && (
        <BookLockerPage
          preselectedLockerId={selectedLockerId}
          onCancel={() => setActivePage('browse')}
          onBookedSuccess={() => setActivePage('my-bookings')}
        />
      )}
      {activePage === 'my-bookings' && <MyBookingsPage />}
      {activePage === 'active-locker' && (
        <MyActiveLockerPage onBrowseLockers={() => setActivePage('browse')} />
      )}
      {activePage === 'history' && <RentalHistoryPage />}
      {activePage === 'notifications' && <UserNotificationsPage />}
      {activePage === 'profile' && <UserProfilePage />}
    </DashboardShell>
  );
}
