import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const monthStart = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
};

const MonthlyFeedbackCard = () => {
  const { user, roles } = useAuth();
  const [done, setDone] = useState<boolean | null>(null);

  const role: "mentor" | "mentee" | null = roles.includes("mentor")
    ? "mentor"
    : roles.includes("mentee")
      ? "mentee"
      : null;

  useEffect(() => {
    if (!user || !role) return;
    (async () => {
      const { data } = await supabase
        .from("feedback_responses" as any)
        .select("id")
        .eq("user_id", user.id)
        .eq("period_month", monthStart())
        .maybeSingle();
      setDone(!!data);
    })();
  }, [user, role]);

  if (!user || !role || done !== false) return null;

  const monthLabel = new Date().toLocaleString(undefined, { month: "long", year: "numeric" });

  return (
    <Card className="shadow-card border-accent/20 bg-gradient-to-br from-card to-muted/30">
      <CardContent className="p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between">
        <div className="flex gap-3 items-start">
          <div className="shrink-0 h-10 w-10 rounded-md bg-accent/10 flex items-center justify-center">
            <ClipboardList className="h-5 w-5 text-accent" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-accent">
              {monthLabel} feedback
            </h3>
            <p className="font-body text-sm text-muted-foreground mt-1">
              Help us improve Ascendency — share your thoughts on this month.
            </p>
          </div>
        </div>
        <Button asChild className="font-body shrink-0">
          <Link to="/dashboard/feedback">Give feedback</Link>
        </Button>
      </CardContent>
    </Card>
  );
};

export default MonthlyFeedbackCard;