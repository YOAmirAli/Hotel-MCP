# LuxeStay – Smart Multi-Hotel Booking & Front-Desk Platform

LuxeStay is a full-stack web application for searching, booking and paying for hotel rooms across many hotels, and for running each hotel's daily operations: front desk, rooms, dining, expenses and staff messages. It was built for the SEL-311 Software Construction CEP (Fall 2026) at Bahria University, Islamabad.

**Problem it solves:** small hotels still take reservations by phone, WhatsApp and spreadsheets. That leads to double bookings, prices typed by hand, slow check-in and unpaid reservations that block rooms. LuxeStay enforces the booking rules on the server inside a database transaction, and it automates reminders, no-shows and check-outs.

## Roles

| Role | What they can do |
|------|------------------|
| Guest | Sign up (e-mail OTP), search rooms, book and pay, cancel with a refund rule, order dining, leave a review |
| Receptionist | Live room status grid, walk-in bookings, check-in and check-out, messages to the manager |
| Hotel Manager | Rooms and room types, 2D building view, approve receptionists and discounts, expenses and PDF reports |
| Admin | Approve hotel registrations, manage users, platform statistics, featured hotels |

## Technology

- **Next.js 16** (App Router) + **React 19** + **TypeScript**, with **Tailwind CSS** for styling
- **PostgreSQL** + **Prisma ORM** (15 related tables, see `prisma/schema.prisma`)
- **JWT** in an HTTP-only cookie, **bcrypt** password hashing, role-based route guard in `proxy.ts`
- **Stripe** (test mode) for payments, **Nodemailer** (SMTP) for e-mail, **Twilio** for WhatsApp
- A built-in scheduler (`instrumentation.ts`) plus `/api/cron/automations` for the time-based jobs

## How to run

Requirements: Node.js 20+ and PostgreSQL 14+.

```bash
git clone https://github.com/YOAmirAli/Hotel-MCP.git
cd Hotel-MCP
npm install
```

Create a `.env` file in the project root (it is ignored by Git, so never commit it):

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/luxestay"
JWT_SECRET="a-long-random-string"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Payments (Stripe test mode)
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# E-mail (optional – messages are logged to the console when missing)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER="you@example.com"
SMTP_PASS="app-password"
SMTP_FROM="LuxeStay <you@example.com>"

# WhatsApp (optional)
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_WHATSAPP_NUMBER=""

# Automations
CRON_SECRET="another-random-string"
AUTOMATION_TIMEZONE="Asia/Karachi"

# Used only by scripts/setup-admin.js to create the admin account
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="choose-a-strong-password"
```

## Database setup

```bash
npx prisma migrate dev     # creates the tables from prisma/schema.prisma
npx prisma db seed         # loads demo hotels, rooms and users
npm run dev                # http://localhost:3000
```

Use `npm run db:studio` to browse the data in Prisma Studio.

## Documentation

All Assignment 3 documents are in [`docs/assignment-3/`](docs/assignment-3/):

- `LuxeStay_Assignment3.pdf` – the complete submission (proposal, SRS, SDS, prototype, Git plan)
- `SRS.pdf`, `SDS.pdf` and `Low_Fidelity_Prototype.pdf` – the same parts as separate files

Weekly progress is recorded in [`PROGRESS_LOG.md`](PROGRESS_LOG.md).

## Screenshots

Screenshots of the running website will be added to `docs/screenshots/` for Assignment 4. Until then, see the wireframes in `docs/assignment-3/Low_Fidelity_Prototype.pdf`.

## Group members

| Name | Enrollment |
|------|------------|
| Amir Ali | 01-131232-011 |
| Usman Tariq | 01-131232-071 |
| Hussain Ahmad | 01-131232-030 |

Instructor: Engineer Saad Mazhar Khan

GOOD LUCK ._.
