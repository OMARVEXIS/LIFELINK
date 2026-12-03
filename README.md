# LifeLink - Urgent Blood Donor Matching System

LifeLink is a website that connects patients and hospitals with nearby registered blood donors when blood is needed urgently. A requester posts a blood request, the system finds available donors with a compatible blood group, and those donors are alerted. Contact details are shared only after a donor accepts.

Course project for SE1001 (ITSE), Fall 2026. Built from our Assignment 4 SRS and diagrams.

**Live site:** _add your GitHub Pages link here_ (for example `https://<username>.github.io/<repo-name>/`)

## How to run

Just open `index.html` in a browser. No install and no server are needed.
All data is stored in the browser's local storage, and demo data is added the first time the site opens.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Patient | patient@lifelink.pk | Patient@123 |
| Hospital staff (verified) | staff@cgh.pk | Staff@123 |
| Hospital staff (pending) | staff@alshifa.pk | Staff@123 |
| Donor (O-, Chiniot) | ali@lifelink.pk | Donor@123 |
| Admin | admin@lifelink.pk | Admin@123 |

Other donors: usman, ayesha, hamza, zainab, bilal, fatima, saad `@lifelink.pk` (all `Donor@123`).

## Features (from the SRS)

| SRS requirement | Where |
|---|---|
| FR-01 Authentication and access (UC-01) | `auth.js`, router role checks |
| FR-02 Blood request management (UC-02, 03, 04) | `requests.js` |
| FR-03 Donor profile, availability, history (UC-07, 12) | `donor.js` |
| FR-04 Donor matching, widen search (UC-05) | `matching.js` |
| FR-05 Request notification (UC-06) | `notification.js` |
| FR-06 Donor response (UC-08, 09) | `donor.js`, `responses.js` |
| FR-07 Contact sharing (UC-10) | `responses.js` |
| FR-08 Administration (UC-11) | `admin.js` |

Request statuses follow the State Diagram: Created, Searching, Donors Notified, Donor Accepted, Contact Shared, Closed, and Cancelled.

## Architecture: 3-tier client-side

- **Presentation tier:** `index.html`, `css/style.css`, `ui.js`, `router.js`, `views-*.js`
- **Logic tier:** `models.js`, `auth.js`, `requests.js`, `responses.js`, `donor.js`, `matching.js`, `notification.js`, `admin.js`
- **Data tier:** `storage.js` (browser local storage), `seed.js` (demo data), `config.js` (fixed values)

## Code map (for the Component and Class diagrams)

| File | Class diagram element |
|---|---|
| `models.js` | User, Donor, Patient, HospitalStaff, Admin, BloodRequest, Hospital, DonorResponse |
| `matching.js` | MatchingService |
| `notification.js` | Notification + the external Notification Service |
| `responses.js` | DonorResponse, ContactShare |
| `requests.js` | BloodRequest |

## Visual features and animations

- Animated blood-drop hero with a heartbeat (ECG) line, orbiting blood cells and pulse rings
- Count-up statistics and scroll-reveal animations (`animations.js, extras.js`)
- Blood group compatibility explorer (uses the same rule as the matching service)
- Request status pictures: donor-search radar (Searching), alert waves (Donors Notified), beating heart (Contact Shared), drawn tick (Closed)
- Animated progress line for the request status, and an eligibility ring for donors
- "Thank you, hero" blood-drop celebration when a donor accepts
- Floating "Urgent request" button for patients and hospital staff
- Dark / light theme toggle (remembered)
- Command palette (Ctrl/Cmd + K) for quick navigation
- Live particle hero, glass header, scroll progress bar, 3D tilt and ripple effects
- Coverage map of donors and hospitals by city, and an alert-reach map on each request
- Admin analytics: status donut, donors-by-blood-group bars, activity feed, user search
- Donor levels and achievement badges, notification bell, request filter chips
- Password strength meter, WhatsApp share link and copy button
- Rotating hero words, "Can I donate today?" eligibility check, and a stories carousel
- Live countdown to the target time on each open request
- Back-to-top button, keyboard shortcuts help (press ?), smooth page transitions
- Admin CSV export of users
- Animations switch off for users who prefer reduced motion

## Rules followed

- No inline `style=""`, no `<script>` with code in the HTML, no `onclick=""`.
  Buttons use `data-action`, forms use `data-form`, and one set of listeners in `router.js` handles them.
- Fully responsive (desktop and mobile).

## Demo switches

On the Admin page you can simulate an SMS service failure (NFR-10) and reset all demo data.
