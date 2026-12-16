# Progress Log – LuxeStay (SEL-311 CEP)

Add one row every week: date, work done, who did it, problems, next step and the commit link.

| Date | Work done | Who | Problems | Next step | Commit |
|---|---|---|---|---|---|
| 18-11-2026 | Wrote and submitted the project proposal; reviewed the existing code and repository | Amir Ali, Usman Tariq, Hussain Ahmad | Earlier commit messages ("last commit", "fix") are not descriptive | Write the SRS and SDS | _add link_ |
| 21-11-2026 | SRS (45 functional requirements, 14 non-functional, 20 use cases), SDS (architecture, class, ER, sequence and navigation diagrams), wireframes WF-1 to WF-6, README | Amir: SRS, ER, architecture · Usman: UI, wireframes, NFRs · Hussain: use cases, error handling, README/log | Design review found authorization gaps in some booking and upload routes | Commit `docs/`, open a PR, then start the Assignment 4 refactor (pricing strategies, error classes) | `ac4bdba` |
| 12-12-2026 | Assignment 4 build and testing: fixed 16 bugs (spoofed admin headers, free bookings, unauthenticated cancel and invoice, unsafe uploads, admin-only MCP), pricing strategy hierarchy, AppError hierarchy, user role classes, Vitest (50 tests) and 22 live API checks | Amir Ali | Pricing rule was copied in five places and disagreed (BUG-09); add-ons were shown but never charged (BUG-16) | Write the bug log, prototype and report | `431b90b` … `5f0de45` (branch `feature/a4-security-and-testing`) |
| 13-12-2026 | Manager Analytics & Reports page and API | Hussain Ahmad | Not merged yet | Open a pull request for `feature/hussain-dashboard` | `16bbff1` (branch) |
| 15-12-2026 | High-fidelity prototype (6 screens), prototype-vs-website comparison, updated SRS/SDS change list, project report | Amir Ali | Two planned SDS hierarchies (notification channels, automation jobs) were built as functions; listed as design changes | Review and merge the work | docs commit on `feature/a4-security-and-testing` |
| 16-12-2026 | Home page accessibility: keyboard focus outlines on buttons and hotel cards, reduced-motion scroll indicator (PR #1, reviewed and merged) | Usman Tariq | — | Slides and demo practice | `dddd7b2`, `74461fb`, `95dba42`, merge `5887a61` |
