import os

def create_doc_html(filename="Bahria_University_SEL311_Project_Proposal.doc"):
    html_content = """<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset="utf-8">
<title>Bahria University - SEL-311 Project Proposal</title>
<!--[if gte mso 9]>
<xml>
<w:WordDocument>
<w:View>Print</w:View>
<w:Zoom>100</w:Zoom>
<w:DoNotOptimizeForBrowser/>
</w:WordDocument>
</xml>
<![endif]-->
<style>
@page {
    size: A4;
    margin: 20mm 15mm 20mm 15mm;
    mso-page-orientation: portrait;
}
body {
    font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.4;
    color: #1e293b;
}
h1 {
    font-size: 14pt;
    color: #0369a1;
    border-bottom: 2px solid #0284c7;
    padding-bottom: 4px;
    margin-top: 18pt;
    margin-bottom: 8pt;
    page-break-after: avoid;
}
h2 {
    font-size: 12pt;
    color: #0284c7;
    margin-top: 12pt;
    margin-bottom: 4pt;
    page-break-after: avoid;
}
.header-box {
    text-align: center;
    margin-bottom: 12pt;
}
.header-univ {
    font-size: 16pt;
    font-weight: bold;
    color: #0f172a;
    margin: 0;
}
.header-dept {
    font-size: 12pt;
    color: #334155;
    margin: 2pt 0;
}
.header-course {
    font-size: 11pt;
    font-weight: bold;
    color: #0284c7;
    margin: 2pt 0;
}
.header-title {
    font-size: 14pt;
    font-weight: bold;
    color: #0369a1;
    margin: 6pt 0;
    text-transform: uppercase;
    letter-spacing: 1px;
}
table {
    width: 100%;
    border-collapse: collapse;
    margin: 8pt 0;
    font-size: 10pt;
}
th {
    background-color: #0284c7;
    color: #ffffff;
    font-weight: bold;
    padding: 6pt 8pt;
    border: 1px solid #0369a1;
    text-align: center;
}
td {
    padding: 5pt 8pt;
    border: 1px solid #cbd5e1;
    vertical-align: top;
}
tr:nth-child(even) td {
    background-color: #f8fafc;
}
.meta-table td {
    background-color: #f8fafc;
    border: 1px solid #cbd5e1;
    padding: 6pt 10pt;
}
.banner {
    background-color: #eff6ff;
    border-left: 4px solid #0284c7;
    border-radius: 4px;
    padding: 8pt 12pt;
    margin: 10pt 0;
}
.banner-title {
    font-size: 12pt;
    font-weight: bold;
    color: #0369a1;
}
.banner-sub {
    font-size: 10pt;
    color: #475569;
    font-style: italic;
    margin-top: 2pt;
}
ul {
    margin: 4pt 0 8pt 18pt;
    padding: 0;
}
li {
    margin-bottom: 4pt;
}
b {
    color: #0f172a;
}
.code-inline {
    font-family: Consolas, monospace;
    background-color: #f1f5f9;
    padding: 1pt 3pt;
    border-radius: 3px;
    font-size: 9.5pt;
    color: #0f172a;
}
</style>
</head>
<body>

<div class="header-box">
    <div class="header-univ">BAHRIA UNIVERSITY, ISLAMABAD</div>
    <div class="header-dept">Department of Software Engineering</div>
    <div class="header-course">Software Construction Lab (SEL-311) — Fall 2026</div>
    <div class="header-title">Project Proposal</div>
</div>

<table class="meta-table">
    <tr>
        <td style="width: 50%;"><b>Teacher:</b> Engr. Saad Mazhar Khan</td>
        <td style="width: 50%;"><b>Date of Submission:</b> 18-November-2026</td>
    </tr>
    <tr>
        <td><b>Student 1:</b> Amir Ali (01-131232-011)</td>
        <td><b>Student 2:</b> Usman Tariq (01-131232-071)</td>
    </tr>
</table>

<table>
    <thead>
        <tr>
            <th style="width: 10%;">Task No.</th>
            <th style="width: 44%;">Task Wise Criteria Description</th>
            <th style="width: 11%;">Assigned</th>
            <th style="width: 11%;">Obtained</th>
            <th style="width: 14%;">Doc Marks (5)</th>
            <th style="width: 10%;">Total (20)</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td style="text-align: center; font-weight: bold;">Task 1</td>
            <td>Clarity of Real-World Problem, Target Users & Objectives</td>
            <td style="text-align: center;">3</td>
            <td></td>
            <td rowspan="5" style="text-align: center; vertical-align: middle; font-weight: bold; background-color: #ffffff;">5 Marks<br><br><span style="font-size: 8.5pt; font-weight: normal; color: #64748b;">(Formatting & Professional Presentation)</span></td>
            <td></td>
        </tr>
        <tr>
            <td style="text-align: center; font-weight: bold;">Task 2</td>
            <td>Tech Stack Appropriateness, 3-Tier Architecture & DB Design</td>
            <td style="text-align: center;">3</td>
            <td></td>
            <td></td>
        </tr>
        <tr>
            <td style="text-align: center; font-weight: bold;">Task 3</td>
            <td>Feasibility, Scope & Timely Completion within Due Date</td>
            <td style="text-align: center;">3</td>
            <td></td>
            <td></td>
        </tr>
        <tr>
            <td style="text-align: center; font-weight: bold;">Task 4</td>
            <td>Quality, Originality, Complex Rules & Dynamic Behaviour</td>
            <td style="text-align: center;">3</td>
            <td></td>
            <td></td>
        </tr>
        <tr>
            <td style="text-align: center; font-weight: bold;">Task 5</td>
            <td>OOP Design (Inheritance/Polymorphism), Testing & Git Plan</td>
            <td style="text-align: center;">3</td>
            <td></td>
            <td></td>
        </tr>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
            <td style="text-align: center;">TOTAL</td>
            <td>Consolidated Project Proposal Evaluation</td>
            <td style="text-align: center;">15</td>
            <td></td>
            <td style="text-align: center;">5</td>
            <td style="text-align: center;">/ 20</td>
        </tr>
    </tbody>
</table>

<table style="margin-top: 4pt;">
    <tr>
        <td style="width: 70%; height: 50pt;"><b>Instructor Comments:</b><br><br></td>
        <td style="width: 30%; height: 50pt;"><b>Instructor Signature:</b><br><br></td>
    </tr>
</table>

<div class="banner">
    <div class="banner-title">PROJECT TITLE: LuxeStay — Smart Multi-Tenant Hospitality & Dynamic Room Allocation Platform</div>
    <div class="banner-sub">A Next-Generation Cloud Solution for Real-Time Inventory, Dynamic Tariffing, Multi-Role Operations & Operational Auditing</div>
</div>

<h1>Task 1: Real-World Problem Statement, Target Users & Objectives (Criteria 1)</h1>

<h2>1.1 The Real-World Problem</h2>
<p>Modern independent and boutique hotels suffer from operational friction caused by manual or basic spreadsheet systems: (1) <b>Double-Booking Collisions:</b> Under concurrent visitor traffic, rooms are frequently overbooked due to lack of atomic date-range checks. (2) <b>Static Pricing:</b> Inflexible room tariffs that fail to capture peak weekend demand surges or reward extended stays. (3) <b>Fragmented Staff Operations:</b> Front-desk receptionists lack direct digital channels to notify managers about room-swap requests or urgent maintenance. (4) <b>Opaque Expense Audits:</b> Lack of automated date-filtered operational expense reporting against revenue.</p>

<h2>1.2 Target Users & 4-Tier Role Architecture</h2>
<ul>
    <li><b>Super Administrator:</b> Platform governance, reviewing hotel registration requests, validating legal compliance, and overseeing global platform security.</li>
    <li><b>Hotel Property Manager:</b> Hotel floor and room capacity configuration, staff onboarding and approval, real-time revenue analytics, and automated date-range expense auditing with PDF export.</li>
    <li><b>Front-Desk Receptionist:</b> Daily front-desk operations, visual room floor status monitoring, guest check-in/out workflows, and bi-directional staff messaging.</li>
    <li><b>Guest / Customer:</b> Browsing verified hotels, real-time availability checks, secure booking reservations with interval validations, and in-room dining orders.</li>
</ul>

<h2>1.3 Core Project Objectives</h2>
<ul>
    <li><b>End-to-End Reliability:</b> Build a responsive web application ensuring mathematical impossibility of double-booked rooms through atomic database transactions.</li>
    <li><b>Extensible Object-Oriented Architecture:</b> Implement inheritance, polymorphism, and encapsulation for dynamic room tariff calculations.</li>
    <li><b>Responsive UI/UX:</b> Deliver clean navigation and interfaces optimized for mobile, tablet, and desktop screens.</li>
    <li><b>Rigorous Version Control:</b> Maintain transparent Git history with feature branches, peer pull-request reviews, and weekly progress logs.</li>
</ul>

<h1>Task 2: Technology Stack, 3-Tier Architecture & Database Design (Criteria 2)</h1>

<h2>2.1 Technology Stack Justification</h2>
<ul>
    <li><b>Frontend Framework (Next.js 16 & React 19):</b> Delivers high-performance Server-Side Rendering (SSR) and reactive client-side navigation.</li>
    <li><b>Design System (Tailwind CSS):</b> Modern, utility-first styling ensuring lightweight, responsive layouts across devices.</li>
    <li><b>Programming Language (TypeScript):</b> Strict compile-time type safety, interface definitions, and object-oriented contracts.</li>
    <li><b>Backend Layer (Next.js Route Handlers & Server Actions):</b> Decoupled RESTful endpoints separating controllers from business logic.</li>
    <li><b>Database & ORM (PostgreSQL & Prisma ORM):</b> Relational data integrity, ACID compliance, migrations, and type-safe data access.</li>
    <li><b>Security & Authentication (Bcrypt.js & JWT):</b> Salted password hashing (12 rounds) and stateless tokens stored in HTTP-only cookies.</li>
</ul>

<h2>2.2 Relational Database Model (14 Interrelated Tables — Exceeds 4-Table Minimum)</h2>
<p>The system is backed by a fully normalized schema with 14 tables: (1) <span class="code-inline">users</span> (credentials, roles, verification flags), (2) <span class="code-inline">hotels</span> (property profiles, social links, dining/spa flags), (3) <span class="code-inline">hotel_registrations</span> (approval requests), (4) <span class="code-inline">room_types</span> (category definitions & base prices), (5) <span class="code-inline">rooms</span> (physical room units, floor numbers, status), (6) <span class="code-inline">guests</span> (preferences, stay histories), (7) <span class="code-inline">bookings</span> (reservation dates, calculated totals, payment status), (8) <span class="code-inline">payments</span> (audit records), (9) <span class="code-inline">housekeeping</span> (cleaning tasks, maintenance notes), (10) <span class="code-inline">food_items</span> (hotel menus), (11) <span class="code-inline">food_orders</span> (in-room dining service orders), (12) <span class="code-inline">expenses</span> (operational expenditures across categories), (13) <span class="code-inline">feedbacks</span> (verified guest ratings & reviews), and (14) <span class="code-inline">staff_messages</span> (internal front-desk to manager communication).</p>

<h1>Task 3: Feasibility & Timely Completion within Due Date (Criteria 3)</h1>

<h2>3.1 Feasibility Assessment</h2>
<p>The proposed system is technically, operationally, and resource-wise feasible. The technology stack is open-source, modern, and actively supported without licensing costs. Both group members possess hands-on development experience in TypeScript, React, and PostgreSQL.</p>

<h2>3.2 Timely Delivery Commitment (Completion within Leftover 3–4 Weeks)</h2>
<p>With approximately 3 to 4 weeks remaining before the final semester evaluation, the scope has been strategically planned to guarantee 100% completion within the instructor's due date:</p>
<ul>
    <li><b>Solid Working Base:</b> The core database models, authentication, and layout structures are already operational, eliminating setup risk.</li>
    <li><b>Targeted Scope Execution:</b> Remaining time is dedicated to finalizing dynamic pricing class hierarchies, executing the 15 required test cases, logging bug investigations, and compiling formal software engineering specifications (SRS, SDS, Figma prototypes).</li>
    <li><b>Strict Deadline Guarantee:</b> The team guarantees complete delivery of all required software and documentation components strictly on or before the due date.</li>
</ul>

<h1>Task 4: Quality, Originality, Complex Business Rules & Dynamic Behaviour (Criteria 4)</h1>

<h2>4.1 Complex Business Rules (Why this is NOT a plain CRUD system)</h2>
<ul>
    <li><b>Mathematical Date-Interval Collision Checking:</b> Room availability queries enforce strict interval logic: <span class="code-inline">(ExistingCheckIn &lt; RequestedCheckOut) AND (ExistingCheckOut &gt; RequestedCheckIn)</span> inside database transactions to eliminate double-booking.</li>
    <li><b>Structural Floor & Capacity Limits:</b> Managers cannot allocate rooms that exceed the registered building's physical floor levels or predefined maximum room limits.</li>
    <li><b>Staff Onboarding Security & Real-Time Validation:</b> Manager staff addition checks email syntax regex, validates uniqueness on blur, auto-provisions accounts, and dispatches automated welcome emails.</li>
    <li><b>Audited Operational Financial Math:</b> Aggregates operational expenses against room revenue across arbitrary date intervals and compiles audit-ready PDF reports.</li>
</ul>

<h2>4.2 Real-Time and Dynamic Behaviour</h2>
<ul>
    <li><b>Live Room Inventory Grid:</b> Availability dynamically shifts as bookings are placed, checked-in, or marked for housekeeping.</li>
    <li><b>Bi-Directional Front-Desk Staff Messaging:</b> Real-time issue reporting with priority flags (maintenance, urgent, handover) and manager reply threads.</li>
    <li><b>Interactive Floor Visualizer:</b> Dynamic color-coded visual cards representing live room occupancy states.</li>
</ul>

<h1>Task 5: Software Construction, OOP Design, Testing & Git Plan (Criteria 5)</h1>

<h2>5.1 Object-Oriented Software Construction Principles</h2>
<ul>
    <li><b>Encapsulation:</b> Database operations and data manipulations are isolated behind dedicated service classes (BookingService, PaymentService, StaffMessageService).</li>
    <li><b>Collections & Iteration:</b> Extensive use of typed arrays, maps, and sets with iterators to process date ranges, calculate day-of-week tariffs, and aggregate expense sums.</li>
    <li><b>Inheritance & Polymorphism:</b> Dynamic room pricing is modeled via an abstract base class <span class="code-inline">BasePricingStrategy</span> with method <span class="code-inline">calculateTariff()</span>, specialized by concrete subclasses: StandardPricingStrategy, WeekendSurgePricingStrategy (15% weekend surge), and ExtendedStayDiscountStrategy (10% rebate for stays &gt; 7 nights). The booking engine invokes these polymorphically through the parent type.</li>
    <li><b>Error Handling:</b> Robust try/catch blocks with structured HTTP status codes (400, 401, 403, 404, 500). Input errors display inline alerts without crashing.</li>
</ul>

<h2>5.2 Testing & Quality Assurance Plan (CLO 1)</h2>
<ul>
    <li><b>15 Formal Test Cases:</b> Covering boundary and negative scenarios (e.g., checkout before check-in, duplicate email signup, unauthorized admin access, room capacity violations).</li>
    <li><b>5 Real Bug Logs:</b> Documenting faults, root causes, debugging tools used, and the commit hashes that resolved them.</li>
</ul>

<h2>5.3 Git & Version Control Management</h2>
<ul>
    <li><b>Repository Cleanliness:</b> Dedicated repository with proper .gitignore and descriptive commit messages (no generic 'fix' or 'update' messages).</li>
    <li><b>Commit Frequency:</b> Minimum 15 commits per member across 5+ different days; feature branches merged strictly via peer-reviewed Pull Requests.</li>
    <li><b>Progress Tracking:</b> Weekly progress tracked in PROGRESS_LOG.md and final release marked with tag v1.0.</li>
</ul>

<h2>5.4 Division of Work Between Group Members</h2>
<table>
    <thead>
        <tr>
            <th style="width: 25%;">Member Name</th>
            <th style="width: 75%;">Core Responsibilities & Module Ownership</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td style="font-weight: bold;">Amir Ali<br><span style="font-weight: normal; font-size: 9pt; color: #64748b;">(01-131232-011)</span></td>
            <td>
                • Backend REST API route handlers & Server Actions<br>
                • PostgreSQL schema design, Prisma ORM migrations & transactions<br>
                • JWT authentication, password hashing, and role-based middleware<br>
                • OOP Pricing Strategy class hierarchy (Inheritance & Polymorphism)<br>
                • Financial expense calculation algorithms & PDF export engine
            </td>
        </tr>
        <tr>
            <td style="font-weight: bold;">Usman Tariq<br><span style="font-weight: normal; font-size: 9pt; color: #64748b;">(01-131232-071)</span></td>
            <td>
                • Responsive front-end layouts & UI design system (Tailwind CSS)<br>
                • Multi-step hotel onboarding wizard & client form validation<br>
                • Receptionist front-desk console & interactive floor occupancy visualizer<br>
                • Bi-directional internal staff messaging user interface<br>
                • Test cases matrix formulation, bug logging & Figma design prototypes
            </td>
        </tr>
    </tbody>
</table>

</body>
</html>
"""
    with open(filename, 'w', encoding='utf-8') as f:
        f.write(html_content)
    print(f"✅ Word-compatible .doc file successfully generated at: {filename}")

if __name__ == '__main__':
    create_doc_html()
