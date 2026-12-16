# High-Fidelity Prototype and Conformance Check

**Project:** LuxeStay hotel reservation system
**Assignment 4, part (d)**

## 1. The prototype

- **Design tool:** Claude Design (a canvas of linked, clickable screens)
- **Link:** https://claude.ai/artifact/2XzANmn7c7HeUEFuzmpBPZ
- **Sharing:** the link is private at first. Share it with the instructor from the canvas's Share menu before you submit.
- **How to click through:** open the link and press **Play** on *HF-1 Home & search*. Then go Search rooms → View room → Book now → Confirm reservation → My bookings.

The prototype has the same six screens as the low-fidelity wireframes from Assignment 3 (WF-1 to WF-6). This version adds the real colours, fonts, photos and wording.

| Wireframe (A3) | Prototype screen | What you can try in it | Requirement shown |
|---|---|---|---|
| WF-1 Home & search | HF-1 Home & search | Set check-out before check-in to see the date error | FR-18 date validation |
| WF-2 Room details | HF-2 Room details & live price | Pick "Weekend, 2 nights" (Rs 27,600) or "Long stay, 8 nights" (Rs 89,640) | FR-20, FR-21 weekend surcharge and long-stay discount |
| WF-3 Booking & payment | HF-3 Booking & payment | Tick add-ons (paid at the hotel); tick the "Prototype only" box to see the 409 "room already taken" error | FR-22, FR-25, FR-26 |
| WF-4 My bookings | HF-4 My bookings & cancellation | Cancel opens a dialog; the refund is 100% more than 1 hour before check-in, otherwise 70% | FR-28, FR-29 |
| WF-5 Front desk | HF-5 Receptionist front desk | Press "Check in" on an arrival; the room tile turns OCCUPIED | FR-31, FR-33 |
| WF-6 Manager dashboard | HF-6 Manager dashboard | Approve or reject a discount request; add an expense (an empty amount shows an error) | FR-24, FR-38 |

### Design choices taken from the live site

- **Fonts:** DM Serif Display for headings and Hanken Grotesk for body text. These are the fonts in `app/globals.css`.
- **Colours:** deep emerald (`#065f46`) for buttons and the staff portals, a warm off-white background, white rounded cards.
- **Prices:** shown in rupees ("Rs 12,000"), as the site shows them.
- **Data:** the room, room number DK-301, its Rs 12,000 base price and both test totals are the same ones used in the live tests (L-series and W-series in [Testing-and-Bug-Log.md](Testing-and-Bug-Log.md)). The photos come from the project's `public/` folder.
- **Accessibility:** buttons and inputs are at least 44 px tall. Every input has a label. Room status says VACANT, OCCUPIED, CLEANING or MAINTENANCE in words, so it doesn't rely on colour alone.

## 2. Website screenshots vs prototype

Put each pair of screenshots side by side in the report. Take the website screenshots while running `npm run dev`. Take the prototype screenshots from the canvas link.

| # | Prototype screen | Website page to capture | Main differences (explained in section 3) |
|---|---|---|---|
| 1 | HF-1 Home & search | `/` and `/rooms` | D1, D2, D3 |
| 2 | HF-2 Room details | `/rooms/191` (DK-301), dates Fri 1 to Sun 3 Jan 2027 | D4, D5 |
| 3 | HF-3 Booking & payment | `/booking`, review step | D6, D7, D8 |
| 4 | HF-4 My bookings | `/my-bookings` (log in with the Demo Guest quick-login) | D9 |
| 5 | HF-5 Front desk | `/receptionist` (Receptionist quick-login) | D10 |
| 6 | HF-6 Manager dashboard | `/manager` (Hotel Manager quick-login) | D11 |
| 7 | (none) | `/login` | D12 |

## 3. Differences and why

Website pages 1, 2 and 7 were compared on the running site on 15 Dec 2026. Pages 4, 5 and 6 need a staff or guest login, so they were compared against the page code (`app/(guest)/my-bookings`, `app/(receptionist)/receptionist`, `app/(manager)/manager`). Check them again when you take the screenshots.

| ID | Screen | Prototype | Website | Why, and what we decided |
|---|---|---|---|---|
| D1 | Home | Search form (city, dates, guests) sits on the home page, with results below. | The home page is a marketing landing page ("Discover Editorial Hospitality", mountain photo, amber buttons "Explore hotels" and "Browse rooms"). Search is on `/rooms`. | During the build the team made the home page a showcase and moved search to its own page. The flow is the same, with one extra click. **Kept the website as it is.** |
| D2 | Home | One emerald accent on every page. | The home page uses amber/orange accents on a dark photo; the other pages use emerald. | The home page was styled separately. **Known gap:** the accent colour should be unified in a later version. |
| D3 | Navigation | Menu: Rooms, My bookings, Front desk, Manager, Sign in. | Menu: Home, Rooms & Suites, About, Log in, Book stay. Staff pages appear only after a staff login. | The prototype links staff screens from the menu so the click-through can reach them. The website correctly hides them by role (part of the security fixes in BUG-01 to BUG-04). **The website is right.** |
| D4 | Room details | Hotel name "LuxeStay Grand Resort & Spa", a small photo grid and four fact cards. | Same hotel and room. Adds a breadcrumb, an "Available" badge, a star rating, a large single photo with captions and a sticky nightly-rate card. | The site has more detail. The structure and the price are the same (Rs 12,000 a night). **No change needed.** |
| D5 | Room details | Shows the price breakdown (weekday nights, Fri/Sat nights, long-stay discount) and explains the rule in plain words. | Shows the total from the same pricing engine (Rs 27,600 for Fri 1 to Sun 3 Jan 2027). | Both use the same rules (`lib/pricing`). The prototype spells out the rule so a guest can see why the weekend costs more. **Suggested improvement** for the site. |
| D6 | Booking | One review-and-pay page with the steps shown as pills in the header. | A three-step page (dates, add-ons, review). It also has a "special discount request" card and demo quick-login buttons. | The steps are the same. The discount request was added during the build to support FR-24 and shows up on the manager screen (HF-6). **Kept the website.** |
| D7 | Booking | Card fields for payment. | Payment is simulated, because no Stripe keys are set up. Confirm creates the booking without charging a card. | This is a known limit of the coursework version, listed under known issues in the bug log. The prototype shows the planned payment screen. |
| D8 | Booking | Add-ons are listed as "paid at the hotel" and are not in the total. | Same rule after BUG-16: add-ons are saved in the booking notes and left out of the total. | The prototype was drawn after this decision, so they match. |
| D9 | My bookings | A confirmation banner, a booking card with a status badge, and a cancel dialog with a reason and the refund amount. | A booking list with Cancel. The refund follows the same 100% / 70% rule (`lib/pricing/refund.ts`). | The rule is the same. The prototype shows the refund amount before you confirm, which the site should copy. **Suggested improvement.** |
| D10 | Front desk | Four counters, a room status grid and an arrivals list with a Check in button. | The same counters and status words (VACANT, OCCUPIED, CLEANING, MAINTENANCE), plus a guest records table, add-on services and a "message hotel manager" panel. Check-in itself is on `/check-in`. | The website has more tools for staff. The prototype keeps the main task (seeing room status and checking guests in) on one screen. |
| D11 | Manager | A sidebar, four totals, discount requests, a revenue chart and an expense form. The figures are sample data. | A sidebar with more sections (Building, Rooms, Receptionists, Expenses, Food, History, Hotel profile), "Pending special discount requests" and "Front desk queries". It shows real database figures and has no revenue chart. | The revenue chart was planned but not built. Expenses have their own report page (`/manager/expenses/report`). **Known gap.** |
| D12 | Login | No login screen. "Sign in" goes straight to My bookings. | A split login page with quick demo logins for each role. | The login screen was not one of the six wireframes. It was added during the build, with the demo buttons fixed in BUG-12. |

## 4. Summary

The website follows the prototype's flow, its data rules (pricing, refunds, the 409 room-taken error, pay-at-hotel add-ons) and its look (fonts, emerald colour, cards, rupee prices). The differences fall into three groups:

1. **Content the website has and the prototype leaves out** (D4, D6, D10, D12). These were added while building.
2. **Changes on purpose** (D1, D3). Search has its own page, and staff menus show only after login, for security.
3. **Known gaps** (D2, D5, D9, D11). These are the accent colour, the price and refund explanations, and the revenue chart. They are listed for a later version.
