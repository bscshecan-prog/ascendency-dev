

## Booking Flow — Activated Mentees Skip Payment

### Problem
When an activated mentee (has a redeemed access code) clicks "Book One-Off Session" on a mentor's profile, they're shown the PaywallDialog with pricing/subscription options. Their access code already covers this — they should see a simple booking popup instead (same as mentor-to-mentor booking).

### Current Flow
1. Mentee clicks "Book One-Off Session" → `handleBookSession()` in Profile.tsx
2. If not activated → shows LockedFeaturePrompt (correct)
3. If activated → opens PaywallDialog with payment options (incorrect — should skip payment)

### Plan

**1. Create a SessionBookingDialog component**

New file: `src/components/SessionBookingDialog.tsx`

A simple dialog matching the mentor-to-mentor booking experience:
- Select date and time
- Add optional notes
- Confirm button that creates a session log or booking record
- No pricing, no payment, no card input

**2. Update Profile.tsx booking logic**

Modify `handleBookSession()`:
- If current user is a **mentor** viewing another mentor → show SessionBookingDialog (as now, but currently it shows PaywallDialog — this is also a bug to fix)
- If current user is an **activated mentee** → show SessionBookingDialog (skip payment)
- If current user is a **non-activated mentee** → show LockedFeaturePrompt (existing behaviour, correct)
- If current user is a **non-subscribed mentee without code** → booking not accessible (existing behaviour)

**3. Server-side validation**

The session booking confirmation should verify activation server-side before inserting the record. Two approaches, using the simpler one:
- In the SessionBookingDialog, before inserting into `session_logs`, query `discount_codes` to confirm the current user has a redeemed code (or check if user is a mentor). This uses existing RLS — the `discount_codes` table allows authenticated SELECT, so the check works.
- This prevents UI manipulation from bypassing the activation requirement.

### Technical Details

- **SessionBookingDialog** will accept `mentorId`, `mentorName`, `open`, `onOpenChange` props
- On confirm, it inserts into `session_logs` table (requires a pairing or we create a lightweight booking — since one-off sessions may not have a pairing, we'll need to handle this)
- Since `session_logs` requires a `pairing_id`, and one-off sessions don't have pairings, we'll create the pairing record with status `"active"` on booking confirmation, or show a toast confirmation as a mock booking (matching current mentor-to-mentor behaviour which also just shows PaywallDialog currently)
- For now, the booking dialog will show a confirmation toast (consistent with the current mock payment system) and the actual session/payment infrastructure can be built later

### Files to Create
- `src/components/SessionBookingDialog.tsx`

### Files to Modify
- `src/pages/Profile.tsx` — update `handleBookSession` logic to route activated mentees and mentors to SessionBookingDialog instead of PaywallDialog

