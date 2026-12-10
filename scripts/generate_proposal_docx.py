import zipfile
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape

def create_docx(filename="Bahria_University_SEL311_Project_Proposal.docx"):
    content_types_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

    rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

    doc_rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

    styles_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
        <w:color w:val="1E293B"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:line="276" w:lineRule="auto" w:after="120"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
</w:styles>"""

    def esc(text):
        return escape(str(text))

    def p(text="", bold=False, italic=False, size=22, color="1E293B", align="left", space_before=0, space_after=120):
        jc = f'<w:jc w:val="{align}"/>' if align != "left" else ""
        sp = f'<w:spacing w:before="{space_before}" w:after="{space_after}"/>'
        b = "<w:b/>" if bold else ""
        i = "<w:i/>" if italic else ""
        sz = f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/>'
        c = f'<w:color w:val="{color}"/>'
        safe_text = esc(text)
        return f"""<w:p>
  <w:pPr>{jc}{sp}</w:pPr>
  <w:r><w:rPr>{b}{i}{sz}{c}</w:rPr><w:t xml:space="preserve">{safe_text}</w:t></w:r>
</w:p>"""

    def heading1(text):
        return p(text, bold=True, size=26, color="0369A1", space_before=240, space_after=100)

    def heading2(text):
        return p(text, bold=True, size=23, color="0284C7", space_before=160, space_after=80)

    def bullet(bold_prefix="", rest=""):
        safe_bold = esc(bold_prefix)
        safe_rest = esc(rest)
        return f"""<w:p>
  <w:pPr><w:ind w:left="360" w:hanging="240"/><w:spacing w:after="80"/></w:pPr>
  <w:r><w:rPr><w:sz w:val="22"/><w:color w:val="0284C7"/></w:rPr><w:t>• </w:t></w:r>
  <w:r><w:rPr><w:b/><w:sz w:val="22"/><w:color w:val="0F172A"/></w:rPr><w:t xml:space="preserve">{safe_bold} </w:t></w:r>
  <w:r><w:rPr><w:sz w:val="22"/><w:color w:val="1E293B"/></w:rPr><w:t xml:space="preserve">{safe_rest}</w:t></w:r>
</w:p>"""

    def table_xml(rows, col_widths, is_header=True):
        res = [
            '<w:tbl>',
            '<w:tblPr>',
            '<w:tblW w:w="5000" w:type="pct"/>',
            '<w:tblBorders>',
            '<w:top w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>',
            '<w:left w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>',
            '<w:bottom w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>',
            '<w:right w:val="single" w:sz="6" w:space="0" w:color="CBD5E1"/>',
            '<w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
            '<w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>',
            '</w:tblBorders>',
            '<w:tblCellMar><w:top w:w="120" w:type="dxa"/><w:left w:w="150" w:type="dxa"/><w:bottom w:w="120" w:type="dxa"/><w:right w:w="150" w:type="dxa"/></w:tblCellMar>',
            '</w:tblPr>',
            '<w:tblGrid>'
        ]
        for w in col_widths:
            res.append(f'<w:gridCol w:w="{w}"/>')
        res.append('</w:tblGrid>')

        for r_idx, row in enumerate(rows):
            res.append('<w:tr>')
            bg = '0284C7' if (r_idx == 0 and is_header) else ('F8FAFC' if r_idx % 2 == 1 else 'FFFFFF')
            for c_idx, cell in enumerate(row):
                w = col_widths[c_idx] if c_idx < len(col_widths) else 1000
                res.append(f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="{bg}"/></w:tcPr>')
                is_hdr = (r_idx == 0 and is_header)
                txt_color = "FFFFFF" if is_hdr else "1E293B"
                bold_val = True if is_hdr else False
                
                # Split cell text by newline if any
                cell_lines = str(cell).split('\n')
                for line in cell_lines:
                    safe_line = esc(line)
                    res.append(f'<w:p><w:pPr><w:spacing w:after="40"/><w:jc w:val="{"center" if is_hdr else "left"}"/></w:pPr><w:r><w:rPr>{"<w:b/>" if bold_val else ""}<w:sz w:val="19"/><w:color w:val="{txt_color}"/></w:rPr><w:t xml:space="preserve">{safe_line}</w:t></w:r></w:p>')
                res.append('</w:tc>')
            res.append('</w:tr>')
        res.append('</w:tbl>')
        return "".join(res)

    body_elements = []

    # Title & University Header
    body_elements.append(p("BAHRIA UNIVERSITY, ISLAMABAD", bold=True, size=32, color="0F172A", align="center", space_after=40))
    body_elements.append(p("Department of Software Engineering", bold=False, size=24, color="334155", align="center", space_after=40))
    body_elements.append(p("Software Construction Lab (SEL-311) — Fall 2026", bold=True, size=22, color="0284C7", align="center", space_after=120))
    body_elements.append(p("PROJECT PROPOSAL", bold=True, size=26, color="0369A1", align="center", space_after=160))

    # Meta Info Table
    meta_rows = [
        ["Teacher: Engr. Saad Mazhar Khan", "Date of Submission: 18-November-2026"],
        ["Student 1: Amir Ali (01-131232-011)", "Student 2: Usman Tariq (01-131232-071)"]
    ]
    body_elements.append(table_xml(meta_rows, [4700, 4700], is_header=False))
    body_elements.append(p("", space_after=120))

    # Rubric Table matching template
    rubric_rows = [
        ["Task No.", "Task Wise Criteria Description", "Assigned", "Obtained", "Doc Marks (5)", "Total (20)"],
        ["Task 1", "Clarity of Real-World Problem, Target Users & Objectives", "3", "", "5 Marks", ""],
        ["Task 2", "Tech Stack Appropriateness, 3-Tier Architecture & DB Design", "3", "", "(Formatting &", ""],
        ["Task 3", "Feasibility, Scope & Timely Completion within Due Date", "3", "", "Document", ""],
        ["Task 4", "Quality, Originality, Complex Rules & Dynamic Behaviour", "3", "", "Presentation)", ""],
        ["Task 5", "OOP Design (Inheritance/Polymorphism), Testing & Git Plan", "3", "", "", ""],
        ["TOTAL", "Consolidated Project Proposal Evaluation", "15", "", "5", "/ 20"]
    ]
    body_elements.append(table_xml(rubric_rows, [1100, 4200, 1000, 1000, 1300, 1000], is_header=True))
    body_elements.append(p("", space_after=80))

    # Instructor Comments Box
    comment_rows = [
        ["Instructor Comments: \n\n", "Instructor Signature: \n\n"]
    ]
    body_elements.append(table_xml(comment_rows, [6800, 2600], is_header=False))
    body_elements.append(p("", space_after=160))

    # Title Banner
    body_elements.append(p("PROJECT TITLE: LuxeStay — Smart Multi-Tenant Hospitality & Dynamic Room Allocation Platform", bold=True, size=24, color="0369A1", space_before=100, space_after=40))
    body_elements.append(p("Subtitle: A Next-Generation Cloud Solution for Real-Time Hotel Inventory, Dynamic Tariffing, Multi-Role Operations & Operational Auditing", italic=True, size=20, color="475569", space_after=160))

    # Task 1
    body_elements.append(heading1("Task 1: Real-World Problem Statement, Target Users & Objectives (Criteria 1)"))
    body_elements.append(heading2("1.1 The Real-World Problem"))
    body_elements.append(p("Modern independent and boutique hotels suffer from operational friction caused by manual or basic spreadsheet systems: (1) Double-Booking Collisions under concurrent traffic due to lack of atomic date-range checks. (2) Static Pricing that fails to adapt to weekend demand surges or incentivize extended stays. (3) Fragmented Staff Communication where receptionists lack real-time digital channels to notify managers about room-swap requests or urgent maintenance. (4) Opaque Expense Audits where operational costs cannot be filtered against booking revenues."))

    body_elements.append(heading2("1.2 Target Users & 4-Tier Role Architecture"))
    body_elements.append(bullet("Super Administrator:", "Platform governance, reviewing hotel registration requests, validating legal compliance, and overseeing system security."))
    body_elements.append(bullet("Hotel Property Manager:", "Hotel floor & room capacity configuration, staff onboarding & approval, real-time revenue analytics, and automated date-range expense auditing with PDF export."))
    body_elements.append(bullet("Front-Desk Receptionist:", "Daily front-desk operations, visual room floor status monitoring, guest check-in/out workflows, and bi-directional staff messaging."))
    body_elements.append(bullet("Guest / Customer:", "Browsing verified hotels, real-time availability checks, secure booking reservations with interval validations, and in-room dining orders."))

    body_elements.append(heading2("1.3 Core Project Objectives"))
    body_elements.append(bullet("End-to-End Reliability:", "Build a responsive web application ensuring mathematical impossibility of double-booked rooms through atomic database transactions."))
    body_elements.append(bullet("Extensible Object-Oriented Architecture:", "Implement inheritance, polymorphism, and encapsulation for dynamic room tariff calculations."))
    body_elements.append(bullet("Responsive UI/UX:", "Deliver clean navigation and interfaces optimized for mobile, tablet, and desktop screens."))
    body_elements.append(bullet("Rigorous Version Control:", "Maintain transparent Git history with feature branches, peer pull-request reviews, and weekly progress logs."))

    # Task 2
    body_elements.append(heading1("Task 2: Technology Stack, 3-Tier Architecture & Database Design (Criteria 2)"))
    body_elements.append(heading2("2.1 Technology Stack Justification"))
    body_elements.append(bullet("Frontend Framework (Next.js 16 & React 19):", "High performance Server-Side Rendering (SSR) and reactive client-side navigation."))
    body_elements.append(bullet("Design System (Tailwind CSS):", "Modern, utility-first styling ensuring lightweight, responsive layouts across devices."))
    body_elements.append(bullet("Language (TypeScript):", "Strict type-safety, interface definitions, and object-oriented contracts."))
    body_elements.append(bullet("Backend Layer (Next.js Server Actions & Route Handlers):", "Decoupled RESTful endpoints separating controllers from business logic."))
    body_elements.append(bullet("Database & ORM (PostgreSQL & Prisma ORM):", "ACID compliance, relational integrity, migrations, and type-safe data access."))
    body_elements.append(bullet("Security & Authentication (Bcrypt.js & JWT):", "Salted password hashing (12 rounds) and stateless tokens stored in HTTP-only cookies."))

    body_elements.append(heading2("2.2 Relational Database Model (14 Interrelated Tables — Exceeds 4-Table Minimum)"))
    body_elements.append(p("The data model comprises 14 normalized relational tables: users, hotels, hotel_registrations, room_types, rooms, guests, bookings, payments, housekeeping, food_items, food_orders, expenses, feedbacks, and staff_messages. All tables enforce foreign-key constraints and proper indexing."))

    # Task 3
    body_elements.append(heading1("Task 3: Feasibility & Timely Completion within Due Date (Criteria 3)"))
    body_elements.append(heading2("3.1 Feasibility Assessment"))
    body_elements.append(p("The project is fully feasible across technical, operational, and resource dimensions. The technology stack is open-source, modern, and actively supported without licensing costs. Both group members possess hands-on development experience in TypeScript, React, and PostgreSQL."))
    body_elements.append(heading2("3.2 Timely Delivery Commitment (Completion within Leftover 3–4 Weeks)"))
    body_elements.append(p("With approximately 3 to 4 weeks remaining before the final semester evaluation, the scope has been strategically planned to guarantee 100% completion within the instructor's due date:"))
    body_elements.append(bullet("Solid Working Base:", "The core database models, authentication, and layout structures are already operational, eliminating setup risk."))
    body_elements.append(bullet("Focused Leftover Window:", "Remaining time is dedicated to finalizing dynamic pricing class hierarchies, executing the 15 required test cases, logging bug investigations, and compiling formal software engineering specifications (SRS, SDS, Figma prototypes)."))
    body_elements.append(bullet("Strict Deadline Guarantee:", "The team guarantees complete delivery of all required software and documentation components strictly on or before the due date."))

    # Task 4
    body_elements.append(heading1("Task 4: Quality, Originality, Complex Business Rules & Dynamic Behaviour (Criteria 4)"))
    body_elements.append(heading2("4.1 Complex Business Rules (Why this is NOT a plain CRUD system)"))
    body_elements.append(bullet("Mathematical Date-Interval Collision Checking:", "Room availability queries enforce strict interval logic: (ExistingCheckIn < RequestedCheckOut) AND (ExistingCheckOut > RequestedCheckIn) inside database transactions to eliminate double-booking."))
    body_elements.append(bullet("Structural Floor & Capacity Limits:", "Managers cannot allocate rooms that exceed the registered building's physical floor levels or predefined maximum room limits."))
    body_elements.append(bullet("Staff Onboarding Security & Real-Time Validation:", "Manager staff addition checks email syntax regex, validates uniqueness on blur, auto-provisions accounts, and dispatches automated welcome emails."))
    body_elements.append(bullet("Audited Operational Financial Math:", "Aggregates operational expenses against room revenue across arbitrary date intervals and compiles audit-ready PDF reports."))

    body_elements.append(heading2("4.2 Real-Time and Dynamic Behaviour"))
    body_elements.append(bullet("Live Room Inventory Grid:", "Availability dynamically shifts as bookings are placed, checked-in, or marked for housekeeping."))
    body_elements.append(bullet("Bi-Directional Front-Desk Staff Messaging:", "Real-time issue reporting with priority flags (maintenance, urgent, handover) and manager reply threads."))
    body_elements.append(bullet("Interactive Floor Visualizer:", "Dynamic color-coded visual cards representing live room occupancy states."))

    # Task 5
    body_elements.append(heading1("Task 5: Software Construction, OOP Design, Testing & Git Plan (Criteria 5)"))
    body_elements.append(heading2("5.1 Object-Oriented Software Construction Principles"))
    body_elements.append(bullet("Encapsulation:", "Database operations and data manipulations are isolated behind dedicated service classes (BookingService, PaymentService, StaffMessageService)."))
    body_elements.append(bullet("Collections & Iteration:", "Extensive use of typed arrays, maps, and sets with iterators to process date ranges, calculate day-of-week tariffs, and aggregate expense sums."))
    body_elements.append(bullet("Inheritance & Polymorphism:", "Dynamic room pricing is modeled via an abstract base class BasePricingStrategy with method calculateTariff(), specialized by concrete subclasses: StandardPricingStrategy, WeekendSurgePricingStrategy (15% weekend surge), and ExtendedStayDiscountStrategy (10% rebate for stays > 7 nights). The booking engine invokes these polymorphically through the parent type."))
    body_elements.append(bullet("Error Handling:", "Robust try/catch blocks with structured HTTP status codes (400, 401, 403, 404, 500). Input errors display inline alerts without crashing."))

    body_elements.append(heading2("5.2 Testing & Quality Assurance Plan (CLO 1)"))
    body_elements.append(bullet("15 Formal Test Cases:", "Covering boundary and negative scenarios (e.g., checkout before check-in, duplicate email signup, unauthorized admin access, room capacity violations)."))
    body_elements.append(bullet("5 Real Bug Logs:", "Documenting faults, root causes, debugging tools used, and the commit hashes that resolved them."))

    body_elements.append(heading2("5.3 Git & Version Control Management"))
    body_elements.append(bullet("Repository Cleanliness:", "Dedicated repository with proper .gitignore and descriptive commit messages (no generic 'fix' or 'update' messages)."))
    body_elements.append(bullet("Commit Frequency:", "Minimum 15 commits per member across 5+ different days; feature branches merged strictly via peer-reviewed Pull Requests."))
    body_elements.append(bullet("Progress Tracking:", "Weekly progress tracked in PROGRESS_LOG.md and final release marked with tag v1.0."))

    body_elements.append(heading2("5.4 Division of Work Between Group Members"))
    division_rows = [
        ["Member Name", "Core Responsibilities & Module Ownership"],
        ["Amir Ali\n(01-131232-011)", "• Backend REST API route handlers & Server Actions\n• PostgreSQL schema design, Prisma ORM migrations & transactions\n• JWT authentication, password hashing, and role-based middleware\n• OOP Pricing Strategy class hierarchy (Inheritance & Polymorphism)\n• Financial expense calculation algorithms & PDF export engine"],
        ["Usman Tariq\n(01-131232-071)", "• Responsive front-end layouts & UI design system (Tailwind CSS)\n• Multi-step hotel onboarding wizard & client form validation\n• Receptionist front-desk console & interactive floor occupancy visualizer\n• Bi-directional internal staff messaging user interface\n• Test cases matrix formulation, bug logging & Figma design prototypes"]
    ]
    body_elements.append(table_xml(division_rows, [2800, 6600], is_header=True))

    document_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    {"".join(body_elements)}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>"""

    # CRUCIAL: Validate with XML parser before writing!
    try:
        ET.fromstring(document_xml)
        print("✓ document_xml parsed successfully with ZERO XML syntax errors!")
    except Exception as e:
        print(f"❌ XML Parse Error in document_xml: {e}")
        raise e

    with zipfile.ZipFile(filename, 'w', zipfile.ZIP_DEFLATED) as docx:
        docx.writestr('[Content_Types].xml', content_types_xml)
        docx.writestr('_rels/.rels', rels_xml)
        docx.writestr('word/_rels/document.xml.rels', doc_rels_xml)
        docx.writestr('word/styles.xml', styles_xml)
        docx.writestr('word/document.xml', document_xml)

    print(f"✅ Word file successfully generated and verified at: {filename}")

if __name__ == '__main__':
    create_docx()
