import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, Clock, Globe } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";
import { useNavigate } from "react-router-dom";

const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

function utcTimeToLocal(dateStr: string, utcTime: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min] = utcTime.split(":").map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d, h, min));
  return utcDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: userTimezone });
}

interface UpcomingSessionsProps {
  userId: string;
}

interface BookingWithProfile {
  id: string;
  mentor_id: string;
  booker_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  notes: string | null;
  timezone: string | null;
  partner_name: string;
  partner_avatar: string | null;
}

const UpcomingSessions = ({ userId }: UpcomingSessionsProps) => {
  const [bookings, setBookings] = useState<BookingWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUpcoming = async () => {
      const today = format(new Date(), "yyyy-MM-dd");
      const { data } = await supabase
        .from("bookings")
        .select("*")
        .eq("status", "confirmed")
        .gte("booking_date", today)
        .order("booking_date", { ascending: true })
        .limit(5);

      if (data?.length) {
        const userIds = new Set<string>();
        data.forEach((b: any) => { userIds.add(b.mentor_id); userIds.add(b.booker_id); });
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, avatar_url")
          .in("user_id", Array.from(userIds));
        const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);

        setBookings(data.map((b: any) => {
          const isBooker = b.booker_id === userId;
          const partnerId = isBooker ? b.mentor_id : b.booker_id;
          const partner = profileMap.get(partnerId);
          return {
            ...b,
            partner_name: partner?.full_name || "Unknown",
            partner_avatar: partner?.avatar_url || null,
          };
        }));
      }
      setLoading(false);
    };
    fetchUpcoming();
  }, [userId]);

  if (loading) return null;
  if (bookings.length === 0) return null;

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="font-body text-base flex items-center gap-2">
            <CalendarClock className="h-5 w-5 text-primary" />
            Upcoming Sessions
          </CardTitle>
          <button
            onClick={() => navigate("/dashboard/sessions")}
            className="font-body text-xs text-primary hover:underline"
          >
            View all
          </button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        {bookings.map(b => {
          const isToday = b.booking_date === format(new Date(), "yyyy-MM-dd");
          const tomorrow = new Date();
          tomorrow.setDate(tomorrow.getDate() + 1);
          const isTomorrow = b.booking_date === format(tomorrow, "yyyy-MM-dd");

          return (
            <div key={b.id} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
              <Avatar className="h-9 w-9">
                <AvatarImage src={b.partner_avatar || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                  {b.partner_name?.[0]?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-body text-sm font-medium truncate">{b.partner_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-body text-xs text-muted-foreground">
                    {format(parseISO(b.booking_date), "EEE, MMM d")}
                  </span>
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <span className="font-body text-xs text-muted-foreground">
                    {utcTimeToLocal(b.booking_date, b.start_time.slice(0, 5))}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                {isToday && (
                  <Badge className="font-body text-[10px] bg-primary text-primary-foreground">Today</Badge>
                )}
                {isTomorrow && (
                  <Badge variant="secondary" className="font-body text-[10px]">Tomorrow</Badge>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default UpcomingSessions;
