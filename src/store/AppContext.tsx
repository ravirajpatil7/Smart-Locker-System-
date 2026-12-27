import React, { createContext, useContext, useEffect, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import {
  AppNotification,
  Locker,
  LockerRental,
  LockerSize,
  LockerStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  SmartLockerDatabase,
  User,
} from '../types/locker';
import {
  addDays,
  datesOverlap,
  diffDaysInclusive,
  getTodayString,
} from '../utils/dateUtils';

const DB_STORAGE_KEY = 'smart_locker_allocation_db_v2_inr';
const SESSION_STORAGE_KEY = 'smart_locker_session_user_v1';
const THEME_STORAGE_KEY = 'smart_locker_theme_v1';

export type AppTheme = 'light' | 'dark';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ActionResult {
  ok: boolean;
  message: string;
  data?: unknown;
}

interface AppContextValue {
  db: SmartLockerDatabase;
  currentUser: User | null;
  theme: AppTheme;
  toggleTheme: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (type: ToastMessage['type'], text: string) => void;
  login: (email: string, password: string, remember: boolean) => ActionResult;
  register: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => ActionResult;
  logout: () => void;
  updateProfile: (payload: { name: string; phone: string }) => ActionResult;

  // User booking & rental actions
  submitBooking: (payload: {
    lockerId: string;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethod;
  }) => ActionResult;
  cancelBooking: (rentalId: string) => ActionResult;
  renewBooking: (
    rentalId: string,
    extraDays: number,
    paymentMethod: PaymentMethod
  ) => ActionResult;
  requestLockerRelease: (rentalId: string) => ActionResult;

  // Admin actions
  approveBooking: (rentalId: string) => ActionResult;
  rejectBooking: (rentalId: string, reason: string) => ActionResult;
  addLocker: (payload: {
    locker_number: string;
    location: string;
    size: LockerSize;
    price: number;
    status: LockerStatus;
    description: string;
  }) => ActionResult;
  updateLocker: (
    lockerId: string,
    payload: Partial<Omit<Locker, 'locker_id'>>
  ) => ActionResult;
  deleteLocker: (lockerId: string) => ActionResult;
  updateUser: (
    userId: string,
    payload: { name: string; email: string; phone: string; status: 'Active' | 'Inactive' }
  ) => ActionResult;
  toggleUserStatus: (userId: string) => ActionResult;
  completeRental: (rentalId: string) => ActionResult;
  reportMaintenance: (payload: {
    lockerId: string;
    issueDescription: string;
    startDate: string;
  }) => ActionResult;
  completeMaintenance: (
    maintenanceId: string,
    completionDate: string
  ) => ActionResult;
  updatePaymentStatus: (
    paymentId: string,
    status: PaymentStatus
  ) => ActionResult;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  resetDatabase: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDb(): SmartLockerDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SmartLockerDatabase;
      if (parsed && Array.isArray(parsed.lockers) && parsed.lockers.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh seed data
  }
  return createSeedDatabase();
}

function loadInitialUserId(): string | null {
  try {
    return (
      localStorage.getItem(SESSION_STORAGE_KEY) ||
      sessionStorage.getItem(SESSION_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<SmartLockerDatabase>(() => loadInitialDb());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadInitialUserId()
  );
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'light';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  const currentUser =
    db.users.find((u) => u.user_id === currentUserId) || null;

  const pushToast = (type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const makeNotification = (
    recipient_id: string,
    title: string,
    message: string,
    category: AppNotification['category']
  ): AppNotification => ({
    notification_id: `NTF-${Date.now().toString().slice(-5)}-${Math.floor(Math.random() * 90 + 10)}`,
    recipient_id,
    title,
    message,
    category,
    created_at: getTodayString(),
    read: false,
  });

  const hasOverlappingAllocation = (
    lockerId: string,
    startDate: string,
    endDate: string,
    excludeRentalId?: string,
    rentalsList: LockerRental[] = db.locker_rentals
  ): boolean => {
    return rentalsList.some(
      (r) =>
        r.locker_id === lockerId &&
        r.rental_id !== excludeRentalId &&
        (r.booking_status === 'Active' || r.booking_status === 'Approved') &&
        datesOverlap(startDate, endDate, r.start_date, r.end_date)
    );
  };

  const resolveLockerStatusAfterChange = (
    lockerId: string,
    currentLockerStatus: LockerStatus,
    rentalsList: LockerRental[],
    maintList: SmartLockerDatabase['maintenance_records']
  ): LockerStatus => {
    const inMaintenance = maintList.some(
      (m) => m.locker_id === lockerId && m.status === 'In Progress'
    );
    if (inMaintenance || currentLockerStatus === 'Maintenance') {
      return 'Maintenance';
    }
    const hasActive = rentalsList.some(
      (r) => r.locker_id === lockerId && r.booking_status === 'Active'
    );
    if (hasActive) return 'Occupied';
    const hasApproved = rentalsList.some(
      (r) => r.locker_id === lockerId && r.booking_status === 'Approved'
    );
    if (hasApproved) return 'Reserved';
    return 'Available';
  };

  const login = (
    email: string,
    password: string,
    remember: boolean
  ): ActionResult => {
    const normalized = email.trim().toLowerCase();
    const matched = db.users.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password
    );
    if (!matched) {
      return { ok: false, message: 'Invalid email address or password.' };
    }
    if (matched.status !== 'Active') {
      return {
        ok: false,
        message: 'This account has been deactivated. Contact an administrator.',
      };
    }

    setCurrentUserId(matched.user_id);
    if (remember) {
      localStorage.setItem(SESSION_STORAGE_KEY, matched.user_id);
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(SESSION_STORAGE_KEY, matched.user_id);
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
    pushToast('success', `Welcome back, ${matched.name}.`);
    return { ok: true, message: 'Signed in successfully.', data: matched };
  };

  const register = (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): ActionResult => {
    const normalized = payload.email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
      return {
        ok: false,
        message: 'An account with this email address already exists.',
      };
    }
    const nextNum = db.users.filter((u) => u.role === 'user').length + 1;
    const newUser: User = {
      user_id: `USR-${String(nextNum).padStart(3, '0')}`,
      name: payload.name.trim(),
      email: normalized,
      password: payload.password,
      phone: payload.phone.trim(),
      role: 'user',
      status: 'Active',
      registration_date: getTodayString(),
    };

    const adminNotif = makeNotification(
      'ADMIN',
      'New User Registered',
      `${newUser.name} (${newUser.email}) created a new Smart Locker account.`,
      'booking'
    );

    setDb((prev) => ({
      ...prev,
      users: [newUser, ...prev.users],
      notifications: [adminNotif, ...prev.notifications],
    }));

    setCurrentUserId(newUser.user_id);
    sessionStorage.setItem(SESSION_STORAGE_KEY, newUser.user_id);
    pushToast('success', 'Account created and signed in.');
    return { ok: true, message: 'Registration complete.', data: newUser };
  };

  const logout = () => {
    setCurrentUserId(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    pushToast('info', 'Signed out of your account.');
  };

  const updateProfile = (payload: {
    name: string;
    phone: string;
  }): ActionResult => {
    if (!currentUser) {
      return { ok: false, message: 'Not authenticated.' };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.user_id === currentUser.user_id
          ? { ...u, name: payload.name.trim(), phone: payload.phone.trim() }
          : u
      ),
    }));
    pushToast('success', 'Profile details updated.');
    return { ok: true, message: 'Profile updated.' };
  };

  const submitBooking = (payload: {
    lockerId: string;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethod;
  }): ActionResult => {
    if (!currentUser) {
      return { ok: false, message: 'Sign in required to submit a booking.' };
    }
    const locker = db.lockers.find((l) => l.locker_id === payload.lockerId);
    if (!locker) {
      return { ok: false, message: 'Selected locker could not be found.' };
    }
    if (locker.status === 'Occupied' || locker.status === 'Maintenance') {
      return {
        ok: false,
        message: `Locker ${locker.locker_number} is currently ${locker.status} and cannot be booked.`,
      };
    }

    const days = diffDaysInclusive(payload.startDate, payload.endDate);
    if (days <= 0) {
      return {
        ok: false,
        message: 'Rental end date must be on or after the start date.',
      };
    }

    if (hasOverlappingAllocation(locker.locker_id, payload.startDate, payload.endDate)) {
      return {
        ok: false,
        message: `Locker ${locker.locker_number} already has an approved or active reservation during those dates.`,
      };
    }

    const amount = days * locker.price;
    const rentalId = `BK-${1000 + db.locker_rentals.length + Math.floor(Math.random() * 90 + 10)}`;
    const paymentId = `PAY-${5000 + db.payments.length + Math.floor(Math.random() * 90 + 10)}`;
    const today = getTodayString();

    const newRental: LockerRental = {
      rental_id: rentalId,
      user_id: currentUser.user_id,
      locker_id: locker.locker_id,
      booking_date: today,
      start_date: payload.startDate,
      end_date: payload.endDate,
      amount,
      booking_status: 'Pending',
      payment_status: 'Pending',
    };

    const newPayment: PaymentRecord = {
      payment_id: paymentId,
      rental_id: rentalId,
      user_id: currentUser.user_id,
      amount,
      payment_date: today,
      payment_method: payload.paymentMethod,
      payment_status: 'Pending',
    };

    const userNotif = makeNotification(
      currentUser.user_id,
      'Booking Request Submitted',
      `Request ${rentalId} for locker ${locker.locker_number} (${days} days) is awaiting admin approval.`,
      'booking'
    );
    const adminNotif = makeNotification(
      'ADMIN',
      'New Booking Request',
      `${currentUser.name} requested locker ${locker.locker_number} (${payload.startDate} to ${payload.endDate}).`,
      'booking'
    );

    setDb((prev) => ({
      ...prev,
      locker_rentals: [newRental, ...prev.locker_rentals],
      payments: [newPayment, ...prev.payments],
      notifications: [userNotif, adminNotif, ...prev.notifications],
    }));

    pushToast('success', `Booking ${rentalId} submitted for admin approval.`);
    return {
      ok: true,
      message: `Booking request ${rentalId} created.`,
      data: newRental,
    };
  };

  const cancelBooking = (rentalId: string): ActionResult => {
    const rental = db.locker_rentals.find((r) => r.rental_id === rentalId);
    if (!rental) return { ok: false, message: 'Booking not found.' };
    if (
      currentUser?.role !== 'admin' &&
      rental.user_id !== currentUser?.user_id
    ) {
      return { ok: false, message: 'Unauthorized action.' };
    }
    if (
      rental.booking_status !== 'Pending' &&
      rental.booking_status !== 'Approved'
    ) {
      return {
        ok: false,
        message: 'Only Pending or Approved bookings can be cancelled.',
      };
    }

    setDb((prev) => {
      const updatedRentals = prev.locker_rentals.map((r) =>
        r.rental_id === rentalId
          ? {
              ...r,
              booking_status: 'Cancelled' as const,
              payment_status: 'Failed' as const,
            }
          : r
      );
      const updatedPayments = prev.payments.map((p) =>
        p.rental_id === rentalId
          ? { ...p, payment_status: 'Failed' as const }
          : p
      );
      const updatedLockers = prev.lockers.map((l) => {
        if (l.locker_id !== rental.locker_id) return l;
        return {
          ...l,
          status: resolveLockerStatusAfterChange(
            l.locker_id,
            l.status,
            updatedRentals,
            prev.maintenance_records
          ),
        };
      });
      return {
        ...prev,
        locker_rentals: updatedRentals,
        payments: updatedPayments,
        lockers: updatedLockers,
      };
    });

    pushToast('info', `Booking ${rentalId} cancelled.`);
    return { ok: true, message: 'Booking cancelled.' };
  };

  const renewBooking = (
    rentalId: string,
    extraDays: number,
    paymentMethod: PaymentMethod
  ): ActionResult => {
    if (extraDays < 1 || extraDays > 90) {
      return { ok: false, message: 'Extension must be between 1 and 90 days.' };
    }
    const rental = db.locker_rentals.find((r) => r.rental_id === rentalId);
    if (!rental) return { ok: false, message: 'Rental record not found.' };
    const locker = db.lockers.find((l) => l.locker_id === rental.locker_id);
    if (!locker) return { ok: false, message: 'Locker not found.' };

    const newEndDate = addDays(rental.end_date, extraDays);
    if (
      hasOverlappingAllocation(
        rental.locker_id,
        addDays(rental.end_date, 1),
        newEndDate,
        rental.rental_id
      )
    ) {
      return {
        ok: false,
        message:
          'Renewal conflicts with another approved reservation on this locker.',
      };
    }

    const extraCost = extraDays * locker.price;
    const today = getTodayString();
    const paymentId = `PAY-${5000 + db.payments.length + Math.floor(Math.random() * 90 + 10)}`;

    const renewalPayment: PaymentRecord = {
      payment_id: paymentId,
      rental_id: rental.rental_id,
      user_id: rental.user_id,
      amount: extraCost,
      payment_date: today,
      payment_method: paymentMethod,
      payment_status: 'Paid',
    };

    const notif = makeNotification(
      rental.user_id,
      'Rental Renewal Confirmed',
      `Locker ${locker.locker_number} extended by ${extraDays} days until ${newEndDate}.`,
      'renewal'
    );

    setDb((prev) => ({
      ...prev,
      locker_rentals: prev.locker_rentals.map((r) =>
        r.rental_id === rentalId
          ? { ...r, end_date: newEndDate, amount: r.amount + extraCost }
          : r
      ),
      payments: [renewalPayment, ...prev.payments],
      notifications: [notif, ...prev.notifications],
    }));

    pushToast(
      'success',
      `Rental extended by ${extraDays} days (simulated charge ₹${extraCost.toFixed(2)}).`
    );
    return { ok: true, message: 'Rental renewed.' };
  };

  const requestLockerRelease = (rentalId: string): ActionResult => {
    const result = completeRental(rentalId);
    return result;
  };

  const approveBooking = (rentalId: string): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const rental = db.locker_rentals.find((r) => r.rental_id === rentalId);
    if (!rental) return { ok: false, message: 'Booking not found.' };
    const locker = db.lockers.find((l) => l.locker_id === rental.locker_id);
    if (!locker) return { ok: false, message: 'Locker not found.' };

    if (locker.status === 'Maintenance') {
      return {
        ok: false,
        message: `Locker ${locker.locker_number} is currently under maintenance.`,
      };
    }
    if (
      hasOverlappingAllocation(
        locker.locker_id,
        rental.start_date,
        rental.end_date,
        rental.rental_id
      )
    ) {
      return {
        ok: false,
        message: `Overlapping active or approved rental exists on locker ${locker.locker_number}.`,
      };
    }

    const today = getTodayString();
    const startsNow = rental.start_date <= today;
    const nextBookingStatus = startsNow ? 'Active' : 'Approved';
    const nextLockerStatus: LockerStatus = startsNow ? 'Occupied' : 'Reserved';

    const userNotif1 = makeNotification(
      rental.user_id,
      'Booking Approved',
      `Your booking ${rental.rental_id} for locker ${locker.locker_number} has been approved.`,
      'approval'
    );
    const userNotif2 = makeNotification(
      rental.user_id,
      'Locker Allocated',
      `Locker ${locker.locker_number} at ${locker.location} is now allocated (${rental.start_date} – ${rental.end_date}).`,
      'allocation'
    );
    const userNotif3 = makeNotification(
      rental.user_id,
      'Simulated Payment Recorded',
      `Simulated prototype payment for booking ${rental.rental_id} (₹${rental.amount.toFixed(2)}) marked Paid.`,
      'payment'
    );

    setDb((prev) => ({
      ...prev,
      locker_rentals: prev.locker_rentals.map((r) =>
        r.rental_id === rentalId
          ? {
              ...r,
              booking_status: nextBookingStatus,
              payment_status: 'Paid',
            }
          : r
      ),
      payments: prev.payments.map((p) =>
        p.rental_id === rentalId ? { ...p, payment_status: 'Paid' } : p
      ),
      lockers: prev.lockers.map((l) =>
        l.locker_id === locker.locker_id ? { ...l, status: nextLockerStatus } : l
      ),
      notifications: [userNotif1, userNotif2, userNotif3, ...prev.notifications],
    }));

    pushToast(
      'success',
      `Approved ${rentalId} and allocated locker ${locker.locker_number}.`
    );
    return { ok: true, message: 'Booking approved.' };
  };

  const rejectBooking = (rentalId: string, reason: string): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      return { ok: false, message: 'Please provide a rejection reason.' };
    }
    const rental = db.locker_rentals.find((r) => r.rental_id === rentalId);
    if (!rental) return { ok: false, message: 'Booking not found.' };
    const locker = db.lockers.find((l) => l.locker_id === rental.locker_id);

    const userNotif = makeNotification(
      rental.user_id,
      'Booking Request Rejected',
      `Request ${rental.rental_id} for locker ${locker?.locker_number ?? ''} was declined: ${trimmed}`,
      'rejection'
    );

    setDb((prev) => {
      const updatedRentals = prev.locker_rentals.map((r) =>
        r.rental_id === rentalId
          ? {
              ...r,
              booking_status: 'Rejected' as const,
              payment_status: 'Failed' as const,
              rejection_reason: trimmed,
            }
          : r
      );
      const updatedPayments = prev.payments.map((p) =>
        p.rental_id === rentalId
          ? { ...p, payment_status: 'Failed' as const }
          : p
      );
      const updatedLockers = prev.lockers.map((l) => {
        if (l.locker_id !== rental.locker_id) return l;
        return {
          ...l,
          status: resolveLockerStatusAfterChange(
            l.locker_id,
            l.status,
            updatedRentals,
            prev.maintenance_records
          ),
        };
      });
      return {
        ...prev,
        locker_rentals: updatedRentals,
        payments: updatedPayments,
        lockers: updatedLockers,
        notifications: [userNotif, ...prev.notifications],
      };
    });

    pushToast('info', `Rejected booking ${rentalId}.`);
    return { ok: true, message: 'Booking rejected.' };
  };

  const addLocker = (payload: {
    locker_number: string;
    location: string;
    size: LockerSize;
    price: number;
    status: LockerStatus;
    description: string;
  }): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const num = payload.locker_number.trim().toUpperCase();
    if (!num) return { ok: false, message: 'Locker number is required.' };
    if (db.lockers.some((l) => l.locker_number.toUpperCase() === num)) {
      return { ok: false, message: `Locker ${num} already exists.` };
    }
    if (payload.price <= 0) {
      return { ok: false, message: 'Daily price must be greater than ₹0.' };
    }

    const nextIdx = db.lockers.length + 1;
    const newLocker: Locker = {
      locker_id: `LOC-${String(nextIdx).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
      locker_number: num,
      location: payload.location.trim(),
      size: payload.size,
      price: Number(payload.price),
      status: payload.status,
      description: payload.description.trim(),
    };

    setDb((prev) => ({
      ...prev,
      lockers: [newLocker, ...prev.lockers],
    }));

    pushToast('success', `Added locker ${newLocker.locker_number}.`);
    return { ok: true, message: 'Locker created.' };
  };

  const updateLocker = (
    lockerId: string,
    payload: Partial<Omit<Locker, 'locker_id'>>
  ): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    if (payload.price !== undefined && payload.price <= 0) {
      return { ok: false, message: 'Price must be positive.' };
    }
    if (payload.locker_number) {
      const upper = payload.locker_number.trim().toUpperCase();
      if (
        db.lockers.some(
          (l) => l.locker_id !== lockerId && l.locker_number.toUpperCase() === upper
        )
      ) {
        return { ok: false, message: `Locker number ${upper} is already taken.` };
      }
    }

    setDb((prev) => ({
      ...prev,
      lockers: prev.lockers.map((l) =>
        l.locker_id === lockerId
          ? {
              ...l,
              ...payload,
              locker_number: payload.locker_number
                ? payload.locker_number.trim().toUpperCase()
                : l.locker_number,
            }
          : l
      ),
    }));

    pushToast('success', 'Locker configuration saved.');
    return { ok: true, message: 'Locker updated.' };
  };

  const deleteLocker = (lockerId: string): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const hasActiveRental = db.locker_rentals.some(
      (r) =>
        r.locker_id === lockerId &&
        (r.booking_status === 'Active' || r.booking_status === 'Approved')
    );
    if (hasActiveRental) {
      return {
        ok: false,
        message: 'Cannot delete a locker with active or approved rentals.',
      };
    }

    const target = db.lockers.find((l) => l.locker_id === lockerId);
    setDb((prev) => ({
      ...prev,
      lockers: prev.lockers.filter((l) => l.locker_id !== lockerId),
    }));

    pushToast('info', `Deleted locker ${target?.locker_number ?? lockerId}.`);
    return { ok: true, message: 'Locker deleted.' };
  };

  const updateUser = (
    userId: string,
    payload: { name: string; email: string; phone: string; status: 'Active' | 'Inactive' }
  ): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const normalized = payload.email.trim().toLowerCase();
    if (
      db.users.some(
        (u) => u.user_id !== userId && u.email.toLowerCase() === normalized
      )
    ) {
      return { ok: false, message: 'Email address is already in use.' };
    }

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.user_id === userId
          ? {
              ...u,
              name: payload.name.trim(),
              email: normalized,
              phone: payload.phone.trim(),
              status: payload.status,
            }
          : u
      ),
    }));
    pushToast('success', 'User account updated.');
    return { ok: true, message: 'User updated.' };
  };

  const toggleUserStatus = (userId: string): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.user_id === userId
          ? { ...u, status: u.status === 'Active' ? 'Inactive' : 'Active' }
          : u
      ),
    }));
    pushToast('info', 'User account status updated.');
    return { ok: true, message: 'User status toggled.' };
  };

  const completeRental = (rentalId: string): ActionResult => {
    const rental = db.locker_rentals.find((r) => r.rental_id === rentalId);
    if (!rental) return { ok: false, message: 'Rental not found.' };
    if (
      currentUser?.role !== 'admin' &&
      rental.user_id !== currentUser?.user_id
    ) {
      return { ok: false, message: 'Unauthorized action.' };
    }

    const today = getTodayString();
    const locker = db.lockers.find((l) => l.locker_id === rental.locker_id);

    const userNotif = makeNotification(
      rental.user_id,
      'Locker Released & Completed',
      `Rental ${rental.rental_id} for locker ${locker?.locker_number ?? ''} is marked completed.`,
      'allocation'
    );

    setDb((prev) => {
      const updatedRentals = prev.locker_rentals.map((r) =>
        r.rental_id === rentalId
          ? {
              ...r,
              booking_status: 'Completed' as const,
              completion_date: today,
            }
          : r
      );
      const updatedLockers = prev.lockers.map((l) => {
        if (l.locker_id !== rental.locker_id) return l;
        return {
          ...l,
          status: resolveLockerStatusAfterChange(
            l.locker_id,
            l.status,
            updatedRentals,
            prev.maintenance_records
          ),
        };
      });
      return {
        ...prev,
        locker_rentals: updatedRentals,
        lockers: updatedLockers,
        notifications: [userNotif, ...prev.notifications],
      };
    });

    pushToast('success', `Rental ${rentalId} completed and locker released.`);
    return { ok: true, message: 'Rental completed.' };
  };

  const reportMaintenance = (payload: {
    lockerId: string;
    issueDescription: string;
    startDate: string;
  }): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const locker = db.lockers.find((l) => l.locker_id === payload.lockerId);
    if (!locker) return { ok: false, message: 'Locker not found.' };

    const recordId = `MNT-${211 + db.maintenance_records.length}`;
    const newRecord = {
      maintenance_id: recordId,
      locker_id: locker.locker_id,
      issue_description: payload.issueDescription.trim(),
      start_date: payload.startDate,
      status: 'In Progress' as const,
    };

    const adminNotif = makeNotification(
      'ADMIN',
      'Locker Placed in Maintenance',
      `Locker ${locker.locker_number} flagged for maintenance (${recordId}).`,
      'maintenance'
    );

    setDb((prev) => ({
      ...prev,
      maintenance_records: [newRecord, ...prev.maintenance_records],
      lockers: prev.lockers.map((l) =>
        l.locker_id === locker.locker_id ? { ...l, status: 'Maintenance' } : l
      ),
      notifications: [adminNotif, ...prev.notifications],
    }));

    pushToast('info', `Locker ${locker.locker_number} moved to Maintenance.`);
    return { ok: true, message: 'Maintenance logged.' };
  };

  const completeMaintenance = (
    maintenanceId: string,
    completionDate: string
  ): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const record = db.maintenance_records.find(
      (m) => m.maintenance_id === maintenanceId
    );
    if (!record) return { ok: false, message: 'Maintenance record not found.' };

    setDb((prev) => {
      const updatedMaint = prev.maintenance_records.map((m) =>
        m.maintenance_id === maintenanceId
          ? {
              ...m,
              status: 'Completed' as const,
              completion_date: completionDate,
            }
          : m
      );
      const updatedLockers = prev.lockers.map((l) => {
        if (l.locker_id !== record.locker_id) return l;
        const stillInMaint = updatedMaint.some(
          (m) => m.locker_id === l.locker_id && m.status === 'In Progress'
        );
        if (stillInMaint) return { ...l, status: 'Maintenance' as const };
        const hasActive = prev.locker_rentals.some(
          (r) => r.locker_id === l.locker_id && r.booking_status === 'Active'
        );
        if (hasActive) return { ...l, status: 'Occupied' as const };
        const hasApproved = prev.locker_rentals.some(
          (r) => r.locker_id === l.locker_id && r.booking_status === 'Approved'
        );
        if (hasApproved) return { ...l, status: 'Reserved' as const };
        return { ...l, status: 'Available' as const };
      });
      return {
        ...prev,
        maintenance_records: updatedMaint,
        lockers: updatedLockers,
      };
    });

    pushToast('success', 'Repair completed and locker availability restored.');
    return { ok: true, message: 'Repair completed.' };
  };

  const updatePaymentStatus = (
    paymentId: string,
    status: PaymentStatus
  ): ActionResult => {
    if (currentUser?.role !== 'admin') {
      return { ok: false, message: 'Administrator permissions required.' };
    }
    const payment = db.payments.find((p) => p.payment_id === paymentId);
    if (!payment) return { ok: false, message: 'Payment record not found.' };

    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.payment_id === paymentId ? { ...p, payment_status: status } : p
      ),
      locker_rentals: prev.locker_rentals.map((r) =>
        r.rental_id === payment.rental_id ? { ...r, payment_status: status } : r
      ),
    }));

    pushToast('success', `Payment ${paymentId} updated to ${status}.`);
    return { ok: true, message: 'Payment status updated.' };
  };

  const markNotificationRead = (notificationId: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.notification_id === notificationId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    const targetRecipient =
      currentUser.role === 'admin' ? 'ADMIN' : currentUser.user_id;
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.recipient_id === targetRecipient ? { ...n, read: true } : n
      ),
    }));
  };

  const resetDatabase = () => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    pushToast('info', 'Sample database reset to initial 100-locker dataset.');
  };

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        theme,
        toggleTheme,
        toasts,
        dismissToast,
        pushToast,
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
