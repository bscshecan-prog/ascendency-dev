

# Add Meeting Links to Booking Confirmations

## Problem
When a session is booked, confirmation emails contain no video call link. Mentors and mentees must coordinate separately to set up a meeting.

## Recommended Approach: Mentor-Configured Meeting Link

Full Google Meet API integration requires Google OAuth, token storage, and Calendar API calls — significant complexity. A simpler, effective approach: let mentors set a default meeting link (Google Meet, Zoom, etc.) in their settings, and auto-include it in every booking confirmation email.

## Steps

### 1. Database Migration
- Add a `meeting_link TEXT` column to `mentor_details` table (nullable, default null)

### 2. Mentor Settings UI
- Add a "Meeting Link" input field in the existing `MentorBookingSettings` component
- Placeholder text: "https://meet.google.com/xxx-xxxx-xxx"
- Save to / load from `mentor_details.meeting_link`

### 3. Booking Flow Update
- In `BookingCalendarDialog.tsx`, after creating a booking, fetch the mentor's `meeting_link` from `mentor_details`
- Pass `meetingLink` into the transactional email template data for both confirmation emails

### 4. Email Template Updates
- Update `booking-confirmation-mentor.tsx` and `booking-confirmation-booker.tsx` to accept an optional `meetingLink` prop
- If present, render a clickable "Join Meeting" link in the email body
- Update `booking-reminder-booker.tsx` and `booking-reminder-mentor.tsx` similarly

### 5. Deploy
- Deploy updated edge functions (`send-transactional-email` and related)

## Technical Details
- No external API keys or OAuth required
- Mentors control their own link (can use Google Meet, Zoom, Teams, etc.)
- Link is optional — emails gracefully omit the section if no link is set
- Future enhancement: full Google Calendar API integration for auto-generated unique Meet links per session

