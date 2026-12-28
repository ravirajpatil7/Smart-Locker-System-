# Smart Locker Allocation System — Java Spring Boot Backend (Google Cloud SQL)

Java 17 / Spring Boot 3.3.5 REST API backend connected to **Google Cloud SQL (MySQL 8.0)** using the **Cloud SQL Java Connector** (`com.google.cloud.sql:mysql-socket-factory-connector-j-8`).

This project runs **locally on Windows** while connecting securely over mTLS to your cloud-hosted MySQL 8.0 instance — no local MySQL Server and no `localhost:3306`.

## Architecture

```
React Frontend (http://localhost:5173)
       |
       v
Java Spring Boot Backend (http://localhost:8080/api)
       |  (Cloud SQL Java Connector / mTLS SocketFactory)
       v
Google Cloud SQL (MySQL 8.0) - database: smartlocker
```

## Required Environment Variables

Copy `java-backend/.env.example` to `java-backend/.env` (gitignored) or set these in PowerShell:

- `INSTANCE_CONNECTION_NAME` — `project-id:region:instance-id`
- `DB_NAME` — `smartlocker`
- `DB_USER` — your Cloud SQL MySQL username
- `DB_PASSWORD` — your Cloud SQL MySQL password
- `CLOUD_SQL_IP_TYPES` — `PUBLIC` (default for local dev), `PRIVATE`, or `PSC`
- `APP_JWT_SECRET` — random secret >= 32 characters
- `APP_CORS_ORIGINS` — `http://localhost:3000,http://localhost:5173`
- `APP_SEED_ENABLED` — keep `false` so existing records are never touched

### Google Cloud IAM / ADC Authentication (Required by Cloud SQL Java Connector)

Either:
- **Option 1 (Recommended):** Run `gcloud auth application-default login` once on your Windows machine.
- **Option 2:** Set OS environment variable `GOOGLE_APPLICATION_CREDENTIALS` pointing to a service account JSON key with the **Cloud SQL Client** (`roles/cloudsql.client`) role.

> `GOOGLE_APPLICATION_CREDENTIALS` must be set as an OS environment variable (not only inside `java-backend/.env`).

## Safe Schema Import (Only If Tables Do Not Yet Exist)

Use **`java-backend/cloud_sql_schema_safe.sql`** — it is strictly DDL-only (`CREATE DATABASE IF NOT EXISTS`, `CREATE TABLE IF NOT EXISTS`) with no `DROP`, `DELETE`, `INSERT`, or `UPDATE` statements for all 6 tables:

1. `app_users`
2. `lockers`
3. `locker_rentals`
4. `payments`
5. `maintenance_records`
6. `notifications`

Hibernate is locked to `spring.jpa.hibernate.ddl-auto=none` and automatic seeding is disabled (`app.seed.enabled=false`).

## Run Locally on Windows (PowerShell)

```powershell
cd java-backend
# If `mvn` is not on your PATH, add Apache Maven (or IntelliJ's bundled Maven) to PATH first.
mvn spring-boot:run
```

## Health & Verification Endpoints

- `GET http://localhost:8080/api/health` — API service health
- `GET http://localhost:8080/api/health/db` — Cloud SQL `SELECT 1`, all 6 required tables, and row counts

## REST API Endpoints

### Public & Authentication
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check |
| `GET` | `/api/health/db` | Google Cloud SQL connection + 6-table check |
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
