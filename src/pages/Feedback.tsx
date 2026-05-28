import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Star, CheckCircle2 } from "lucide-react";

type Question = {
  id: string;
  question: string;
  question_type: "text" | "rating" | "single_select" | "multi_select";
  target_role: "mentor" | "mentee" | "both";
  sort_order: number;
  options?: string[];
  allow_other?: boolean;
};

const monthStartISO = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
};

const RatingInput = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        onClick={() => onChange(n)}
        className="p-1"
        aria-label={`${n} star${n > 1 ? "s" : ""}`}
      >
        <Star
          className={`h-7 w-7 transition-colors ${
            n <= value ? "fill-primary text-primary" : "text-muted-foreground/40"
          }`}
        />
      </button>
    ))}
  </div>
);

const Feedback = () => {
  const { user, roles, loading, profile } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [existing, setExisting] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  const role: "mentor" | "mentee" | null = roles.includes("mentor")
    ? "mentor"
    : roles.includes("mentee")
      ? "mentee"
      : null;

  const monthLabel = useMemo(
    () => new Date().toLocaleString(undefined, { month: "long", year: "numeric" }),
    [],
  );

  useEffect(() => {
    if (!user || !role) return;
    (async () => {
      const [qRes, rRes] = await Promise.all([
        supabase
          .from("feedback_questions" as any)
          .select("*")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("feedback_responses" as any)
          .select("*")
          .eq("user_id", user.id)
          .eq("period_month", monthStartISO())
          .maybeSingle(),
      ]);
      const qs = ((qRes.data as any[]) || [])
        .filter((q) => q.target_role === "both" || q.target_role === role)
        .map((q) => ({
          ...q,
          options: Array.isArray(q.options) ? q.options : [],
          allow_other: !!q.allow_other,
        })) as Question[];
      setQuestions(qs);
      if (rRes.data) {
        setExisting(rRes.data);
        setAnswers(((rRes.data as any).answers as Record<string, any>) || {});
      }
      setLoadingData(false);
    })();
  }, [user, role]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;
  if (!role) return <Navigate to="/dashboard" replace />;

  const submit = async () => {
    // Require at least one non-empty answer
    const hasAny = Object.values(answers).some((v) =>
      typeof v === "string"
        ? v.trim().length > 0
        : Array.isArray(v)
          ? v.length > 0
          : Boolean(v),
    );
    if (!hasAny) {
      toast.error("Please answer at least one question.");
      return;
    }
    setSaving(true);
    const payload = {
      user_id: user.id,
      role,
      period_month: monthStartISO(),
      answers,
    };
    const { error } = existing
      ? await supabase
          .from("feedback_responses" as any)
          .update({ answers })
          .eq("id", existing.id)
      : await supabase.from("feedback_responses" as any).insert(payload);
    setSaving(false);
    if (error) {
      toast.error("Could not save feedback.");
      return;
    }
    toast.success("Thank you for your feedback!");
    setExisting({ ...(existing || {}), ...payload });
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-accent">Monthly Feedback</h1>
          <p className="font-body text-muted-foreground mt-1">
            {monthLabel} · Your responses go directly to the Ascendency team.
          </p>
        </div>

        {existing && (
          <div className="rounded-md border border-primary/20 bg-crimson-light/40 p-4 flex gap-2 items-start">
            <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
            <p className="font-body text-sm">
              You've already submitted feedback for {monthLabel}. You can update your answers below.
            </p>
          </div>
        )}

        {loadingData ? (
          <p className="font-body text-muted-foreground">Loading questions...</p>
        ) : questions.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-8 text-center">
              <p className="font-body text-muted-foreground">
                No feedback questions are available right now. Please check back later.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {questions.map((q) => (
              <Card key={q.id} className="shadow-card">
                <CardHeader>
                  <CardTitle className="font-body text-base font-medium leading-snug">
                    {q.question}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <QuestionInput
                    q={q}
                    value={answers[q.id]}
                    onChange={(v) => setAnswers({ ...answers, [q.id]: v })}
                  />
                </CardContent>
              </Card>
            ))}
            <Button onClick={submit} disabled={saving} className="font-body w-full" size="lg">
              {saving ? "Saving..." : existing ? "Update feedback" : "Submit feedback"}
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Feedback;