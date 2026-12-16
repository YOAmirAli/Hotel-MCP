# LuxeStay – Assignment 4: Testing, Bug Log and Refactoring

All results below come from real runs on **12 December 2026** (Windows 11, Node 26.6, Next.js 16.2, PostgreSQL), not from expected values.

- **Automated tests:** `npm test` → **50 / 50 passed** (5 test files, Vitest 3.2)
- **Type check:** `npx tsc --noEmit` → **0 errors**
- **Live API checks** against the running app and the real database: **22 / 22 passed**
- **Browser checks** of the room page, booking page and My Bookings: prices match the server, with no new console or server errors

> Commit links: each bug-log row names the commit(s) on branch `feature/a4-security-and-testing` that fix it (merged into `main`). Open one with `git show <hash>` or at https://github.com/YOAmirAli/Hotel-MCP/commit/<hash>.

---

## 1. How to run the tests

```powershell
npm install
npm test            # runs every test once (Vitest)
npm run test:watch  # re-runs tests when a file changes
npx tsc --noEmit    # TypeScript type check
```

The tests need no database or `.env`. They use a test-only JWT secret from `vitest.config.mts`. The route tests run the real API handlers with the database layer replaced by mocks, so they never change real data.

| Test file | What it covers | Tests |
|---|---|---|
| `tests/pricing.test.ts` | Pricing strategy hierarchy, SRS price rules | 13 |
| `tests/refund-overlap.test.ts` | Refund rule, double-booking (overlap) rule, pay-at-hotel note | 9 |
| `tests/errors-validation.test.ts` | AppError hierarchy, error wrapper, Zod input validation | 8 |
| `tests/auth.test.ts` | Login, tokens, spoofed headers, role classes, booking ownership | 9 |
| `tests/booking-routes.test.ts` | `POST /api/bookings` and the cancel route, end to end | 11 |

---

## 2. Test table

Required cases are marked: **[INV]** invalid input, **[LOGIN]** wrong login, **[RULE]** business-rule violation.

### 2.1 Automated tests (Vitest)

All dates are UTC. 1 Jan 2027 is a Friday and 4 Jan 2027 is a Monday. "Base" is PKR 10,000 a night.

| # | Test | Input | Expected | Actual | Result |
|---|---|---|---|---|---|
| T1 | Weeknight stay | Mon 4 → Thu 7 Jan, base 10,000 | PKR 30,000, strategy `standard` | PKR 30,000, `standard` | Pass |
| T2 | SRS FR-21 example: weekend | Fri 1 → Sun 3 Jan | PKR 23,000 (2 × 11,500) | PKR 23,000, `weekend_surge` | Pass |
| T3 | Sunday is not a weekend night | Sun 3 Jan / Fri 1 / Sat 2 | false / true / true | false / true / true | Pass |
| T4 | SRS FR-21 example: long stay | Mon 4 → Tue 12 Jan (8 nights) | (6×10,000 + 2×11,500) × 0.9 = PKR 74,700 | PKR 74,700, `extended_stay` | Pass |
| T5 | Long-stay boundary | 7 nights, Mon 4 → Mon 11 | No discount: PKR 73,000 | PKR 73,000, `weekend_surge` | Pass |
| T6 | Several rooms | Fri → Sun, 3 rooms | PKR 69,000 | PKR 69,000 | Pass |
| T7 | Admin stay is free | role `admin` | PKR 0, `complimentary` | PKR 0, `complimentary` | Pass |
| T8 | **[RULE]** Manager free only in own hotel | manager of hotel 7 booking hotel 7 / hotel 9 | PKR 0 / PKR 10,000 | PKR 0 / PKR 10,000 | Pass |
| T9 | **[RULE]** Guest or staff asks for a free stay | role `guest`; role `staff` in own hotel | Full price (PKR 10,000) | PKR 10,000 for both | Pass |
| T10 | Polymorphism: one call, four classes | Same 8-night stay sent to all 4 strategies | 80,000 / 84,500 / 76,050 / 0 | 80,000 / 84,500 / 76,050 / 0 | Pass |
| T11 | Multi-level inheritance | `new ExtendedStayDiscountStrategy()` | instance of WeekendSurge and Base | Both true | Pass |
| T12 | **[INV]** Check-out before check-in | Nights from 6 Jan to 4 Jan | 0 nights (never negative) | 0 | Pass |
| T13 | No strategy applies | Engine with only `Complimentary`, guest booking | Throws "No pricing strategy applies" | Throws that error | Pass |
| T14 | Early cancellation | PKR 20,000, cancelled 48 h before | 100% refund, PKR 20,000 | 100%, PKR 20,000, fee 0 | Pass |
| T15 | **[RULE]** Late cancellation | PKR 20,000, cancelled 30 min before | 70% refund, PKR 14,000, fee PKR 6,000 | 70%, PKR 14,000, fee PKR 6,000 | Pass |
| T16 | Refund boundary | exactly 60 min before check-in | 70% (late) | 70% | Pass |
| T17 | Free stay refund | PKR 0 booking | Refund PKR 0 | PKR 0 | Pass |
| T18 | **[RULE]** Overlapping stays | 5→8 Jan vs 7→9 Jan | overlap = true | true | Pass |
| T19 | Back-to-back stays | 5→8 Jan vs 8→10 Jan | overlap = false | false | Pass |
| T20 | Stay inside a stay | 1→20 Jan vs 5→6 Jan | overlap = true | true | Pass |
| T21 | Database overlap filter | 5→8 Jan | Both date conditions (AND), cancelled and no-show excluded, no `OR` | Exactly that | Pass |
| T22 | Error classes → HTTP status | 5 AppError subclasses | 400, 401, 403, 404, 409 | 400, 401, 403, 404, 409 | Pass |
| T23 | Typed error → JSON | Handler throws `BookingConflictError` | 409 `{ error: "Room is already booked for these dates" }` | Same | Pass |
| T24 | Unexpected crash | Handler throws an SQL error | 500 "Something went wrong, please try again", no SQL text | Same | Pass |
| T25 | Valid signup | Valid name, e-mail, 11-char password | Accepted, role `guest` | Accepted, `guest` | Pass |
| T26 | **[INV]** Short password | 7-character password | Rejected: "Password must be at least 8 characters" | Same message | Pass |
| T27 | **[INV]** Bad e-mail | `not-an-email` | Rejected | Rejected | Pass |
| T28 | **[RULE]** Signup as admin, manager or staff | role `admin` / `hotel_manager` / `staff` | Rejected (receptionist still allowed) | Rejected; receptionist accepted | Pass |
| T29 | **[INV]** Empty login password | password `""` | Rejected | Rejected | Pass |
| T30 | Book without login | POST /api/bookings, no token | 401, service not called | 401, not called | Pass |
| T31 | **[INV]** Missing room | Body without `roomId` | 400 with a message | 400 with a message | Pass |
| T32 | **[RULE]** Guest claims admin in body | Guest token, `bookerRole: "admin"`, `bookerUserId: 1` | Booked as `guest`, user 75, not free | role `guest`, user 75, `isComplimentary: false` | Pass |
| T33 | **[RULE]** Double booking | Service raises conflict | 409 "Room is already booked for these dates" | Same | Pass |
| T34 | **[INV]** Malformed JSON | Body `{ not json` | 400 | 400 | Pass |
| T35 | Cancel without login | POST cancel, no token | 401, nothing updated | 401, no update | Pass |
| T36 | **[RULE]** Cancel someone else's booking | Guest 99 cancels guest 75's booking | 403, nothing updated | 403, no update | Pass |
| T37 | Owner cancels 3 days ahead | Owner token, reason given | 200, 100% refund of PKR 20,000 | 200, 100%, PKR 20,000 | Pass |
| T38 | **[INV]** Cancel without a reason | Empty body | 400 | 400 | Pass |
| T39 | **[LOGIN]** Wrong password | bcrypt compare with a wrong password | false (correct password: true) | false / true | Pass |
| T40 | Valid token | Signed guest token | Returns user 75, role guest | Same | Pass |
| T41 | **[LOGIN]** Forged token | Payload changed to `role: admin`, old signature | Rejected (null) | null | Pass |
| T42 | Spoofed headers, no token | `x-user-id: 1`, `x-user-role: admin` | Not logged in → 401 | null → UnauthorizedError | Pass |
| T43 | Spoofed headers with guest token | Guest token + `x-user-role: admin` | Still guest; admin-only check → 403 | guest; ForbiddenError | Pass |
| T44 | Proxy strips spoofed headers | Public route with `x-user-role`, `x-user-id` | Forwarded list has `accept`, not the spoofed headers | As expected | Pass |
| T45 | Role classes (polymorphism) | Guest, Manager, Admin | Dashboards /dashboard, /manager, /admin; only admin may open /api/admin | As expected | Pass |
| T46 | Guest on admin API | Guest token → /api/admin/users | 403 | 403 | Pass |
| T47 | Booking ownership | Owner, other guest, own-hotel receptionist, other-hotel manager, admin | true, false, true, false, true | Same | Pass |
| T48 | Add-ons recorded, not charged | Booking with airport transfer (PKR 6,000) | Passed on for the notes; total unchanged (PKR 20,000) | Passed on; total PKR 20,000 | Pass |
| T49 | **[INV]** Negative add-on price | Breakfast at PKR −500 | 400, booking not created | 400, not created | Pass |
| T50 | Pay-at-hotel note | Breakfast PKR 7,000 + late check-out PKR 4,000; none | "[Add-ons to pay at hotel: … (PKR 7,000), … (PKR 4,000)]"; empty | Same | Pass |

### 2.2 Live checks against the running application

These ran against `http://localhost:3000` with the real PostgreSQL database, using the git-ignored test guest account. Only requests that are refused were used, so no booking was created, and no e-mail or WhatsApp message was sent.

| # | Test | Input | Expected | Actual (status and message) | Result |
|---|---|---|---|---|---|
| L1 | **[LOGIN]** Wrong password | test guest e-mail + wrong password | 401 | 401 "Incorrect password. Please verify your password and try again." | Pass |
| L2 | Correct login | test guest e-mail + correct password | 200 + token | 200, token issued | Pass |
| L3 | Book without logging in | valid booking body, no token | 401 | 401 "Please log in to continue" | Pass |
| L4 | Spoofed admin headers | `x-user-id: 1`, `x-user-role: admin`, no token | 401 | 401 "Please log in to continue" | Pass |
| L5 | Forged token | real header + payload, fake signature | 401 | 401 "Please log in to continue" | Pass |
| L6 | **[INV]** Dates reversed | check-out before check-in | 400 | 400 "Check-out must be after check-in" | Pass |
| L7 | **[RULE]** Date in the past | check-in 2024-01-01 | 400 | 400 "Check-in must be in the future" | Pass |
| L8 | **[INV]** Bad guest e-mail | `not-an-email` | 400 | 400 "Please enter a valid guest e-mail" | Pass |
| L9 | **[INV]** Unknown room | roomId 99999999 | 404 | 404 "Room not found" | Pass |
| L10 | View a booking without login | GET /api/bookings/{id} | 401 | 401 "Please log in to continue" | Pass |
| L11 | **[RULE]** View another guest's booking | test guest token | 403 | 403 "You can only view your own bookings" | Pass |
| L12 | **[RULE]** Another guest's invoice | test guest token | 403 | 403 "You can only view your own bookings" | Pass |
| L13 | Cancel without login | POST cancel, no token | 401 | 401 "Please log in to continue" | Pass |
| L14 | **[RULE]** Cancel another guest's booking | test guest token | 403 | 403 "You can only manage your own bookings" | Pass |
| L15 | **[INV]** Path traversal upload | folder `../../app` | 400 | 400 "Invalid upload folder" | Pass |
| L16 | **[INV]** Script upload | `x.js`, `application/javascript` | 400 | 400 "Only JPG, PNG, WEBP or GIF images can be uploaded" | Pass |
| L17 | Avatar upload without login | folder `avatars`, no token | 401 | 401 "Please log in to continue" | Pass |
| L18 | **[RULE]** Guest calls admin MCP tools | guest token, `tools/list` | 403 | 403 "You do not have permission to do this" | Pass |
| L19 | **[RULE]** Guest gives the chatbot an admin command | "remove user 5" | Refused politely, nothing removed | 200, reply "Only the platform admin can manage hotels, users and registrations…" | Pass |
| L20 | **[INV]** Short signup password | 7 characters | 400 | 400 "Password must be at least 8 characters" | Pass |
| L21 | **[RULE]** Signup as hotel manager | role `hotel_manager` | 400 | 400 "You can only sign up as a guest or receptionist" | Pass |
| L22 | **[RULE]** Guest opens admin API | GET /api/admin/stats | 403 | 403 "Forbidden" | Pass |

### 2.3 Browser checks (built-in browser, dev server)

| # | Page | Input | Expected | Actual | Result |
|---|---|---|---|---|---|
| W1 | Rooms search | open /rooms | Price filter labelled in rupees | Placeholders "Min Rs" / "Max Rs" | Pass |
| W2 | Room details | Room DK-301 (base Rs 12,000), Fri 1 → Sun 3 Jan 2027 | Rs 27,600 (2 × 13,800) | Rs 27,600 | Pass |
| W3 | Booking review | Same room, 8 nights Mon 4 → Tue 12 Jan; link says `total=96000` | Rs 89,640 ((6×12,000 + 2×13,800) × 0.9), ignoring the link | Rs 89,640 | Pass |
| W4 | Demo guest quick login | "Guest Demo" button on the booking page | Logs in as the demo guest | Logged in as demo.guest | Pass |
| W5 | My Bookings | Logged-in demo guest | Page loads, no errors | Loads, no new console or server errors | Pass |
| W6 | Add-on paid at the hotel | 8-night stay + airport transfer (Rs 6,000) | Total stays Rs 89,640; transfer marked "pay at hotel" and shown below the total | As expected | Pass |

---

## 3. Bug log

Each bug was found while working on Assignment 4, by reading the code against the SRS/SDS, by reproducing it against the running app, or in a browser test. Each fix is covered by the tests listed.

| ID | Bug | Cause | How it was found | Fix | Tests | Commit |
|---|---|---|---|---|---|---|
| BUG-01 | **Anyone could become admin by sending a header.** `x-user-id: 1` + `x-user-role: admin` made the server treat the request as the admin. | `getAuthFromRequest()` trusted `x-user-*` headers before checking the token. On public routes the proxy never overwrote them, so a client could send its own. | Code review of `lib/auth/get-user.ts` and `lib/auth/middleware.ts`; reproduced with curl. | Identity now comes only from a JWT whose signature is verified. The proxy deletes client-sent identity headers on every request (`lib/auth/get-user.ts`, `lib/auth/middleware.ts`). | T42–T44, L4 | `d563ca2` |
| BUG-02 | **Any visitor could book a free (PKR 0) stay.** | `POST /api/bookings` took `bookerRole` from the request body. It then read the role with `jwt.decode()`, which does not check the signature, so a fake token or a body field `"bookerRole":"admin"` made the stay complimentary. | Code review against SDS 3.8 ("never decode-only", "role only from the verified token"). | The route requires a verified login (`requireUser`). The booker's role, id, e-mail and hotel come from the token, and body fields are ignored. `ComplimentaryStrategy` allows PKR 0 only for the admin, or a manager in their own hotel (`app/api/bookings/route.ts`). | T30, T32, T7–T9, L3, L5 | `3157911` |
| BUG-03 | **Anyone could cancel anyone's booking.** | The cancel route imported `verifyToken` but never called it. Booking ids are sequential, so every booking could be cancelled. | Code review of `app/api/bookings/[id]/cancel/route.ts`. | Requires login. `canAccessBooking()` allows only the guest, staff of that hotel, or the admin. A stay already checked in cannot be cancelled. | T35–T38, T47, L13–L14 | `3157911` |
| BUG-04 | **Guest personal data was public.** `GET /api/bookings/{id}` and `/invoice` returned name, e-mail, phone and payments without login. | No auth check in either route. | Code review; reproduced by opening the URL while logged out. | Both routes require login and ownership (`canAccessBooking`). | T47, L10–L12 | `3157911` |
| BUG-05 | **Upload allowed writing files anywhere on the server, of any type.** | The `folder` form field was joined into the path unchecked (`../../app`), the extension came from the client's file name, and there was no type or size limit. | Code review of `app/api/upload/route.ts`. | Allowed folders only (hotels, rooms, food, avatars). JPG/PNG/WEBP/GIF only, 5 MB maximum. The file name is generated on the server. Avatar uploads need login. | L15–L17 | `0b24545` |
| BUG-06 | **Admin tools open to every user.** Any logged-in guest could call `/api/mcp` (remove users or hotels, approve registrations) or type admin commands in the chatbot. The chatbot also recorded approvals under "the first admin in the database", not the person acting. | No role check on `/api/mcp` or in `app/api/chat/route.ts`. | Code review. | `/api/mcp` requires the admin token. The chatbot refuses admin commands unless the caller is the admin, and uses that admin's own id. | L18–L19 | `3d7b390` |
| BUG-07 | **Approving a hotel through MCP or the chatbot created a duplicate hotel.** | `processRegistration()` always ran `hotel.create`, but the pending hotel already existed from registration. The dashboard route updated it correctly, so the two paths disagreed. | Compared `lib/mcp/server.ts` with `app/api/admin/registrations/route.ts`. | It now updates the pending hotel to approved (and to rejected on reject), and creates one only if none exists. | Manual (code path) | `3d7b390` |
| BUG-08 | **MCP availability search showed almost no rooms, and the date filter did nothing.** | `checkAvailability` combined the two date conditions with `OR`, so any room that had ever been booked was hidden. `filterHotelsAndRooms` accepted check-in/check-out and ignored them. | Code review of `lib/mcp/server.ts` while moving the overlap rule into one helper; T21 now guards it. | One shared rule in `lib/booking/overlap.ts` (both conditions, cancelled and no-show excluded), used by BookingService and both MCP tools. MCP bookings now also check for clashes and use the same prices. | T18–T21 | `3d7b390` |
| BUG-09 | **Prices did not follow the SRS, and the price shown was not the price charged.** Sat+Sun nights were +10% instead of Fri+Sat +15%. There was no 10% discount for 8+ nights. The room page showed base × nights, while the server added a weekend surcharge. | Pricing was hand-written in two loops in `BookingService` and as plain multiplication in three other places. | Checked the code against SRS FR-21 / BR-02 / BR-03 by working the SRS examples by hand: the old code gives PKR 21,000 for Fri–Sun (SRS: 23,000) and PKR 82,000 for the 8-night stay (SRS: 74,700). | Pricing strategy hierarchy (`lib/pricing/`), used by the booking service, availability API, room page, booking page and MCP. See section 4. | T1–T13, W2–W3 | `46a4840`, `3157911` |
| BUG-10 | **Anyone could sign up as a hotel manager or staff member.** | `registerSchema` allowed every role, and the route blocked only `admin`. | Code review of `app/api/auth/register/route.ts`. | Public signup accepts `guest` and `receptionist` only. | T28, L21 | `700cd98` |
| BUG-11 | **Passwords of 6 characters were accepted** (SRS FR-01 requires 8). | `min(6)` in the schemas, the profile route and four forms. | Checked against SRS FR-01. | One `passwordSchema` (minimum 8) shared by every server check, and the forms say "at least 8 characters". Login has no length rule, so older accounts can still log in. | T26, L20 | `700cd98` |
| BUG-12 | **Walk-in guests were stored with the same plain-text password.** | Front-desk walk-in code saved `password: 'walkinpassword123'` without hashing. | Code review of `app/api/receptionist/data/route.ts`. | A random password, bcrypt-hashed. Nobody can log in with it until the guest resets it. | Manual | `8a502f8` |
| BUG-13 | **Wrong status codes and leaked internal messages.** A double booking returned 500 instead of 409, and other failures sent the raw `error.message` to the browser. | Services threw plain `Error`; routes turned every error into 500 + message. | Code review of the route `catch` blocks; T24 and T33 now guard it. | `AppError` hierarchy (`lib/errors/`) and the `withErrorHandling()` wrapper: typed errors keep their status (400/401/403/404/409), anything else becomes a generic 500 and is logged on the server only. | T22–T24, T33–T34, L6–L9 | `431b90b`, `3157911` |
| BUG-14 | **Booking page quick login did not work.** "Guest Demo" logged in as `guest@luxestay.com`, which does not exist, and the Admin button used a personal Gmail address. The login fields were pre-filled with these values. | Hard-coded accounts that differed from the seeded demo accounts. | Browser test W4 failed with "No account found". | Both pages use one list (`lib/demo-accounts.ts`), and the booking page no longer pre-fills a password. | W4 | `cb831d2`, `23fc46f` |
| BUG-15 | **Price filter showed "$" in a PKR app**, and React warned about a hydration mismatch on the booking page. | Placeholder text "Min $"/"Max $". The sign-up link was built from `window.location`, which does not exist on the server. | Browser check (W1) and the browser console. | Placeholders say "Min Rs"/"Max Rs". The link is built from the URL's search parameters, which are the same on server and client. | W1 | `cb831d2`, `23fc46f` |

| BUG-16 | **Add-on services were shown in the total but never charged.** Breakfast, the airport transfer and late check-out were added to the total on screen, but were not sent to the server, so the saved booking total was lower than what the guest saw, and the hotel was not told about the add-ons. | Total calculated only in the browser; the add-ons were not part of the booking request. | Code review of the booking page against `POST /api/bookings`. | Decision: add-ons are **paid at the hotel**. The total shows the room price only, each add-on is marked "pay at hotel" with its own subtotal, and the chosen add-ons are saved in the booking notes for reception (`lib/booking/addons.ts`). | T48–T50, W6 | `8564aeb`, `23fc46f` |

### Known issues not fixed in this round

- **Anonymous photo uploads** are still allowed for hotel, room and food photos, because hotel registration uploads them before the account exists. They are limited to images of 5 MB or less in fixed folders. A rate limit would be the next step.
- `/api/admin/reset-data` lets the admin wipe data with one request. It is admin-only, but it should ask for confirmation.

---

## 4. Refactoring: pricing (before and after)

### Before (`lib/services/booking.service.ts`, commit `ac4bdba`)

The same loop was pasted into `checkAvailability()` and `createBooking()`. It was also different from the price on the room page (`basePrice * nights`) and from the availability API.

```ts
const isExecutiveOrStaff = bookerRole === 'admin' || bookerRole === 'hotel_manager' || bookerRole === 'staff'
// ...
let total = 0
if (!isExecutiveOrStaff) {
  const current = new Date(checkIn)
  while (current < checkOut) {
    const dayOfWeek = current.getDay()
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6   // Sun + Sat, not Fri + Sat
    const price = isWeekend ? basePrice * 1.1 : basePrice  // 10%, not 15%
    total += price
    current.setDate(current.getDate() + 1)
  }
  total = total * Math.max(1, roomCount)                    // no 8+ night discount
} else {
  total = 0 // any admin, manager (any hotel) or staff member stays free
}
```

### After (`lib/pricing/strategies.ts`, `lib/pricing/PricingEngine.ts`)

```ts
export abstract class BasePricingStrategy {
  abstract readonly name: string
  abstract appliesTo(context: PricingContext): boolean
  protected nightlyPrice(basePrice: number, _night: Date): number { return basePrice }
  protected *eachNight(checkIn: Date, checkOut: Date): Generator<Date> { /* one Date per night */ }
  calculateTariff(context: PricingContext): number {
    let total = 0
    for (const night of this.eachNight(context.checkIn, context.checkOut)) {
      total += this.nightlyPrice(context.basePrice, night)
    }
    return Math.round(total * Math.max(1, context.roomCount ?? 1))
  }
}

export class WeekendSurgePricingStrategy extends BasePricingStrategy {
  protected nightlyPrice(basePrice: number, night: Date) {
    return isWeekendNight(night) ? basePrice * (1 + WEEKEND_SURCHARGE) : basePrice  // Fri/Sat +15%
  }
}

export class ExtendedStayDiscountStrategy extends WeekendSurgePricingStrategy {
  calculateTariff(context: PricingContext) {
    return Math.round(super.calculateTariff(context) * (1 - EXTENDED_STAY_DISCOUNT))  // then 10% off
  }
}
```

The booking service now asks the engine and no longer knows any price rule:

```ts
const quote = pricingEngine.quote({
  basePrice: room.roomType.basePrice, checkIn, checkOut, roomCount,
  bookerRole, bookerHotelId, roomHotelId: room.roomType.hotelId,
})
const total = quote.total
```

### Why this is better: coupling and cohesion

- **Higher cohesion.** Before, `BookingService.createBooking()` validated dates, checked availability, priced the stay, decided who stays free, created the guest and booking, and took payment. Price rules now live only in `lib/pricing/`, and each strategy class holds one rule. The booking service keeps booking logic only.
- **Lower coupling.** Five callers (booking service, availability API, room page, booking page, MCP tools) depend on one small interface, `pricingEngine.quote()`, not on copies of the rule. Changing the weekend surcharge is now one constant, not five edits that can drift apart (which is how BUG-09 happened).
- **Open for extension.** A new rule, such as a seasonal rate, is a new subclass added to the engine's list. No existing class changes.
- **Testable.** The strategies are plain TypeScript with no database, so the SRS examples run as unit tests (T1–T13) in milliseconds. The same code runs in the browser, so the preview matches the charge.

The same refactor was applied to errors: every route used to repeat `try { … } catch (e) { return NextResponse.json({ error: e.message }, { status: 500 }) }`. Now services throw typed errors, and `withErrorHandling()` converts them in one place.

---

## 5. Where each OO concept is used (by class and file)

| Concept | Class | File | How |
|---|---|---|---|
| **Encapsulation** | `UserAccount` | `lib/domain/users.ts` | Private `#userId`, `#hotelId` fields with read-only getters; nothing outside can change them. |
| | `PricingEngine` | `lib/pricing/PricingEngine.ts` | Private `#strategies` list; callers can only ask for a quote. |
| | `LoginVerificationQueue` | `lib/auth/loginQueue.ts` | Private queue, worker count and concurrency limit; only `enqueue()` is public. |
| **Inheritance** (3 hierarchies) | `BasePricingStrategy` → `Standard`, `WeekendSurge` → `ExtendedStayDiscount`, `Complimentary` | `lib/pricing/strategies.ts` | Common `eachNight()` loop and `calculateTariff()` in the abstract base. `ExtendedStayDiscount` is two levels deep and calls `super.calculateTariff()`. |
| | `AppError` (extends `Error`) → `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `BookingConflictError` | `lib/errors/AppError.ts` | Shared `toResponse()` in the base; each subclass sets its status. |
| | `UserAccount` → `GuestUser`, `ReceptionistUser`, `ManagerUser`, `StaffUser`, `AdminUser` | `lib/domain/users.ts` | Shared `canAccess()` and `hasPermission()` in the base. |
| **Polymorphism** | strategies | `PricingEngine.quote()` | Calls `strategy.calculateTariff()` on a base-class reference; the subclass decides the price (T10). |
| | errors | `withErrorHandling()` | Calls `error.getStatusCode()` without knowing the subclass (T22). |
| | users | `lib/auth/middleware.ts` | `account.canAccess(path)` and `account.getDashboardRoute()`; `AdminUser` overrides `canAccess()` to allow everything (T45). |
| **Collections and loops** | `PricingEngine` | `lib/pricing/PricingEngine.ts` | `for…of` over the strategy list to pick the first that applies. |
| | `BasePricingStrategy` | `lib/pricing/strategies.ts` | Generator `eachNight()` plus a `for…of` that sums the nightly prices. |
| | proxy | `lib/auth/middleware.ts` | Loops over the identity headers to delete them. |
| **Error handling (never crashes)** | `withErrorHandling()` | `lib/errors/withErrorHandling.ts` | Every refactored route returns JSON with the right status; unknown errors become a generic 500 and are logged on the server. Database work in `createBooking()` runs in a Prisma transaction that rolls back on any error. |
| **Interacting classes (5+)** | `BookingService` → `PricingEngine` → strategies; `BookingService` → `PaymentService`, `NotificationService`; routes → `AppError`; proxy → `UserAccount` | `lib/services/`, `lib/pricing/`, `lib/errors/`, `lib/domain/` | A booking request passes through the route, the auth helpers, `BookingService`, `PricingEngine`, a strategy, `PaymentService` and the notification services. |

---

## 6. Files added or changed

**New:** `lib/pricing/` (strategies, engine, refund rule), `lib/errors/` (AppError hierarchy, `withErrorHandling`), `lib/domain/users.ts` (role classes), `lib/auth/booking-access.ts`, `lib/booking/overlap.ts`, `lib/booking/addons.ts`, `lib/demo-accounts.ts`, `tests/` (5 files), `vitest.config.mts`.

**Changed:** auth (`lib/auth/get-user.ts`, `lib/auth/middleware.ts`, `lib/validations/auth.schema.ts`); booking routes (`app/api/bookings/route.ts`, `[id]/route.ts`, `[id]/invoice/route.ts`, `[id]/cancel/route.ts`); `app/api/upload/route.ts`, `app/api/mcp/route.ts`, `app/api/chat/route.ts`, `app/api/receptionist/data/route.ts`, `app/api/rooms/availability/route.ts`, `app/api/auth/register/route.ts`, `app/api/auth/register-hotel/route.ts`, `app/api/user/profile/route.ts`; `lib/services/booking.service.ts`, `lib/mcp/server.ts`; pages (booking, login, rooms, room details, profile, register-hotel, register-receptionist, admin hotels); `package.json` (Vitest, `test` scripts) and `package-lock.json`.
