import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AdminDashboardSummary,
  api,
  ApiError,
  DbHealthResponse,
  setAuthToken,
  UserDashboardSummary,
} from '../services/api';
import {
  Locker,
  LockerSize,
  LockerStatus,
  PaymentMethod,
  PaymentStatus,
  SmartLockerDatabase,
  User,
} from '../types/locker';

const THEME_STORAGE_KEY = 'smart_locker_theme_v1';

export type AppTheme = 'light' | 'dark';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface ActionResult {
  ok: boolean;
  message: string;
  data?: unknown;
}

const EMPTY_DB: SmartLockerDatabase = {
  users: [],
  lockers: [],
  locker_rentals: [],
  payments: [],
  maintenance_records: [],
  notifications: [],
};

interface AppContextValue {
  db: SmartLockerDatabase;
  currentUser: User | null;
  theme: AppTheme;
  isLoading: boolean;
  apiError: string | null;
  dbHealth: DbHealthResponse | null;
  adminSummary: AdminDashboardSummary | null;
  userSummary: UserDashboardSummary | null;
  toggleTheme: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], text: string) => void;
  refreshData: (userOverride?: User | null) => Promise<void>;
  checkDbConnection: () => Promise<DbHealthResponse>;
  login: (email: string, password: string, remember: boolean) => Promise<ActionResult>;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<ActionResult>;
  logout: () => void;
  updateProfile: (payload: { name: string; phone: string }) => Promise<ActionResult>;

  // User booking & rental actions
  submitBooking: (payload: {
    lockerId: string;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethod;
  }) => Promise<ActionResult>;
  cancelBooking: (rentalId: string) => Promise<ActionResult>;
  renewBooking: (
    rentalId: string,
    extraDays: number,
    paymentMethod: PaymentMethod
  ) => Promise<ActionResult>;
  requestLockerRelease: (rentalId: string) => Promise<ActionResult>;

  // Admin actions
  approveBooking: (rentalId: string) => Promise<ActionResult>;
  rejectBooking: (rentalId: string, reason: string) => Promise<ActionResult>;
  addLocker: (payload: {
    locker_number: string;
    location: string;
    size: LockerSize;
    price: number;
    status: LockerStatus;
    description: string;
  }) => Promise<ActionResult>;
  updateLocker: (
    lockerId: string,
    payload: Partial<Omit<Locker, 'locker_id'>>
  ) => Promise<ActionResult>;
  deleteLocker: (lockerId: string) => Promise<ActionResult>;
  updateUser: (
    userId: string,
    payload: { name: string; email: string; phone: string; status: 'Active' | 'Inactive' }
  ) => Promise<ActionResult>;
  toggleUserStatus: (userId: string) => Promise<ActionResult>;
  completeRental: (rentalId: string) => Promise<ActionResult>;
  reportMaintenance: (payload: {
    lockerId: string;
    issueDescription: string;
    startDate: string;
  }) => Promise<ActionResult>;
  completeMaintenance: (
    maintenanceId: string,
    completionDate: string
  ) => Promise<ActionResult>;
  updatePaymentStatus: (
    paymentId: string,
    status: PaymentStatus
  ) => Promise<ActionResult>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  resetDatabase: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SmartLockerDatabase>(EMPTY_DB);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [dbHealth, setDbHealth] = useState<DbHealthResponse | null>(null);
  const [adminSummary, setAdminSummary] = useState<AdminDashboardSummary | null>(null);
  const [userSummary, setUserSummary] = useState<UserDashboardSummary | null>(null);
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore theme preference errors
    }
    return 'light';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore theme preference errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const pushToast = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAuthExpired = useCallback(() => {
    setAuthToken(null);
    setCurrentUser(null);
    setAdminSummary(null);
    setUserSummary(null);
    setDb((prev) => ({
      users: [],
      lockers: prev.lockers,
      locker_rentals: [],
      payments: [],
      maintenance_records: [],
      notifications: [],
    }));
  }, []);

  const checkDbConnection = useCallback(async (): Promise<DbHealthResponse> => {
    const result = await api.checkDbHealth();
    setDbHealth(result);
    return result;
  }, []);

  const refreshData = useCallback(
    async (userOverride?: User | null) => {
      const activeUser = userOverride !== undefined ? userOverride : currentUser;
      setIsLoading(true);
      setApiError(null);
      try {
        const lockers = await api.listLockers();
        if (!activeUser) {
          setDb((prev) => ({ ...prev, lockers }));
          return;
        }

        if (activeUser.role === 'admin') {
          const [users, rentals, payments, maintenance, notifications, summary] =
            await Promise.all([
              api.listUsers(),
              api.getAllBookings(),
              api.getAllPayments(),
              api.listMaintenance(),
              api.listNotifications(),
              api.getAdminDashboard(),
            ]);
          const hasSelf = users.some((u) => u.user_id === activeUser.user_id);
          setDb({
            users: hasSelf ? users : [activeUser, ...users],
            lockers,
            locker_rentals: rentals,
            payments,
            maintenance_records: maintenance,
            notifications,
          });
          setAdminSummary(summary);
          setUserSummary(null);
        } else {
          const [rentals, payments, notifications, summary] = await Promise.all([
            api.getMyBookings(),
            api.getMyPayments(),
            api.listNotifications(),
            api.getUserDashboard(),
          ]);
          setDb({
            users: [activeUser],
            lockers,
            locker_rentals: rentals,
            payments,
            maintenance_records: [],
            notifications,
          });
          setUserSummary(summary);
          setAdminSummary(null);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleAuthExpired();
          pushToast('error', 'Your session expired. Please sign in again.');
          return;
        }
        const msg = getErrorMessage(err, 'Failed to load data from backend API.');
        setApiError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    [currentUser, handleAuthExpired, pushToast]
  );

  // Initial public locker load & database health check (no localStorage/dummy fallback)
  useEffect(() => {
    void checkDbConnection();
    void refreshData(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (
    email: string,
    password: string,
    _remember: boolean
  ): Promise<ActionResult> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const { token, user } = await api.login(email, password);
      setAuthToken(token);
      setCurrentUser(user);
      await refreshData(user);
      pushToast('success', `Welcome back, ${user.name}.`);
      return { ok: true, message: 'Signed in successfully.', data: user };
    } catch (err) {
      const message = getErrorMessage(err, 'Invalid email address or password.');
      setApiError(message);
      return { ok: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<ActionResult> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const { token, user } = await api.register(payload);
      setAuthToken(token);
      setCurrentUser(user);
      await refreshData(user);
      pushToast('success', 'Account created and signed in.');
      return { ok: true, message: 'Registration complete.', data: user };
    } catch (err) {
      const message = getErrorMessage(err, 'Registration failed.');
      setApiError(message);
      return { ok: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    handleAuthExpired();
    pushToast('info', 'Signed out of your account.');
  };

  const runMutation = async (
    fn: () => Promise<unknown>,
    successMsg: string,
    toastType: ToastMessage['type'] = 'success',
    fallbackError = 'Operation failed.'
  ): Promise<ActionResult> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const data = await fn();
      await refreshData();
      pushToast(toastType, successMsg);
      return { ok: true, message: successMsg, data };
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleAuthExpired();
      }
      const message = getErrorMessage(err, fallbackError);
      setApiError(message);
      pushToast('error', message);
      return { ok: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (payload: {
    name: string;
    phone: string;
  }): Promise<ActionResult> => {
    if (!currentUser) {
      return { ok: false, message: 'Not authenticated.' };
    }
    setIsLoading(true);
    setApiError(null);
    try {
      const updated = await api.updateProfile(payload);
      setCurrentUser(updated);
      await refreshData(updated);
      pushToast('success', 'Profile details updated.');
      return { ok: true, message: 'Profile updated.', data: updated };
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to update profile.');
      setApiError(message);
      pushToast('error', message);
      return { ok: false, message };
    } finally {
      setIsLoading(false);
    }
  };

  const submitBooking = (payload: {
    lockerId: string;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethod;
  }) =>
    runMutation(
      () => api.submitBooking(payload),
      'Booking request submitted for admin approval.',
      'success',
      'Could not submit booking request.'
    );

  const cancelBooking = (rentalId: string) =>
    runMutation(
      () => api.cancelBooking(rentalId),
      `Booking ${rentalId} cancelled.`,
      'info',
      'Could not cancel booking.'
    );

  const renewBooking = (
    rentalId: string,
    extraDays: number,
    paymentMethod: PaymentMethod
  ) =>
    runMutation(
      () => api.renewBooking(rentalId, extraDays, paymentMethod),
      `Rental ${rentalId} extended by ${extraDays} days.`,
      'success',
      'Could not renew rental.'
    );

  const requestLockerRelease = (rentalId: string) =>
    runMutation(
      () => api.requestRelease(rentalId),
      'Release request sent to administrator.',
      'info',
      'Could not request locker release.'
    );

  const approveBooking = (rentalId: string) =>
    runMutation(
      () => api.approveBooking(rentalId),
      `Booking ${rentalId} approved and locker allocated.`,
      'success',
      'Could not approve booking.'
    );

  const rejectBooking = (rentalId: string, reason: string) =>
    runMutation(
      () => api.rejectBooking(rentalId, reason),
      `Booking ${rentalId} rejected.`,
      'info',
      'Could not reject booking.'
    );

  const addLocker = (payload: {
    locker_number: string;
    location: string;
    size: LockerSize;
    price: number;
    status: LockerStatus;
    description: string;
  }) =>
    runMutation(
      () => api.createLocker(payload),
      `Added locker ${payload.locker_number.trim().toUpperCase()}.`,
      'success',
      'Could not create locker.'
    );

  const updateLocker = (
    lockerId: string,
    payload: Partial<Omit<Locker, 'locker_id'>>
  ) =>
    runMutation(
      () => api.updateLocker(lockerId, payload),
      'Locker configuration saved.',
      'success',
      'Could not update locker.'
    );

  const deleteLocker = (lockerId: string) =>
    runMutation(
      () => api.deleteLocker(lockerId),
      `Deleted locker ${lockerId}.`,
      'info',
      'Could not delete locker.'
    );

  const updateUser = (
    userId: string,
    payload: { name: string; email: string; phone: string; status: 'Active' | 'Inactive' }
  ) =>
    runMutation(
      () => api.updateUser(userId, payload),
      'User account updated.',
      'success',
      'Could not update user.'
    );

  const toggleUserStatus = (userId: string) =>
    runMutation(
      () => api.toggleUserStatus(userId),
      'User account status updated.',
      'info',
      'Could not update user status.'
    );

  const completeRental = (rentalId: string) =>
    runMutation(
      () => api.completeRental(rentalId),
      `Rental ${rentalId} completed and locker released.`,
      'success',
      'Could not complete rental.'
    );

  const reportMaintenance = (payload: {
    lockerId: string;
    issueDescription: string;
    startDate: string;
  }) =>
    runMutation(
      () => api.reportMaintenance(payload),
      'Locker placed in maintenance.',
      'info',
      'Could not log maintenance record.'
    );

  const completeMaintenance = (maintenanceId: string, completionDate: string) =>
    runMutation(
      () => api.completeMaintenance(maintenanceId, completionDate),
      'Repair completed and locker availability restored.',
      'success',
      'Could not complete maintenance record.'
    );

  const updatePaymentStatus = (paymentId: string, status: PaymentStatus) =>
    runMutation(
      () => api.updatePaymentStatus(paymentId, status),
      `Payment ${paymentId} updated to ${status}.`,
      'success',
      'Could not update payment status.'
    );

  const markNotificationRead = async (notificationId: string) => {
    try {
      await api.markNotificationRead(notificationId);
      setDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.notification_id === notificationId ? { ...n, read: true } : n
        ),
      }));
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Could not mark notification as read.'));
    }
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      await api.markAllNotificationsRead();
      setDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
    } catch (err) {
      pushToast('error', getErrorMessage(err, 'Could not mark notifications as read.'));
    }
  };

  // Never wipes or recreates Cloud SQL data; refreshes directly from the backend database.
  const resetDatabase = async () => {
    await Promise.all([checkDbConnection(), refreshData()]);
    pushToast('info', 'Synced latest records from Google Cloud SQL (MySQL).');
  };

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        theme,
        isLoading,
        apiError,
        dbHealth,
        adminSummary,
        userSummary,
        toggleTheme,
        toasts,
        dismissToast,
        pushToast,
        refreshData,
        checkDbConnection,
        login,
        register,
        logout,
        updateProfile,
        submitBooking,
        cancelBooking,
        renewBooking,
        requestLockerRelease,
        approveBooking,
        rejectBooking,
        addLocker,
        updateLocker,
        deleteLocker,
        updateUser,
        toggleUserStatus,
        completeRental,
        reportMaintenance,
        completeMaintenance,
        updatePaymentStatus,
        markNotificationRead,
        markAllNotificationsRead,
        resetDatabase,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppProvider');
  }
  return ctx;
}
