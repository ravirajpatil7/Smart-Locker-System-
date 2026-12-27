import {
  AppNotification,
  Locker,
  LockerRental,
  LockerSize,
  MaintenanceRecord,
  PaymentMethod,
  PaymentRecord,
  SmartLockerDatabase,
  User,
} from '../types/locker';
import { addDays, diffDaysInclusive, getTodayString } from '../utils/dateUtils';

const LOCATIONS = [
  'Main Library',
  'Engineering Block A',
  'Student Hostel North',
  'Central Admin Hub',
  'Innovation Center',
  'Mall Atrium West',
];

const SIZE_CYCLE: LockerSize[] = ['Small', 'Medium', 'Large', 'Extra Large'];

const SIZE_PRICES: Record<LockerSize, number> = {
  Small: 30,
  Medium: 50,
  Large: 80,
  'Extra Large': 120,
};

const SIZE_DESCRIPTIONS: Record<LockerSize, string> = {
  Small: 'Compact compartment for backpacks, tablets, keys, and daily essentials.',
  Medium: 'Standard compartment ideal for laptops, textbooks, and courier parcels.',
  Large: 'Spacious bay suited for equipment cases, gym bags, and helmet storage.',
  'Extra Large': 'Oversized steel vault for luggage, lab kits, and bulk deliveries.',
};

const SAMPLE_NAMES = [
  'Aarav Sharma',
  'Maya Lin',
  'Liam Carter',
  'Sofia Rodriguez',
  'Noah Patel',
  'Chloe Bennett',
  'Ethan Brooks',
  'Zara Khan',
  'Lucas Meyer',
  'Ananya Verma',
  'Daniel Kim',
  'Olivia Foster',
  'Mateo Silva',
  'Hannah Nguyen',
  'Ryan Cooper',
  'Priya Nair',
  'Sebastian Cole',
  'Nadia Hassan',
  'Owen Gallagher',
  'Isabella Rossi',
];

const PAYMENT_METHODS: PaymentMethod[] = [
  'Campus Card',
  'UPI / Instant',
  'Credit Card',
  'Net Banking',
];

export function createSeedDatabase(): SmartLockerDatabase {
  const today = getTodayString();

  // 1 Admin + 20 Registered Users
  const adminUser: User = {
    user_id: 'ADM-001',
    name: 'Elena Vance',
    email: 'admin@smartlocker.io',
    password: 'Admin@123',
    phone: '+1 (555) 204-8800',
    role: 'admin',
    status: 'Active',
    registration_date: addDays(today, -180),
  };

  const registeredUsers: User[] = SAMPLE_NAMES.map((name, idx) => {
    const num = String(idx + 1).padStart(3, '0');
    const slug = name.toLowerCase().replace(/\s+/g, '.');
    return {
      user_id: `USR-${num}`,
      name,
      email: idx === 0 ? 'aarav.sharma@campus.edu' : `${slug}@campus.edu`,
      password: 'User@123',
      phone: `+1 (555) ${String(310 + idx).padStart(3, '0')}-${String(1040 + idx * 17).padStart(4, '0')}`,
      role: 'user',
      status: idx === 17 || idx === 19 ? 'Inactive' : 'Active',
      registration_date: addDays(today, -(150 - idx * 6)),
    };
  });

  const users: User[] = [adminUser, ...registeredUsers];

  // 100 Lockers: 60 Available (L001-L060), 30 Occupied (L061-L090), 10 Maintenance (L091-L100)
  const lockers: Locker[] = Array.from({ length: 100 }, (_, i) => {
    const index = i + 1;
    const padded = String(index).padStart(3, '0');
    const size = SIZE_CYCLE[i % SIZE_CYCLE.length];
    const location = LOCATIONS[i % LOCATIONS.length];
    const status =
      index <= 60 ? 'Available' : index <= 90 ? 'Occupied' : 'Maintenance';

    return {
      locker_id: `LOC-${padded}`,
      locker_number: `L${padded}`,
      location,
      size,
      price: SIZE_PRICES[size],
      status,
      description: `${location} — ${SIZE_DESCRIPTIONS[size]}`,
    };
  });

  const locker_rentals: LockerRental[] = [];
  const payments: PaymentRecord[] = [];
  const maintenance_records: MaintenanceRecord[] = [];
  const notifications: AppNotification[] = [];

  let rentalSeq = 1001;
  let paymentSeq = 5001;

  // 30 Active rentals corresponding to Occupied lockers L061..L090
  for (let i = 0; i < 30; i++) {
    const locker = lockers[60 + i]; // L061..L090
    const user = registeredUsers[i % 18]; // Active users
    const isOverdue = i >= 27; // 3 overdue active rentals for admin testing
    const startOffset = isOverdue ? -18 : -(2 + (i % 12));
    const endOffset = isOverdue ? -(2 + (i % 3)) : i === 0 ? 4 : 3 + (i % 14);
    const startDate = addDays(today, startOffset);
    const endDate = addDays(today, endOffset);
    const bookingDate = addDays(startDate, -1);
    const days = diffDaysInclusive(startDate, endDate);
    const amount = days * locker.price;
    const rentalId = `BK-${rentalSeq++}`;
    const paymentId = `PAY-${paymentSeq++}`;
    const method = PAYMENT_METHODS[i % PAYMENT_METHODS.length];

    locker_rentals.push({
      rental_id: rentalId,
      user_id: user.user_id,
      locker_id: locker.locker_id,
      booking_date: bookingDate,
      start_date: startDate,
      end_date: endDate,
      amount,
      booking_status: 'Active',
      payment_status: 'Paid',
    });

    payments.push({
      payment_id: paymentId,
      rental_id: rentalId,
      user_id: user.user_id,
      amount,
      payment_date: bookingDate,
      payment_method: method,
      payment_status: 'Paid',
    });
  }

  // 10 Pending booking requests on available lockers L002..L011
  for (let i = 0; i < 10; i++) {
    const locker = lockers[1 + i]; // L002..L011 (Available until approved)
    const user = registeredUsers[i % 10];
    const startDate = addDays(today, 1 + (i % 4));
    const endDate = addDays(startDate, 4 + (i % 6));
    const bookingDate = addDays(today, -(i % 2));
    const days = diffDaysInclusive(startDate, endDate);
    const amount = days * locker.price;
    const rentalId = `BK-${rentalSeq++}`;
    const paymentId = `PAY-${paymentSeq++}`;
    const method = PAYMENT_METHODS[(i + 1) % PAYMENT_METHODS.length];

    locker_rentals.push({
      rental_id: rentalId,
      user_id: user.user_id,
      locker_id: locker.locker_id,
      booking_date: bookingDate,
      start_date: startDate,
      end_date: endDate,
      amount,
      booking_status: 'Pending',
      payment_status: 'Pending',
    });

    payments.push({
      payment_id: paymentId,
      rental_id: rentalId,
      user_id: user.user_id,
      amount,
      payment_date: bookingDate,
      payment_method: method,
      payment_status: 'Pending',
    });
  }

  // 18 Completed historical rentals across past 6 months (for charts & rental history)
  const completedMonthOffsets = [
    -165, -152, -135, -124, -108, -96, -82, -70, -58, -45, -36, -28, -22, -16,
    -14, -10, -7, -4,
  ];
  for (let i = 0; i < completedMonthOffsets.length; i++) {
    const locker = lockers[12 + (i % 35)]; // Available lockers
    const user = i < 3 ? registeredUsers[0] : registeredUsers[i % 18];
    const startDate = addDays(today, completedMonthOffsets[i]);
    const endDate = addDays(startDate, 4 + (i % 7));
    const bookingDate = addDays(startDate, -1);
    const days = diffDaysInclusive(startDate, endDate);
    const amount = days * locker.price;
    const rentalId = `BK-${rentalSeq++}`;
    const paymentId = `PAY-${paymentSeq++}`;
    const method = PAYMENT_METHODS[i % PAYMENT_METHODS.length];

    locker_rentals.push({
      rental_id: rentalId,
      user_id: user.user_id,
      locker_id: locker.locker_id,
      booking_date: bookingDate,
      start_date: startDate,
      end_date: endDate,
      amount,
      booking_status: 'Completed',
      payment_status: 'Paid',
      completion_date: endDate,
    });

    payments.push({
      payment_id: paymentId,
      rental_id: rentalId,
      user_id: user.user_id,
      amount,
      payment_date: bookingDate,
      payment_method: method,
      payment_status: 'Paid',
    });
  }

  // 3 Rejected & 3 Cancelled bookings (including 1 for USR-001)
  const rejectedReasons = [
    'Selected zone scheduled for electrical inspection.',
    'Duplicate booking window detected for user quota.',
    'Facility access card requires renewal before allocation.',
  ];

  for (let i = 0; i < 3; i++) {
    const locker = lockers[20 + i];
    const user = i === 0 ? registeredUsers[0] : registeredUsers[3 + i];
    const startDate = addDays(today, -(15 + i * 5));
    const endDate = addDays(startDate, 5);
    const bookingDate = addDays(startDate, -2);
    const days = diffDaysInclusive(startDate, endDate);
    const amount = days * locker.price;
    const rentalId = `BK-${rentalSeq++}`;
    const paymentId = `PAY-${paymentSeq++}`;

    locker_rentals.push({
      rental_id: rentalId,
      user_id: user.user_id,
      locker_id: locker.locker_id,
      booking_date: bookingDate,
      start_date: startDate,
      end_date: endDate,
      amount,
      booking_status: 'Rejected',
      payment_status: 'Failed',
      rejection_reason: rejectedReasons[i],
    });

    payments.push({
      payment_id: paymentId,
      rental_id: rentalId,
      user_id: user.user_id,
      amount,
      payment_date: bookingDate,
      payment_method: PAYMENT_METHODS[i % PAYMENT_METHODS.length],
      payment_status: 'Failed',
    });
  }

  for (let i = 0; i < 3; i++) {
    const locker = lockers[30 + i];
    const user = i === 0 ? registeredUsers[0] : registeredUsers[6 + i];
    const startDate = addDays(today, -(20 + i * 4));
    const endDate = addDays(startDate, 3);
    const bookingDate = addDays(startDate, -1);
    const days = diffDaysInclusive(startDate, endDate);
    const amount = days * locker.price;
    const rentalId = `BK-${rentalSeq++}`;

    locker_rentals.push({
      rental_id: rentalId,
      user_id: user.user_id,
      locker_id: locker.locker_id,
      booking_date: bookingDate,
      start_date: startDate,
      end_date: endDate,
      amount,
      booking_status: 'Cancelled',
      payment_status: 'Failed',
    });
  }

  // 10 Active Maintenance records for lockers L091..L100 + 3 historical completed repairs
  const maintenanceIssues = [
    'Smart keypad solenoid unresponsive on door latch.',
    'QR optical scanner glass cracked and awaiting replacement.',
    'Low-voltage power bus calibration required on bay controller.',
    'Hinge alignment and steel door damper adjustment.',
    'RFID reader antenna intermittent signal fault.',
    'Internal LED strip short circuit detected during audit.',
    'Electronic lock actuator sticking when cold.',
    'Network PoE port replacement on locker bank spine.',
    'Door gasket seal replacement for moisture protection.',
    'Firmware security patch and keypad sensor replacement.',
  ];

  for (let i = 0; i < 10; i++) {
    const locker = lockers[90 + i]; // L091..L100
    maintenance_records.push({
      maintenance_id: `MNT-${String(201 + i)}`,
      locker_id: locker.locker_id,
      issue_description: maintenanceIssues[i],
      start_date: addDays(today, -(1 + (i % 6))),
      status: 'In Progress',
    });
  }

  for (let i = 0; i < 3; i++) {
    maintenance_records.push({
      maintenance_id: `MNT-${String(190 + i)}`,
      locker_id: lockers[5 + i].locker_id,
      issue_description: 'Routine preventive lock actuator lubrication and firmware update.',
      start_date: addDays(today, -(30 + i * 10)),
      completion_date: addDays(today, -(28 + i * 10)),
      status: 'Completed',
    });
  }

  // Notifications for USR-001 (Demo User) & ADMIN
  notifications.push(
    {
      notification_id: 'NTF-001',
      recipient_id: 'USR-001',
      title: 'Locker L061 Allocated',
      message: `Your active locker L061 at Main Library is active and expires on ${addDays(today, 4)}.`,
      category: 'allocation',
      created_at: addDays(today, -2),
      read: false,
    },
    {
      notification_id: 'NTF-002',
      recipient_id: 'USR-001',
      title: 'Rental Expiry Reminder',
      message: 'Locker L061 rental period ends in 4 days. Renew early to keep your reservation.',
      category: 'expiry',
      created_at: today,
      read: false,
    },
    {
      notification_id: 'NTF-003',
      recipient_id: 'USR-001',
      title: 'Booking Request Submitted',
      message: 'Request BK-1031 for locker L002 is pending administrator review.',
      category: 'booking',
      created_at: today,
      read: true,
    },
    {
      notification_id: 'NTF-004',
      recipient_id: 'USR-001',
      title: 'Simulated Payment Confirmed',
      message: 'Prototype payment receipt recorded for rental BK-1001.',
      category: 'payment',
      created_at: addDays(today, -3),
      read: true,
    },
    {
      notification_id: 'NTF-101',
      recipient_id: 'ADMIN',
      title: '10 Pending Booking Requests',
      message: 'Ten locker allocation requests are awaiting review in the Booking Requests queue.',
      category: 'booking',
      created_at: today,
      read: false,
    },
    {
      notification_id: 'NTF-102',
      recipient_id: 'ADMIN',
      title: 'Overdue Rentals Detected',
      message: 'Three active locker rentals have passed their scheduled end dates.',
      category: 'expiry',
      created_at: today,
      read: false,
    },
    {
      notification_id: 'NTF-103',
      recipient_id: 'ADMIN',
      title: 'Maintenance Queue Active',
      message: 'Lockers L091–L100 are currently offline under scheduled hardware maintenance.',
      category: 'maintenance',
      created_at: addDays(today, -1),
      read: true,
    }
  );

  return {
    users,
    lockers,
    locker_rentals,
    payments,
    maintenance_records,
    notifications,
  };
}
