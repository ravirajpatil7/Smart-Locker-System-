import {
  AppNotification,
  BookingStatus,
  Locker,
  LockerRental,
  LockerSize,
  LockerStatus,
  MaintenanceRecord,
  NotificationCategory,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  User,
  UserRole,
  UserStatus,
} from '../types/locker';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');

// JWT token is kept strictly in JS memory (never written to localStorage/sessionStorage).
let authToken: string | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export class ApiError extends Error {
  status: number;
  path?: string;

  constructor(message: string, status = 0, path?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.path = path;
  }
}

// --- Enum mappers between Java Spring Boot enums and existing UI labels ---

const sizeFromApi: Record<string, LockerSize> = {
  SMALL: 'Small',
  MEDIUM: 'Medium',
  LARGE: 'Large',
  EXTRA_LARGE: 'Extra Large',
};
const sizeToApi: Record<LockerSize, string> = {
  Small: 'SMALL',
  Medium: 'MEDIUM',
  Large: 'LARGE',
  'Extra Large': 'EXTRA_LARGE',
};

const lockerStatusFromApi: Record<string, LockerStatus> = {
  AVAILABLE: 'Available',
  OCCUPIED: 'Occupied',
  RESERVED: 'Reserved',
  MAINTENANCE: 'Maintenance',
};
const lockerStatusToApi: Record<LockerStatus, string> = {
  Available: 'AVAILABLE',
  Occupied: 'OCCUPIED',
  Reserved: 'RESERVED',
  Maintenance: 'MAINTENANCE',
};

const bookingStatusFromApi: Record<string, BookingStatus> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  ACTIVE: 'Active',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
};
const bookingStatusToApi: Record<BookingStatus, string> = {
  Pending: 'PENDING',
  Approved: 'APPROVED',
  Active: 'ACTIVE',
  Rejected: 'REJECTED',
  Completed: 'COMPLETED',
  Cancelled: 'CANCELLED',
};

const paymentStatusFromApi: Record<string, PaymentStatus> = {
  PAID: 'Paid',
  PENDING: 'Pending',
  FAILED: 'Failed',
};
const paymentStatusToApi: Record<PaymentStatus, string> = {
  Paid: 'PAID',
  Pending: 'PENDING',
  Failed: 'FAILED',
};

const paymentMethodFromApi: Record<string, PaymentMethod> = {
  CAMPUS_CARD: 'Campus Card',
  UPI_INSTANT: 'UPI / Instant',
  CREDIT_CARD: 'Credit Card',
  NET_BANKING: 'Net Banking',
};
const paymentMethodToApi: Record<PaymentMethod, string> = {
  'Campus Card': 'CAMPUS_CARD',
  'UPI / Instant': 'UPI_INSTANT',
  'Credit Card': 'CREDIT_CARD',
  'Net Banking': 'NET_BANKING',
};

const userRoleFromApi: Record<string, UserRole> = {
  ADMIN: 'admin',
  USER: 'user',
};

const userStatusFromApi: Record<string, UserStatus> = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
};
const userStatusToApi: Record<UserStatus, string> = {
  Active: 'ACTIVE',
  Inactive: 'INACTIVE',
};

const maintenanceStatusFromApi: Record<string, MaintenanceRecord['status']> = {
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

const notifCategoryFromApi: Record<string, NotificationCategory> = {
  BOOKING: 'booking',
  APPROVAL: 'approval',
  REJECTION: 'rejection',
  ALLOCATION: 'allocation',
  EXPIRY: 'expiry',
  RENEWAL: 'renewal',
  PAYMENT: 'payment',
  MAINTENANCE: 'maintenance',
};

// --- Backend DTO shapes ---

interface ApiUser {
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  registrationDate: string;
}

interface ApiLocker {
  lockerId: string;
  lockerNumber: string;
  location: string;
  size: string;
  price: number;
  status: string;
  description: string;
}

interface ApiRental {
  rentalId: string;
  userId: string;
  lockerId: string;
  bookingDate: string;
  startDate: string;
  endDate: string;
  amount: number;
  bookingStatus: string;
  paymentStatus: string;
  rejectionReason?: string | null;
  completionDate?: string | null;
}

interface ApiPayment {
  paymentId: string;
  rentalId: string;
  userId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  paymentStatus: string;
}

interface ApiMaintenance {
  maintenanceId: string;
  lockerId: string;
  issueDescription: string;
  startDate: string;
  completionDate?: string | null;
  status: string;
}

interface ApiNotification {
  notificationId: string;
  recipientId: string;
  title: string;
  message: string;
  category: string;
  createdAt: string;
  read: boolean;
}

export interface DbHealthTableInfo {
  accessible: boolean;
  rowCount: number;
}

export interface DbHealthResponse {
  connected: boolean;
  selectOne?: number;
  connectionMethod?: string;
  instanceConnectionName?: string | null;
  ipTypes?: string;
  database?: string;
  allTablesAccessible?: boolean;
  tables?: Record<string, DbHealthTableInfo>;
  missingTables?: string[];
  errorType?: string;
  message?: string;
  timestamp?: string;
}

export interface AdminDashboardSummary {
  totalLockers: number;
  availableLockers: number;
  occupiedLockers: number;
  reservedLockers: number;
  maintenanceLockers: number;
  totalUsers: number;
  pendingRequests: number;
  overdueRentals: number;
  totalRevenueInr: number;
  currency: string;
  statusDistribution: Record<string, number>;
  monthlyRevenue: { month: string; revenueInr: number; bookings: number }[];
}

export interface UserDashboardSummary {
  totalBookings: number;
  activeLockers: number;
  pendingRequests: number;
  completedRentals: number;
  unreadNotifications: number;
  totalSpentInr: number;
  currency: string;
}

// --- DTO -> Frontend Model Adapters ---

function mapUser(u: ApiUser): User {
  return {
    user_id: u.userId,
    name: u.name,
    email: u.email,
    password: '', // Password hash is never exposed by backend
    phone: u.phone,
    role: userRoleFromApi[u.role] ?? 'user',
    status: userStatusFromApi[u.status] ?? 'Active',
    registration_date: u.registrationDate,
  };
}

function mapLocker(l: ApiLocker): Locker {
  return {
    locker_id: l.lockerId,
    locker_number: l.lockerNumber,
    location: l.location,
    size: sizeFromApi[l.size] ?? 'Small',
    price: Number(l.price),
    status: lockerStatusFromApi[l.status] ?? 'Available',
    description: l.description,
  };
}

function mapRental(r: ApiRental): LockerRental {
  return {
    rental_id: r.rentalId,
    user_id: r.userId,
    locker_id: r.lockerId,
    booking_date: r.bookingDate,
    start_date: r.startDate,
    end_date: r.endDate,
    amount: Number(r.amount),
    booking_status: bookingStatusFromApi[r.bookingStatus] ?? 'Pending',
    payment_status: paymentStatusFromApi[r.paymentStatus] ?? 'Pending',
    rejection_reason: r.rejectionReason ?? undefined,
    completion_date: r.completionDate ?? undefined,
  };
}

function mapPayment(p: ApiPayment): PaymentRecord {
  return {
    payment_id: p.paymentId,
    rental_id: p.rentalId,
    user_id: p.userId,
    amount: Number(p.amount),
    payment_date: p.paymentDate,
    payment_method: paymentMethodFromApi[p.paymentMethod] ?? 'UPI / Instant',
    payment_status: paymentStatusFromApi[p.paymentStatus] ?? 'Pending',
  };
}

function mapMaintenance(m: ApiMaintenance): MaintenanceRecord {
  return {
    maintenance_id: m.maintenanceId,
    locker_id: m.lockerId,
    issue_description: m.issueDescription,
    start_date: m.startDate,
    completion_date: m.completionDate ?? undefined,
    status: maintenanceStatusFromApi[m.status] ?? 'In Progress',
  };
}

function mapNotification(n: ApiNotification): AppNotification {
  return {
    notification_id: n.notificationId,
    recipient_id: n.recipientId,
    title: n.title,
    message: n.message,
    category: notifCategoryFromApi[n.category] ?? 'booking',
    created_at: n.createdAt,
    read: Boolean(n.read),
  };
}

// --- Core HTTP Helper ---

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (requireAuth && authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Cannot connect to backend server at ${API_BASE_URL}. Ensure the Spring Boot backend and Google Cloud SQL (MySQL) connection are running.`,
      0,
      path
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const hasJson = contentType.includes('application/json');
  const body = hasJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message =
      (body && (body.message || body.error)) ||
      `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status, path);
  }

  return body as T;
}

// --- API Surface ---

export const api = {
  // Health & DB verification
  async checkHealth(): Promise<{ status: string }> {
    return request('/health', { method: 'GET' }, false);
  },

  async checkDbHealth(): Promise<DbHealthResponse> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    try {
      const res = await fetch(`${API_BASE_URL}/health/db`, { method: 'GET', headers });
      const data = (await res.json().catch(() => null)) as DbHealthResponse | null;
      if (data) return data;
      return {
        connected: false,
        allTablesAccessible: false,
        message: `Health check returned HTTP ${res.status}.`,
      };
    } catch {
      return {
        connected: false,
        allTablesAccessible: false,
        message: `Cannot reach Spring Boot backend at ${API_BASE_URL}.`,
      };
    }
  },

  // Auth
  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: ApiUser }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      },
      false
    );
    return { token: data.token, user: mapUser(data.user) };
  },

  async register(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }): Promise<{ token: string; user: User }> {
    const data = await request<{ token: string; user: ApiUser }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name: payload.name.trim(),
          email: payload.email.trim(),
          phone: payload.phone.trim(),
          password: payload.password,
        }),
      },
      false
    );
    return { token: data.token, user: mapUser(data.user) };
  },

  async getMe(): Promise<User> {
    const data = await request<ApiUser>('/auth/me', { method: 'GET' });
    return mapUser(data);
  },

  // Profile & Users
  async updateProfile(payload: { name: string; phone: string }): Promise<User> {
    const data = await request<ApiUser>('/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: payload.name.trim(),
        phone: payload.phone.trim(),
      }),
    });
    return mapUser(data);
  },

  async listUsers(): Promise<User[]> {
    const data = await request<ApiUser[]>('/admin/users', { method: 'GET' });
    return (data ?? []).map(mapUser);
  },

  async updateUser(
    userId: string,
    payload: { name: string; email: string; phone: string; status: UserStatus }
  ): Promise<User> {
    const data = await request<ApiUser>(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        status: userStatusToApi[payload.status],
      }),
    });
    return mapUser(data);
  },

  async toggleUserStatus(userId: string): Promise<User> {
    const data = await request<ApiUser>(
      `/admin/users/${encodeURIComponent(userId)}/toggle-status`,
      { method: 'POST' }
    );
    return mapUser(data);
  },

  // Lockers
  async listLockers(params?: {
    location?: string;
    size?: LockerSize;
    status?: LockerStatus;
    minPrice?: number;
    maxPrice?: number;
    query?: string;
  }): Promise<Locker[]> {
    const qs = new URLSearchParams();
    if (params?.location) qs.set('location', params.location);
    if (params?.size) qs.set('size', sizeToApi[params.size]);
    if (params?.status) qs.set('status', lockerStatusToApi[params.status]);
    if (params?.minPrice !== undefined) qs.set('minPrice', String(params.minPrice));
    if (params?.maxPrice !== undefined) qs.set('maxPrice', String(params.maxPrice));
    if (params?.query) qs.set('query', params.query);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const data = await request<ApiLocker[]>(`/lockers${suffix}`, { method: 'GET' }, false);
    return (data ?? []).map(mapLocker);
  },

  async createLocker(payload: {
    locker_number: string;
    location: string;
    size: LockerSize;
    price: number;
    status: LockerStatus;
    description: string;
  }): Promise<Locker> {
    const data = await request<ApiLocker>('/admin/lockers', {
      method: 'POST',
      body: JSON.stringify({
        lockerNumber: payload.locker_number.trim().toUpperCase(),
        location: payload.location.trim(),
        size: sizeToApi[payload.size],
        price: Number(payload.price),
        status: lockerStatusToApi[payload.status],
        description: payload.description.trim(),
      }),
    });
    return mapLocker(data);
  },

  async updateLocker(
    lockerId: string,
    payload: Partial<Omit<Locker, 'locker_id'>>
  ): Promise<Locker> {
    const body: Record<string, unknown> = {};
    if (payload.locker_number !== undefined) {
      body.lockerNumber = payload.locker_number.trim().toUpperCase();
    }
    if (payload.location !== undefined) body.location = payload.location.trim();
    if (payload.size !== undefined) body.size = sizeToApi[payload.size];
    if (payload.price !== undefined) body.price = Number(payload.price);
    if (payload.status !== undefined) body.status = lockerStatusToApi[payload.status];
    if (payload.description !== undefined) body.description = payload.description.trim();

    const data = await request<ApiLocker>(
      `/admin/lockers/${encodeURIComponent(lockerId)}`,
      { method: 'PUT', body: JSON.stringify(body) }
    );
    return mapLocker(data);
  },

  async deleteLocker(lockerId: string): Promise<{ ok: boolean; message: string }> {
    return request(`/admin/lockers/${encodeURIComponent(lockerId)}`, {
      method: 'DELETE',
    });
  },

  // Bookings & Rentals
  async getMyBookings(): Promise<LockerRental[]> {
    const data = await request<ApiRental[]>('/bookings/my', { method: 'GET' });
    return (data ?? []).map(mapRental);
  },

  async getAllBookings(status?: BookingStatus): Promise<LockerRental[]> {
    const qs = status ? `?status=${encodeURIComponent(bookingStatusToApi[status])}` : '';
    const data = await request<ApiRental[]>(`/admin/bookings${qs}`, { method: 'GET' });
    return (data ?? []).map(mapRental);
  },

  async submitBooking(payload: {
    lockerId: string;
    startDate: string;
    endDate: string;
    paymentMethod: PaymentMethod;
  }): Promise<LockerRental> {
    const data = await request<ApiRental>('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        lockerId: payload.lockerId,
        startDate: payload.startDate,
        endDate: payload.endDate,
        paymentMethod: paymentMethodToApi[payload.paymentMethod],
      }),
    });
    return mapRental(data);
  },

  async cancelBooking(rentalId: string): Promise<LockerRental> {
    const data = await request<ApiRental>(
      `/bookings/${encodeURIComponent(rentalId)}/cancel`,
      { method: 'POST' }
    );
    return mapRental(data);
  },

  async renewBooking(
    rentalId: string,
    extraDays: number,
    paymentMethod: PaymentMethod
  ): Promise<LockerRental> {
    const data = await request<ApiRental>(
      `/bookings/${encodeURIComponent(rentalId)}/renew`,
      {
        method: 'POST',
        body: JSON.stringify({
          extraDays,
          paymentMethod: paymentMethodToApi[paymentMethod],
        }),
      }
    );
    return mapRental(data);
  },

  async requestRelease(rentalId: string): Promise<{ ok: boolean; message: string }> {
    return request(`/bookings/${encodeURIComponent(rentalId)}/request-release`, {
      method: 'POST',
    });
  },

  async approveBooking(rentalId: string): Promise<LockerRental> {
    const data = await request<ApiRental>(
      `/admin/bookings/${encodeURIComponent(rentalId)}/approve`,
      { method: 'POST' }
    );
    return mapRental(data);
  },

  async rejectBooking(rentalId: string, reason: string): Promise<LockerRental> {
    const data = await request<ApiRental>(
      `/admin/bookings/${encodeURIComponent(rentalId)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      }
    );
    return mapRental(data);
  },

  async completeRental(rentalId: string): Promise<LockerRental> {
    const data = await request<ApiRental>(
      `/admin/bookings/${encodeURIComponent(rentalId)}/complete`,
      { method: 'POST' }
    );
    return mapRental(data);
  },

  // Payments
  async getMyPayments(): Promise<PaymentRecord[]> {
    const data = await request<ApiPayment[]>('/payments/my', { method: 'GET' });
    return (data ?? []).map(mapPayment);
  },

  async getAllPayments(): Promise<PaymentRecord[]> {
    const data = await request<ApiPayment[]>('/admin/payments', { method: 'GET' });
    return (data ?? []).map(mapPayment);
  },

  async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus
  ): Promise<PaymentRecord> {
    const data = await request<ApiPayment>(
      `/admin/payments/${encodeURIComponent(paymentId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status: paymentStatusToApi[status] }),
      }
    );
    return mapPayment(data);
  },

  // Maintenance
  async listMaintenance(): Promise<MaintenanceRecord[]> {
    const data = await request<ApiMaintenance[]>('/admin/maintenance', { method: 'GET' });
    return (data ?? []).map(mapMaintenance);
  },

  async reportMaintenance(payload: {
    lockerId: string;
    issueDescription: string;
    startDate: string;
  }): Promise<MaintenanceRecord> {
    const data = await request<ApiMaintenance>('/admin/maintenance', {
      method: 'POST',
      body: JSON.stringify({
        lockerId: payload.lockerId,
        issueDescription: payload.issueDescription.trim(),
        startDate: payload.startDate || undefined,
      }),
    });
    return mapMaintenance(data);
  },

  async completeMaintenance(
    maintenanceId: string,
    completionDate: string
  ): Promise<MaintenanceRecord> {
    const data = await request<ApiMaintenance>(
      `/admin/maintenance/${encodeURIComponent(maintenanceId)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ completionDate: completionDate || undefined }),
      }
    );
    return mapMaintenance(data);
  },

  // Notifications
  async listNotifications(): Promise<AppNotification[]> {
    const data = await request<ApiNotification[]>('/notifications', { method: 'GET' });
    return (data ?? []).map(mapNotification);
  },

  async markNotificationRead(notificationId: string): Promise<AppNotification> {
    const data = await request<ApiNotification>(
      `/notifications/${encodeURIComponent(notificationId)}/read`,
      { method: 'POST' }
    );
    return mapNotification(data);
  },

  async markAllNotificationsRead(): Promise<{ ok: boolean; message: string }> {
    return request('/notifications/read-all', { method: 'POST' });
  },

  // Dashboards
  async getUserDashboard(): Promise<UserDashboardSummary> {
    return request<UserDashboardSummary>('/dashboard/user', { method: 'GET' });
  },

  async getAdminDashboard(): Promise<AdminDashboardSummary> {
    return request<AdminDashboardSummary>('/admin/dashboard', { method: 'GET' });
  },
};
