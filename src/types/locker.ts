export type UserRole = 'admin' | 'user';
export type UserStatus = 'Active' | 'Inactive';

export interface User {
  user_id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  registration_date: string;
}

export type LockerStatus = 'Available' | 'Occupied' | 'Reserved' | 'Maintenance';
export type LockerSize = 'Small' | 'Medium' | 'Large' | 'Extra Large';

export interface Locker {
  locker_id: string;
  locker_number: string;
  location: string;
  size: LockerSize;
  price: number; // daily rental rate in INR (₹)
  status: LockerStatus;
  description: string;
}

export type BookingStatus =
  | 'Pending'
  | 'Approved'
  | 'Active'
  | 'Rejected'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Paid' | 'Pending' | 'Failed';
export type PaymentMethod =
  | 'Campus Card'
  | 'UPI / Instant'
  | 'Credit Card'
  | 'Net Banking';

export interface LockerRental {
  rental_id: string;
  user_id: string;
  locker_id: string;
  booking_date: string;
  start_date: string;
  end_date: string;
  amount: number;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  rejection_reason?: string;
  completion_date?: string;
}

export interface PaymentRecord {
  payment_id: string;
  rental_id: string;
  user_id: string;
  amount: number;
  payment_date: string;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
}

export interface MaintenanceRecord {
  maintenance_id: string;
  locker_id: string;
  issue_description: string;
  start_date: string;
  completion_date?: string;
  status: 'In Progress' | 'Completed';
}

export type NotificationCategory =
  | 'booking'
  | 'approval'
  | 'rejection'
  | 'allocation'
  | 'expiry'
  | 'renewal'
  | 'payment'
  | 'maintenance';

export interface AppNotification {
  notification_id: string;
  recipient_id: string; // user_id or 'ADMIN'
  title: string;
  message: string;
  category: NotificationCategory;
  created_at: string;
  read: boolean;
}

export interface SmartLockerDatabase {
  users: User[];
  lockers: Locker[];
  locker_rentals: LockerRental[];
  payments: PaymentRecord[];
  maintenance_records: MaintenanceRecord[];
  notifications: AppNotification[];
}
