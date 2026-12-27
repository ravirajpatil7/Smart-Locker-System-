# Smart Locker Allocation System — Java Spring Boot Backend

Complete **Java 17 / Spring Boot 3.3** REST API backend for the **Smart Locker Allocation System**, featuring role-based JWT authentication, BCrypt password hashing, date-overlap prevention, dynamic locker status synchronization, maintenance workflows, notifications, dashboard analytics, and **INR (`₹`)** rental pricing.

## Prerequisites
- **Java 17** or newer
- **Apache Maven 3.8+**

## Quick Start
```bash
cd java-backend
mvn spring-boot:run
```
The API starts on **`http://localhost:8080`**.

- Health check: `GET http://localhost:8080/api/health`
- H2 Console (local dev): `http://localhost:8080/h2-console`
  - JDBC URL: `jdbc:h2:mem:smartlocker`
  - Username: `sa` (empty password)

## Demo Accounts (Seeded Automatically)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@smartlocker.io` | `Admin@123` |
| **User** | `aarav.sharma@campus.edu` | `User@123` |

On startup, the backend seeds:
- **1 Admin + 20 User** accounts (BCrypt-hashed passwords)
- **100 Lockers** (`L001`–`L100`: 60 Available, 30 Occupied, 10 Maintenance)
  - Small: `₹30/day`, Medium: `₹50/day`, Large: `₹80/day`, Extra Large: `₹120/day`
- **30 Active Rentals** (including 3 overdue), **10 Pending Requests**, **18 Completed**, **3 Rejected**, **3 Cancelled**
- Corresponding **INR Payment Records**, **Maintenance Tickets**, and **Notifications**

## REST API Endpoints

### Public & Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/auth/login` | Login and receive Bearer JWT |
| `POST` | `/api/auth/register` | Register a new `USER` account |
| `GET` | `/api/auth/me` | Current authenticated user profile |
| `GET` | `/api/lockers` | Browse/filter lockers (`location`, `size`, `status`, `minPrice`, `maxPrice`, `query`) |
| `GET` | `/api/lockers/{lockerId}` | Get single locker details |

### Authenticated User
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `PUT` | `/api/profile` | Update name and phone number |
| `GET` | `/api/dashboard/user` | User KPI summary (counts & INR spend) |
| `GET` | `/api/bookings/my` | List logged-in user's bookings |
| `GET` | `/api/bookings/{rentalId}` | Get booking details |
| `POST` | `/api/bookings` | Submit booking request (prevents overlapping dates) |
| `POST` | `/api/bookings/{rentalId}/cancel` | Cancel pending/approved booking |
| `POST` | `/api/bookings/{rentalId}/renew` | Extend active booking (+ extra INR payment) |
| `POST` | `/api/bookings/{rentalId}/request-release` | Notify admin of early release request |
| `GET` | `/api/payments/my` | List user's INR payment records |
| `GET` | `/api/notifications` | List notifications |
| `POST` | `/api/notifications/{id}/read` | Mark notification as read |
| `POST` | `/api/notifications/read-all` | Mark all notifications as read |

### Admin Only (`ROLE_ADMIN`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Full KPIs, status distribution, 6-month INR revenue series |
| `POST` | `/api/admin/lockers` | Create new locker |
| `PUT` | `/api/admin/lockers/{lockerId}` | Update locker details/status/rate |
| `DELETE` | `/api/admin/lockers/{lockerId}` | Delete locker (blocked if active/approved booking exists) |
| `GET` | `/api/admin/users` | List registered users |
| `PUT` | `/api/admin/users/{userId}` | Edit user details & status |
| `POST` | `/api/admin/users/{userId}/toggle-status` | Toggle Active / Inactive |
| `GET` | `/api/admin/bookings` | List all bookings (optional `?status=PENDING`) |
| `POST` | `/api/admin/bookings/{rentalId}/approve` | Approve request → Active & Occupied |
| `POST` | `/api/admin/bookings/{rentalId}/reject` | Reject request with reason |
| `POST` | `/api/admin/bookings/{rentalId}/complete` | Complete rental & release locker |
| `GET` | `/api/admin/maintenance` | List maintenance logs |
| `POST` | `/api/admin/maintenance` | Report damaged locker → Maintenance |
| `POST` | `/api/admin/maintenance/{id}/complete` | Complete repair & sync locker status |
| `GET` | `/api/admin/payments` | List all INR payment transactions |
| `PATCH` | `/api/admin/payments/{id}/status` | Update payment status (`PAID`, `PENDING`, `FAILED`) |

## Using MySQL or PostgreSQL
1. Uncomment the MySQL or PostgreSQL dependency in `pom.xml`.
2. Set environment variables (or update `src/main/resources/application.properties`):
   - `DB_URL` (e.g. `jdbc:mysql://localhost:3306/smartlocker`)
   - `DB_DRIVER` (e.g. `com.mysql.cj.jdbc.Driver`)
   - `DB_USERNAME`
   - `DB_PASSWORD`
3. For production deployments, set `APP_JWT_SECRET` to a random string of at least 32 characters and disable the H2 console (`spring.h2.console.enabled=false`).

## Quick `curl` Test
```bash
# Login as demo user
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aarav.sharma@campus.edu","password":"User@123"}'

# Browse available Medium lockers
curl "http://localhost:8080/api/lockers?status=AVAILABLE&size=MEDIUM"
```

## Notes
- This backend is provided as a standalone Maven project under `/java-backend` because the AI Studio live preview container runs Node.js and does not include a JDK/Maven runtime.
- Remember to keep existing TypeScript/React frontend files separate or point the frontend's API base URL to `http://localhost:8080/api` when running both locally.
