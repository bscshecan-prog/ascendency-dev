

## Populate Sessions Page — Mock Data for Both Views

### Problem
The Sessions page currently shows "No sessions logged yet" when there are no real pairings/sessions in the database. Unlike the Pairings page which has `EXAMPLE_PAIRINGS` with mock data, Sessions has no fallback content.

### Approach
Add mock/example session data for both mentor and mentee views so the page looks populated. Follow the same pattern as Pairings page — show example data when no real pairings exist, and also show the partner name on each session card (currently missing).

### Changes to `src/pages/Sessions.tsx`

1. **Add mock pairings and sessions** — When `pairingData` is empty, populate state with example data:
   - **Mentor view**: 3 mock mentees (Amara Osei, Fatima Koné, Themba Nkosi — matching Pairings page), each with several session logs including notes and varying durations
   - **Mentee view**: 2 mock mentors with session histories

2. **Enrich session cards** — Each session card should show the partner name (who the session was with), not just date/duration/notes. Add a `partner_name` field to sessions by mapping `pairing_id` to partner names.

3. **Differentiate mentor vs mentee view**:
   - **Mentor view**: Sessions grouped or labeled by mentee name, showing a summary stat at the top (total sessions, total hours)
   - **Mentee view**: Sessions labeled by mentor name, same summary stats

4. **Add summary stats card** at the top showing total sessions logged, total hours, and number of active pairings

5. **Keep the "Log a Session" form** visible with mock pairings pre-populated (disabled for mock data, functional for real data)

### Files to Modify
- `src/pages/Sessions.tsx` — add mock data fallback, enrich session display with partner names, add summary stats

