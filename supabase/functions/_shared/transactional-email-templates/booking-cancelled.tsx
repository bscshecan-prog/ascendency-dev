/**
 * Purpose: Email template for booking cancellation notifications
 * Triggered by: cancel booking flow
 */
export const bookingCancelledTemplate = (data: {
  recipientName: string;
  otherPartyName: string;
  date: string;
  time: string;
  timezone: string;
}) => ({
  subject: `Session cancelled – ${data.date} at ${data.time}`,
  html: `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h2 style="color: #1a1a1a; margin-bottom: 16px;">Session Cancelled</h2>
      <p style="color: #555; font-size: 15px;">Hi ${data.recipientName},</p>
      <p style="color: #555; font-size: 15px;">A mentorship session has been cancelled.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr><td style="padding: 8px 12px; color: #888; font-size: 14px;">Other party</td><td style="padding: 8px 12px; font-size: 14px; font-weight: 600;">${data.otherPartyName}</td></tr>
        <tr><td style="padding: 8px 12px; color: #888; font-size: 14px;">Date</td><td style="padding: 8px 12px; font-size: 14px; font-weight: 600;">${data.date}</td></tr>
        <tr><td style="padding: 8px 12px; color: #888; font-size: 14px;">Time</td><td style="padding: 8px 12px; font-size: 14px; font-weight: 600;">${data.time} (${data.timezone})</td></tr>
      </table>
      <p style="color: #555; font-size: 15px;">Feel free to rebook at a time that works for you.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
      <p style="color: #999; font-size: 12px;">This is an automated message from BSC Ascendency. You can reply to this email for support.</p>
    </div>
  `,
});
