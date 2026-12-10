import os
import sys
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_footer(num_pages)
            super().showPage()
        super().save()

    def draw_footer(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 9)
        self.setFillColor(colors.HexColor("#64748B"))
        # Header rule
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(40, A4[1] - 30, A4[0] - 40, A4[1] - 30)
        self.drawString(40, A4[1] - 25, "Bahria University, Islamabad — Dept of Software Engineering | Software Construction (SEL-311)")

        # Footer rule
        self.line(40, 40, A4[0] - 40, 40)
        self.drawString(40, 28, "Project Proposal: LuxeStay — Smart Multi-Tenant Hospitality Platform")
        page_text = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(A4[0] - 40, 28, page_text)
        self.restoreState()

def build_pdf(filename="Bahria_University_SEL311_Project_Proposal.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=45,
        bottomMargin=50
    )

    styles = getSampleStyleSheet()

    # Custom typography styles
    univ_header = ParagraphStyle(
        'UnivHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=19,
        alignment=1, # Center
        textColor=colors.HexColor("#0F172A")
    )

    univ_sub = ParagraphStyle(
        'UnivSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        alignment=1,
        textColor=colors.HexColor("#334155")
    )

    doc_title = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        alignment=1,
        textColor=colors.HexColor("#0369A1"),
        spaceAfter=10
    )

    h1 = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )

    h2 = ParagraphStyle(
        'SectionH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#0284C7"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
        spaceAfter=6
    )

    bullet = ParagraphStyle(
        'BulletText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#1E293B"),
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=4
    )

    table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#1E293B")
    )

    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor("#0F172A")
    )

    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.white,
        alignment=1
    )

    code_style = ParagraphStyle(
        'CodeStyle',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#0F172A"),
        backColor=colors.HexColor("#F1F5F9"),
        borderPadding=6,
        spaceBefore=4,
        spaceAfter=6
    )

    story = []

    # Header Box matching university template
    story.append(Paragraph("BAHRIA UNIVERSITY, ISLAMABAD", univ_header))
    story.append(Paragraph("Department of Software Engineering", univ_sub))
    story.append(Paragraph("Software Construction Lab (SEL-311) — Fall 2026", univ_sub))
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#0284C7"), spaceAfter=8))
    story.append(Paragraph("LAB GROUP PROJECT PROPOSAL", doc_title))

    # Meta Table: Instructor, Students, Date
    meta_data = [
        [
            Paragraph("<b>Teacher:</b> Engr. Saad Mazhar Khan", table_cell),
            Paragraph("<b>Date of Submission:</b> 18-November-2026", table_cell)
        ],
        [
            Paragraph("<b>Student 1:</b> Amir Ali (01-131232-011)", table_cell),
            Paragraph("<b>Student 2:</b> Usman Tariq (01-131232-071)", table_cell)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[255, 260])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 8))

    # Evaluation Rubric Table matching template image
    eval_data = [
        [
            Paragraph("Task No.", table_header),
            Paragraph("Evaluation Criteria Description", table_header),
            Paragraph("Task Marks", table_header),
            Paragraph("Obtained", table_header),
            Paragraph("Doc Marks (5)", table_header),
            Paragraph("Total (20)", table_header),
        ],
        [
            Paragraph("Task 1", table_cell_bold),
            Paragraph("Clarity of Real-World Problem, Target Users & Objectives", table_cell),
            Paragraph("3", table_cell),
            Paragraph("", table_cell),
            Paragraph("5 Marks", table_cell_bold),
            Paragraph("", table_cell),
        ],
        [
            Paragraph("Task 2", table_cell_bold),
            Paragraph("Appropriateness of Tech Stack, 3-Tier Architecture & DB Design", table_cell),
            Paragraph("3", table_cell),
            Paragraph("", table_cell),
            Paragraph("(Formatting &", table_cell),
            Paragraph("", table_cell),
        ],
        [
            Paragraph("Task 3", table_cell_bold),
            Paragraph("Feasibility, Scope & Timely Completion within Due Date", table_cell),
            Paragraph("3", table_cell),
            Paragraph("", table_cell),
            Paragraph("Report Structure)", table_cell),
            Paragraph("", table_cell),
        ],
        [
            Paragraph("Task 4", table_cell_bold),
            Paragraph("Quality, Originality, Complex Rules & Dynamic Behaviour", table_cell),
            Paragraph("3", table_cell),
            Paragraph("", table_cell),
            Paragraph("", table_cell),
            Paragraph("", table_cell),
        ],
        [
            Paragraph("Task 5", table_cell_bold),
            Paragraph("OOP Design (Inheritance/Polymorphism), Testing & Git Plan", table_cell),
            Paragraph("3", table_cell),
            Paragraph("", table_cell),
            Paragraph("", table_cell),
            Paragraph("", table_cell),
        ],
        [
            Paragraph("TOTAL", table_cell_bold),
            Paragraph("Consolidated Project Proposal Evaluation", table_cell_bold),
            Paragraph("15", table_cell_bold),
            Paragraph("", table_cell_bold),
            Paragraph("5", table_cell_bold),
            Paragraph("/ 20", table_cell_bold),
        ],
    ]
    eval_table = Table(eval_data, colWidths=[45, 235, 55, 55, 65, 60])
    eval_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0284C7")),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#0369A1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor("#F1F5F9")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(eval_table)
    story.append(Spacer(1, 6))

    comments_data = [
        [
            Paragraph("<b>Instructor Comments:</b><br/><br/>", table_cell),
            Paragraph("<b>Instructor Signature:</b><br/><br/>", table_cell)
        ]
    ]
    comments_table = Table(comments_data, colWidths=[360, 155])
    comments_table.setStyle(TableStyle([
        ('BOX', (0,0), (-1,-1), 0.75, colors.HexColor("#CBD5E1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(comments_table)
    story.append(Spacer(1, 8))

    # Project Title Banner
    title_box_data = [[
        Paragraph("<b>PROJECT TITLE:</b> <font color='#0284C7'><b>LuxeStay: Smart Multi-Tenant Hospitality & Dynamic Room Allocation Platform</b></font><br/>"
                  "<i>A Next-Generation Cloud Solution for Real-Time Inventory, Dynamic Tariffing & Multi-Role Operations</i>", body)
    ]]
    title_box = Table(title_box_data, colWidths=[515])
    title_box.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#BFDBFE")),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(title_box)
    story.append(Spacer(1, 10))

    # TASK 1
    story.append(Paragraph("Task 1: Real-World Problem Statement, Target Users & Objectives (Criteria 1)", h1))
    story.append(Paragraph("<b>1.1 Problem Statement:</b> Modern independent and boutique hotels face operational friction due to disconnected legacy software. Major issues include: (1) <i>Double-Booking Collisions:</i> Without atomic date-interval verification, rooms are overbooked under simultaneous visitor traffic. (2) <i>Static Pricing:</i> Inflexible tariffs that fail to capture weekend surges or reward extended stays. (3) <i>Operational Silos:</i> Front-desk receptionists lack direct digital channels to communicate urgent maintenance or room-swap queries to hotel managers. (4) <i>Opaque Expense Audits:</i> Lack of automated date-filtered operational expense reporting against revenue.", body))
    
    story.append(Paragraph("<b>1.2 Target Users & 4-Tier Role Architecture:</b>", h2))
    story.append(Paragraph("• <b>Super Administrator:</b> Audits property registration applications, enforces quality compliance, approves/rejects new hotels, and oversees global platform security.", bullet))
    story.append(Paragraph("• <b>Hotel Property Manager:</b> Configures floor layouts, room types, and capacity limits; recruits and approves receptionists; monitors live booking velocity; tracks dining orders; and generates date-filtered expense audit reports with PDF export.", bullet))
    story.append(Paragraph("• <b>Front-Desk Receptionist:</b> Conducts daily check-in/out workflows, tracks live room occupancy on visual floor maps, inspects guest folios, and exchanges internal messages with the manager.", bullet))
    story.append(Paragraph("• <b>Guest / Customer:</b> Searches verified properties, views amenities and floor levels, checks real-time availability, makes verified reservations, and orders in-room dining.", bullet))

    story.append(Paragraph("<b>1.3 Core Project Objectives:</b>", h2))
    story.append(Paragraph("• Develop a robust, responsive web application delivering seamless usability across mobile and desktop devices.", bullet))
    story.append(Paragraph("• Implement atomic concurrency control ensuring mathematical impossibility of double-booked rooms.", bullet))
    story.append(Paragraph("• Build an extensible Object-Oriented design utilizing inheritance and polymorphism for room tariff calculations.", bullet))
    story.append(Paragraph("• Maintain a strict Git version control workflow with peer-reviewed Pull Requests and weekly progress records.", bullet))

    # TASK 2
    story.append(Spacer(1, 6))
    story.append(Paragraph("Task 2: Technology Stack, 3-Tier Architecture & Database Design (Criteria 2)", h1))
    story.append(Paragraph("<b>2.1 Technology Stack Justification:</b>", h2))
    story.append(Paragraph("• <b>Frontend:</b> <b>Next.js 16 (App Router) & React 19</b> — Delivers high-performance Server-Side Rendering (SSR) and reactive client-side interactivity.", bullet))
    story.append(Paragraph("• <b>Styling:</b> <b>Tailwind CSS</b> — Utility-first design system guaranteeing mobile responsiveness and clean aesthetics.", bullet))
    story.append(Paragraph("• <b>Language:</b> <b>TypeScript</b> — Enforces strict compile-time type safety, interface contracts, and OOP encapsulation.", bullet))
    story.append(Paragraph("• <b>Backend & API:</b> <b>Next.js Route Handlers & Server Actions</b> — Structured RESTful endpoints implementing controller-service decoupling.", bullet))
    story.append(Paragraph("• <b>Database & ORM:</b> <b>PostgreSQL with Prisma ORM</b> — Provides relational data integrity, ACID compliance, and type-safe queries.", bullet))
    story.append(Paragraph("• <b>Security:</b> <b>Bcrypt.js & Jose (JWT)</b> — Secure password hashing (12 salt rounds), HTTP-only cookies, and RBAC authorization middleware.", bullet))

    story.append(Paragraph("<b>2.2 Relational Database Model (14 Interrelated Tables — Exceeds the 4-Table Minimum):</b>", h2))
    story.append(Paragraph("The system is backed by a fully normalized schema with 14 tables: (1) <code>users</code> (credentials, roles, verification flags), (2) <code>hotels</code> (property profiles, social links, dining/spa flags), (3) <code>hotel_registrations</code> (approval requests), (4) <code>room_types</code> (category definitions & base prices), (5) <code>rooms</code> (physical room units, floor numbers, status), (6) <code>guests</code> (preferences, stay histories), (7) <code>bookings</code> (reservation dates, calculated totals, payment status), (8) <code>payments</code> (audit records), (9) <code>housekeeping</code> (cleaning tasks, maintenance notes), (10) <code>food_items</code> (hotel menus), (11) <code>food_orders</code> (in-room dining service orders), (12) <code>expenses</code> (operational expenditures across categories), (13) <code>feedbacks</code> (verified guest ratings & reviews), and (14) <code>staff_messages</code> (internal front-desk to manager communication).", body))

    # TASK 3
    story.append(Spacer(1, 6))
    story.append(Paragraph("Task 3: Feasibility & Timely Completion within Due Date (Criteria 3)", h1))
    story.append(Paragraph("<b>3.1 Feasibility Assessment:</b> The proposed system is technically, operationally, and resource-wise feasible. The development stack is fully open-source with zero external licensing fees. Both team members possess active working experience in TypeScript, React, and relational database systems, allowing efficient parallel development.", body))
    story.append(Paragraph("<b>3.2 Timely Delivery Commitment (Completion within Leftover 3–4 Weeks):</b>", h2))
    story.append(Paragraph("With approximately 3 to 4 weeks remaining before the final semester evaluation, the scope has been strategically planned to guarantee 100% completion within the instructor's due date:", body))
    story.append(Paragraph("• <b>Solid Foundation Established:</b> The foundational architecture (database models, authentication, and core UI layout) is already architected and in working order, preventing initial setup delays.", bullet))
    story.append(Paragraph("• <b>Targeted Scope Execution:</b> The remaining development window is directly focused on perfecting the dynamic pricing strategy classes, executing the 15 formal test cases, logging bug investigations, and compiling formal academic specifications (SRS, SDS, and Figma prototypes).", bullet))
    story.append(Paragraph("• <b>Milestone Guarantee:</b> The team commits to completing all functional modules, peer-reviewed Git pull requests, and documentation deliverables strictly within the final submission deadline.", bullet))

    # TASK 4
    story.append(Spacer(1, 6))
    story.append(Paragraph("Task 4: Quality, Originality, Complex Business Rules & Dynamic Behaviour (Criteria 4)", h1))
    story.append(Paragraph("<b>4.1 Complex Business Rules (Why this is NOT a plain CRUD system):</b>", h2))
    story.append(Paragraph("• <b>Mathematical Date-Interval Collision Checking:</b> Room availability queries enforce strict interval logic: <code>(ExistingCheckIn &lt; RequestedCheckOut) AND (ExistingCheckOut &gt; RequestedCheckIn)</code> inside database transactions to eliminate double-booking.", bullet))
    story.append(Paragraph("• <b>Structural Floor & Room Allocation Boundaries:</b> Room creation is constrained by the property's registered floor levels and physical room limits.", bullet))
    story.append(Paragraph("• <b>Staff Onboarding Security & Real-Time Validation:</b> Manager staff addition checks email syntax regex, validates uniqueness on blur, auto-provisions accounts, and dispatches automated welcome emails.", bullet))
    story.append(Paragraph("• <b>Audited Operational Financial Math:</b> Aggregates operational expenses against room revenue across arbitrary date intervals and compiles audit-ready PDF reports.", bullet))

    story.append(Paragraph("<b>4.2 Real-Time and Dynamic Behaviour:</b>", h2))
    story.append(Paragraph("• <b>Live Room Inventory Grid:</b> Availability dynamically shifts as bookings are placed, checked-in, or marked for housekeeping.", bullet))
    story.append(Paragraph("• <b>Bi-Directional Front-Desk Staff Messaging:</b> Real-time issue reporting with priority flags (maintenance, urgent, handover) and manager reply threads.", bullet))
    story.append(Paragraph("• <b>Interactive Floor Visualizer:</b> Dynamic color-coded visual cards representing live room occupancy states.", bullet))

    # TASK 5
    story.append(Spacer(1, 6))
    story.append(Paragraph("Task 5: Software Construction, OOP Design, Testing & Git Plan (Criteria 5)", h1))
    story.append(Paragraph("<b>5.1 Object-Oriented Software Construction Principles:</b>", h2))
    story.append(Paragraph("• <b>Encapsulation:</b> Database operations and data manipulations are isolated behind dedicated service classes (e.g. <code>BookingService</code>, <code>PaymentService</code>, <code>StaffMessageService</code>). Direct external access to raw data structures is prohibited.", bullet))
    story.append(Paragraph("• <b>Collections & Iteration:</b> Extensive use of typed arrays, maps, and sets with iterators to process date ranges, calculate day-of-week tariffs, and aggregate expense sums.", bullet))
    story.append(Paragraph("• <b>Inheritance & Polymorphism:</b> Dynamic room pricing is modeled via an abstract base class <code>BasePricingStrategy</code> with method <code>calculateTariff()</code>, specialized by concrete subclasses: (1) <code>StandardPricingStrategy</code>, (2) <code>WeekendSurgePricingStrategy</code> (15% dynamic surge on weekend nights), and (3) <code>ExtendedStayDiscountStrategy</code> (10% rebate for stays &gt; 7 nights). The booking engine invokes these polymorphically through the parent type.", bullet))
    story.append(Paragraph("• <b>Error Handling:</b> Robust <code>try/catch</code> blocks with structured HTTP status codes (<code>400, 401, 403, 404, 500</code>). Input errors display inline alerts without crashing.", bullet))

    story.append(Paragraph("<b>5.2 Testing, Debugging & Quality Assurance Plan (CLO 1):</b>", h2))
    story.append(Paragraph("• <b>15 Formal Test Cases:</b> Covering boundary and negative scenarios (e.g., checkout before check-in, duplicate email signup, unauthorized admin access, room capacity violations).", bullet))
    story.append(Paragraph("• <b>5 Real Bug Logs:</b> Documenting faults, root causes, debugging tools used, and the commit hashes that resolved them.", bullet))

    story.append(Paragraph("<b>5.3 Git & Version Control Management:</b>", h2))
    story.append(Paragraph("• Dedicated repository with proper <code>.gitignore</code> and descriptive commit messages (no generic 'fix' or 'update' messages).", bullet))
    story.append(Paragraph("• Minimum 15 commits per member across 5+ different days; feature branches merged strictly via peer-reviewed Pull Requests.", bullet))
    story.append(Paragraph("• Weekly progress tracked in <code>PROGRESS_LOG.md</code> and final release marked with tag <code>v1.0</code>.", bullet))

    story.append(Paragraph("<b>5.4 Division of Work Between Group Members:</b>", h2))
    work_data = [
        [
            Paragraph("Member Name", table_header),
            Paragraph("Core Responsibilities & Module Ownership", table_header),
        ],
        [
            Paragraph("<b>Amir Ali</b><br/>(01-131232-011)", table_cell_bold),
            Paragraph("• Backend REST API route handlers & Server Actions<br/>"
                      "• PostgreSQL schema design, Prisma ORM migrations & transactions<br/>"
                      "• JWT authentication, password hashing, and role-based middleware<br/>"
                      "• OOP Pricing Strategy class hierarchy (Inheritance & Polymorphism)<br/>"
                      "• Financial expense calculation algorithms & PDF export engine", table_cell),
        ],
        [
            Paragraph("<b>Usman Tariq</b><br/>(01-131232-071)", table_cell_bold),
            Paragraph("• Responsive front-end layouts & UI design system (Tailwind CSS)<br/>"
                      "• Multi-step hotel onboarding wizard & client form validation<br/>"
                      "• Receptionist front-desk console & interactive floor occupancy visualizer<br/>"
                      "• Bi-directional internal staff messaging user interface<br/>"
                      "• Test cases matrix formulation, bug logging & Figma design prototypes", table_cell),
        ],
    ]
    work_table = Table(work_data, colWidths=[130, 385])
    work_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0284C7")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#0369A1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(work_table)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"✅ PDF successfully generated at: {filename}")

if __name__ == '__main__':
    build_pdf()
