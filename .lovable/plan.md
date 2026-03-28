

## Mock Profile Clickability — Plan

### Problem
1. Mock cards on Explore show "Sample profile" instead of "View Profile →"
2. Clicking mock cards does nothing (`!u.isMock` guard blocks navigation)
3. Mock user IDs in Explore (`mock-1` through `mock-8`) don't match the IDs in Profile.tsx's `mockUsers` array (`1` through `8`), so even if navigation worked, profiles wouldn't load

### Changes

**1. `src/pages/Explore.tsx`**
- Change the `UserCard` to always show "View Profile →" (remove the `isMock` conditional on line 74)
- Allow navigation for mock profiles — remove the `!u.isMock` guard on line 40, so all cards navigate to `/dashboard/profile/{user_id}`

**2. `src/pages/Profile.tsx`**
- Update the `mockUsers` array IDs to match the Explore page: change `"1"` → `"mock-1"`, `"2"` → `"mock-2"`, etc. through `"mock-8"`
- This ensures clicking a mock card from Explore correctly resolves to the mock profile data in Profile.tsx
- The existing mock profile rendering already uses the same full profile card layout as real profiles, so no further changes needed there

### Result
Mock profiles will look and behave identically to real profiles on the Explore page — same "View Profile →" link, clickable, and opening a full profile view with the same card format as real users. The only difference is mock profiles use static data instead of database data.

