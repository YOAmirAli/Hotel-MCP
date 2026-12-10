# Bahria University, Islamabad
## Department of Software Engineering
### Software Construction Lab (SEL-311) — Fall 2026

**Instructor:** Engr. Saad Mazhar Khan  
**Date of Submission:** 18-November-2026  

---

### Group Members & Enrollment Details
| Student Name | Enrollment ID | Role & Primary Focus |
| :--- | :--- | :--- |
| **Amir Ali** | `01-131232-011` | Backend Architecture, Database Schema, API Services, Pricing Logic & Security |
| **Usman Tariq** | `01-131232-071` | Frontend Interface, Responsive UI/UX, State Management, Validation & Testing |

---

### Proposal Evaluation Matrix (For Instructor Use)
| Task No. | Task Wise Description | Assigned Marks | Obtained Marks | Documentation Marks (5) | Total Marks (20) |
| :---: | :--- | :---: | :---: | :---: | :---: |
| **Task 1** | Clarity of Real-World Problem, Target Users & Objectives | 3 | | *(Document Structure, Formatting & Professional Presentation)* | |
| **Task 2** | Tech Stack Appropriateness, 3-Tier Architecture & Database Design | 3 | | | |
| **Task 3** | Feasibility, Scope & Project Completion within Due Date | 3 | | | |
| **Task 4** | Originality, Complex Business Rules & Dynamic Behaviour | 3 | | | |
| **Task 5** | OOP Design (Polymorphism/Inheritance), Testing, Error Handling & Git Plan | 3 | | | |
| **Total** | | **15** | | **5** | **/ 20** |

**Instructor Comments:**  
________________________________________________________________________________  
**Instructor Signature:** ___________________________  

---

## Project Title
### **LuxeStay: Smart Multi-Tenant Hospitality & Dynamic Room Allocation Platform**
*(A Next-Generation Cloud Solution for Real-Time Hotel Inventory, Dynamic Tariffing, Multi-Role Operations & Operational Auditing)*

---

## Task 1: Real-World Problem Statement, Users & Objectives (Criteria 1)

### 1.1 The Real-World Problem
Modern independent and boutique hotels frequently suffer from disjointed operational tools:
1. **Double-Booking & Inventory Collisions:** Manual or basic spreadsheet booking systems fail to validate date-range overlaps under concurrent user traffic, resulting in overbooked rooms and lost customer trust.
2. **Static & Inflexible Pricing:** Standard hotel sites display static room prices that fail to adapt dynamically to peak weekend demand, long-duration stays, or seasonal spikes.
3. **Fragmented Staff Operations:** Front desk receptionists lack direct, real-time communication channels with property managers to report maintenance issues, room shifts, or guest disputes, resulting in operational bottlenecks.
4. **Opaque Operational Expenses:** Property managers struggle to audit day-to-day operational expenses (utilities, supplies, maintenance, payroll) against reservation revenues across custom date ranges.

### 1.2 Target Users & 4-Tier Role Architecture
The platform enforces strict role-based access control (RBAC) across four user roles:
- **Super Administrator:** Platform overseer who audits hotel property registration applications, reviews regulatory compliance, approves/rejects new hotels, and manages global platform security.
- **Hotel Property Manager:** Oversees hotel setup (floor configuration, room type definitions, room capacity boundaries), invites and approves receptionist staff, tracks real-time guest booking trends, monitors dining orders, and generates custom date-range expense audit reports with PDF export.
- **Front-Desk Receptionist:** Operates daily front-desk workflows including live room occupancy inspection, check-in/check-out status transitions, guest folio tracking, and bidirectional messaging with the hotel manager.
- **Guest / Customer:** Discovers verified hotels, views room photos and amenity amenities, checks dynamic availability in real-time, books accommodations with date-range validations, and orders in-room dining services.

### 1.3 Project Objectives
- Build an end-to-end, production-ready web application with automated database transactions that guarantee zero double-bookings.
- Implement an extensible Object-Oriented design implementing inheritance, polymorphism, and encapsulation for room pricing strategies.
- Deliver a responsive user interface functioning seamlessly on mobile and desktop viewports.
- Maintain a clean Git version control history with feature branching, peer pull-request reviews, and weekly progress logs.

---

## Task 2: Technology Stack, Architecture & Database Design (Criteria 2)

### 2.1 Technology Stack Justification
- **Frontend Framework:** **Next.js 16 (App Router) & React 19** — Chosen for server-side rendering (SSR), high performance, and rapid client-side transitions.
- **Styling & Design System:** **Tailwind CSS** — Delivers a modern, mobile-first, responsive interface without bloated runtime CSS.
- **Programming Language:** **TypeScript** — Enforces compile-time type safety, robust interface definitions, and object-oriented contracts.
- **Backend & API Layer:** **Next.js Server Actions & Route Handlers** — Modular REST endpoints implementing controller-service separation.
- **Database & ORM:** **PostgreSQL with Prisma ORM** — Provides relational integrity, migration history, ACID-compliant transactions, and type-safe queries.
- **Security & Authentication:** **Bcrypt.js & Jose (JWT)** — Secure password hashing (12 salt rounds), stateless JSON Web Tokens in HTTP-only cookies, and role authorization middlewares.
- **Reporting & Notifications:** **@react-pdf / html2canvas & Nodemailer / SMTP** — Generates printable financial PDF reports and automated onboarding welcome emails.

### 2.2 System Architecture (3-Tier Layered Architecture)
The application strictly decouples concerns across three distinct layers:
- **Presentation Layer (View):** Client and Server components built with React and styled with Tailwind CSS, providing clean navigation and mobile-responsive dashboards.
- **Application & Service Layer (Controllers & Services):** Modular API route handlers and service classes (`BookingService`, `PricingEngine`, `NotificationService`) encapsulating all validation and business rules.
- **Data Layer (Model):** PostgreSQL relational database accessed strictly through Prisma ORM type-safe client methods.

### 2.3 Relational Database Model (14 Related Tables)
Exceeding the minimum requirement of 4 tables, our schema features **14 interrelated tables**:
1. `users`: Stores system credentials, roles (`admin`, `hotel_manager`, `receptionist`, `guest`), verification flags, and hotel links.
2. `hotels`: Hotel profile details, location, social links, dining/spa flags, and floor count.
3. `hotel_registrations`: Formal property approval requests submitted to the Super Admin.
4. `room_types`: Category templates (e.g., Deluxe King, Executive Suite) with base pricing and capacity.
5. `rooms`: Physical room inventory with room numbers, floor assignment, and current status (`available`, `occupied`, `maintenance`).
6. `guests`: Extended profile data, stay history, and guest preferences.
7. `bookings`: Reservation records with check-in/out dates, guest associations, status, and calculated totals.
8. `payments`: Payment audit trail linking to bookings.
9. `housekeeping`: Room cleaning assignments, status tracking, and maintenance logs.
10. `food_items`: Menu entries for hotel dining categorized by meal type.
11. `food_orders`: Room service orders with total amounts, status, and delivery instructions.
12. `expenses`: Operational expenses categorized by type (utilities, payroll, supplies) with date filters.
13. `feedbacks`: Guest ratings (1–5 stars) and reviews linked to specific hotel stays.
14. `staff_messages`: Internal messaging logs between front desk receptionists and hotel managers.

---

## Task 3: Feasibility & Timely Completion within Due Date (Criteria 3)

### 3.1 Feasibility Assessment
- **Technical Feasibility:** The selected modern web stack (Next.js, TypeScript, PostgreSQL, Prisma) allows rapid, modular development with zero third-party licensing costs and native cloud compatibility.
- **Operational Feasibility:** The system addresses realistic day-to-day hospitality operations with role-specific dashboards designed for zero learning curve.
- **Resource Feasibility:** Both group members possess active working knowledge of the chosen technologies, enabling efficient division of frontend and backend tasks.

### 3.2 Project Scope & Timely Delivery Commitment
With approximately 3 to 4 weeks remaining in the semester, the team has strategically structured the project scope to guarantee complete, high-quality delivery strictly within the instructor's deadline:
- **Phased Execution:** The core foundational modules (relational database schema, multi-role authentication, and room inventory management) are already scoped and architected.
- **Focused Allocation:** The remaining project timeline is directly allocated toward refining the dynamic pricing algorithms, conducting the 15 required test cases, logging bug investigations, and compiling formal software engineering specifications (SRS, SDS, and UI prototypes).
- **Strict Adherence to Due Date:** The team commits to completing all development, peer reviews, Git tagging (`v1.0`), and documentation well ahead of the final evaluation date.

---

## Task 4: Originality, Complex Business Rules & Dynamic Behaviour (Criteria 4)

### 4.1 Why This Is NOT a "Static Management System"
Unlike simple CRUD applications that merely display database tables, **LuxeStay** enforces stringent business rules and complex algorithms:
1. **Mathematical Date-Interval Collision Detection:**
   Room availability is checked using strict mathematical interval queries:
   $$\text{Existing Check-In} < \text{Requested Check-Out} \quad \text{AND} \quad \text{Existing Check-Out} > \text{Requested Check-In}$$
   Ensuring zero double-bookings even under concurrent user requests.
2. **Floor & Capacity Integrity Constraints:**
   Managers cannot create rooms that exceed the registered building's physical floor levels or predefined maximum room allocations.
3. **Staff Onboarding Security & Real-Time Email Validation:**
   Manager staff addition routes validate email syntax in real-time, verify uniqueness, auto-generate login credentials, and dispatch automated welcome emails with password setup instructions.
4. **Dynamic Operational Expense Auditing:**
   Date-range mathematical aggregations compute total expenditures versus revenue across custom start/end dates and export audit-ready PDF reports.

### 4.2 Dynamic & Real-Time System Behaviour
- **Live Room Availability Grid:** Dynamically updates available inventory when rooms are occupied, cleaned, or placed under maintenance.
- **Two-Way Internal Staff Messaging:** Front desk receptionists can flag issues directly to managers with categorical priority (`maintenance`, `urgent`, `shift_handover`) and receive inline replies.
- **Interactive Floor Status Visualizer:** Interactive color-coded room cards (Green: Available, Red: Occupied, Yellow: Pending/Cleaning) that update upon check-in/out.

---

## Task 5: Software Construction, OOP Design, Testing & Git Plan (Criteria 5)

### 5.1 Object-Oriented Software Construction Principles
The codebase adheres to rigorous object-oriented engineering standards:

#### 1. Encapsulation:
Internal database state and raw queries are hidden behind specialized service classes (e.g., `BookingService`, `PricingEngine`, `StaffMessageService`). Route handlers interact only with public service methods.

#### 2. Collections and Iteration:
Extensive use of TypeScript typed lists, sets, and maps to iterate over date ranges, calculate day-of-week tariffs, filter non-occupied rooms, and aggregate expense sums.

#### 3. Inheritance & Polymorphism (Core Evaluation Item):
To model dynamic hotel tariffs cleanly, an explicit class hierarchy is implemented:
- **Base Abstract Class:**
  ```typescript
  export abstract class BasePricingStrategy {
    abstract calculateTariff(basePrice: number, checkIn: Date, checkOut: Date): number;
  }
  ```
- **Subclass 1 (Standard):** `StandardPricingStrategy` calculates simple linear day-rate pricing.
- **Subclass 2 (Weekend Surge):** `WeekendSurgePricingStrategy` overrides `calculateTariff()` applying a 15% dynamic surge on Friday and Saturday nights.
- **Subclass 3 (Extended Stay Discount):** `ExtendedStayDiscountStrategy` overrides `calculateTariff()` applying a 10% loyalty rebate for stays exceeding 7 consecutive nights.
- **Polymorphic Execution:** The `BookingService` accepts `BasePricingStrategy` as a parameter and executes the calculation without knowing the concrete subclass at runtime.

#### 4. Error Handling:
All asynchronous operations utilize defensive `try/catch` boundaries with structured HTTP status responses (`400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `500 Internal Error`), ensuring the application displays human-readable inline error badges and never crashes.

### 5.2 Testing & Quality Assurance Plan (CLO 1)
- **15 Test Cases Table:** A comprehensive test matrix covering positive, boundary, and negative scenarios (e.g., check-out before check-in, duplicate email registration, capacity violations, unauthorized admin route access, expired OTP verification).
- **5 Bug Log Entries:** Real faults encountered during construction will be documented with root causes, debugging tool used (terminal logs, Chrome DevTools, Prisma Studio), and commit hashes of the fixes.

### 5.3 Git & Version Control Management Plan
- **Dedicated GitHub Repository:** Dedicated project repository initialized before proposal submission with an extensive `README.md` and appropriate `.gitignore` (blocking `node_modules`, `.env`, build artifacts).
- **Commit Cadence:** Both team members will maintain **at least 15 meaningful commits each across 5+ different days**, avoiding batch commits.
- **Descriptive Commit Messages:** Following the imperative standard (e.g., `feat: Add date-overlap check to booking transaction`, `fix: Prevent null pointer in JWT payload`).
- **Feature Branching & Pull Requests:** All major features developed on separate branches (`feat/booking-engine`, `feat/receptionist-portal`) and merged into `main` strictly through peer-reviewed Pull Requests.
- **Living Progress Log (`PROGRESS_LOG.md`):** Maintained weekly inside the repository tracking dates, tasks, encountered issues, and commit links.
- **Final Tag:** Final release version tagged as `v1.0` on GitHub.

### 5.4 Division of Work Between Group Members
| Member | Responsibilities & Ownership |
| :--- | :--- |
| **Amir Ali** (`01-131232-011`) | • Backend REST API endpoints and server actions<br>• PostgreSQL schema, migrations, and Prisma ORM models<br>• JWT Authentication, RBAC middlewares, and Bcrypt security<br>• Dynamic Pricing Strategy class hierarchy (Inheritance/Polymorphism)<br>• Expense tracking algorithms and automated PDF generation |
| **Usman Tariq** (`01-131232-071`) | • Responsive front-end layouts and design system (Tailwind CSS)<br>• Hotel onboarding multi-step wizard and form validations<br>• Receptionist front-desk console & interactive floor visualizer<br>• Internal staff-manager messaging user interface<br>• Test cases formulation, bug tracking logs, and Figma design alignment |

---
**Document Status:** Complete & Ready for Evaluation.
