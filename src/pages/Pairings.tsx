import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plus, Check, Target } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type PairingStatus = Database["public"]["Enums"]["pairing_status"];

interface PairingWithProfile {
  id: string;
  mentor_id: string;
  mentee_id: string;
  status: PairingStatus;
  matched_by: string | null;
  ai_match_score: number | null;
  ai_match_reason: string | null;
  partner_name: string;
  goals: Goal[];
  sessions: SessionLog[];
}

interface Goal {
  id: string;
  title: string;
  description: string | null;
  completed: boolean | null;
  target_date: string | null;
}

interface SessionLog {
  id: string;
  session_date: string;
  duration_minutes: number | null;
  notes: string | null;
}

const statusColors: Record<PairingStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  active: "bg-green-100 text-green-800",
  completed: "bg-blue-100 text-blue-800",
  cancelled: "bg-red-100 text-red-800",
};

const Pairings = () => {
  const { user, roles, loading } = useAuth();
  const [pairings, setPairings] = useState<PairingWithProfile[]>([]);
  const [newGoalTitle, setNewGoalTitle] = useState("");
  const [selectedPairing, setSelectedPairing] = useState<string | null>(null);

  const isMentor = roles.includes("mentor");

  useEffect(() => {
    if (!user) return;
    const fetchPairings = async () => {
      const col = isMentor ? "mentor_id" : "mentee_id";
      const { data: pairingData } = await supabase
        .from("pairings")
        .select("*")
        .eq(col, user.id)
        .order("created_at", { ascending: false });

      if (!pairingData?.length) return;

      const partnerIds = pairingData.map((p) =>
        isMentor ? p.mentee_id : p.mentor_id
      );
      const pairingIds = pairingData.map((p) => p.id);

      const [profiles, goals, sessions] = await Promise.all([
        supabase.from("profiles").select("user_id, full_name").in("user_id", partnerIds),
        supabase.from("goals").select("*").in("pairing_id", pairingIds).order("created_at", { ascending: false }),
        supabase.from("session_logs").select("*").in("pairing_id", pairingIds).order("session_date", { ascending: false }),
      ]);

      const profileMap = new Map(profiles.data?.map((p) => [p.user_id, p.full_name]) || []);

      setPairings(
        pairingData.map((p) => ({
          ...p,
          partner_name: profileMap.get(isMentor ? p.mentee_id : p.mentor_id) || "Unknown",
          goals: (goals.data || []).filter((g) => g.pairing_id === p.id),
          sessions: (sessions.data || []).filter((s) => s.pairing_id === p.id),
        }))
      );
    };
    fetchPairings();
  }, [user, roles]);

  const addGoal = async (pairingId: string) => {
    if (!newGoalTitle.trim()) return;
    const { error } = await supabase.from("goals").insert({
      pairing_id: pairingId,
      title: newGoalTitle.trim(),
    });
    if (error) toast.error("Failed to add goal.");
    else {
      toast.success("Goal added!");
      setNewGoalTitle("");
      // Refresh
      setPairings((prev) =>
        prev.map((p) =>
          p.id === pairingId
            ? { ...p, goals: [{ id: crypto.randomUUID(), title: newGoalTitle.trim(), description: null, completed: false, target_date: null }, ...p.goals] }
            : p
        )
      );
    }
  };

  const toggleGoal = async (goalId: string, completed: boolean) => {
    await supabase.from("goals").update({ completed: !completed, completed_at: !completed ? new Date().toISOString() : null }).eq("id", goalId);
    setPairings((prev) =>
      prev.map((p) => ({
        ...p,
        goals: p.goals.map((g) => (g.id === goalId ? { ...g, completed: !completed } : g)),
      }))
    );
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">My Pairings</h1>

        {pairings.length === 0 ? (
          <Card className="shadow-card">
            <CardContent className="p-12 text-center">
              <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="font-body text-muted-foreground">
                No pairings yet. {!isMentor && "Visit Explore to request a mentor."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {pairings.map((p) => (
              <Card key={p.id} className="shadow-card">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-body text-lg">
                      {isMentor ? "Mentee" : "Mentor"}: {p.partner_name}
                    </CardTitle>
                    <Badge className={`font-body ${statusColors[p.status]}`}>
                      {p.status}
                    </Badge>
                  </div>
                  {p.ai_match_reason && (
                    <p className="font-body text-sm text-muted-foreground mt-1">
                      AI Match ({p.ai_match_score}%): {p.ai_match_reason}
                    </p>
                  )}
                </CardHeader>
                <CardContent>
                  {p.status === "active" && (
                    <Tabs defaultValue="goals">
                      <TabsList className="font-body">
                        <TabsTrigger value="goals">Goals ({p.goals.length})</TabsTrigger>
                        <TabsTrigger value="sessions">Sessions ({p.sessions.length})</TabsTrigger>
                      </TabsList>
                      <TabsContent value="goals" className="space-y-3 mt-4">
                        <div className="flex gap-2">
                          <Input
                            placeholder="Add a new goal..."
                            value={selectedPairing === p.id ? newGoalTitle : ""}
                            onFocus={() => setSelectedPairing(p.id)}
                            onChange={(e) => { setSelectedPairing(p.id); setNewGoalTitle(e.target.value); }}
                            onKeyDown={(e) => e.key === "Enter" && addGoal(p.id)}
                            className="font-body"
                          />
                          <Button size="icon" onClick={() => addGoal(p.id)}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                        {p.goals.map((g) => (
                          <div key={g.id} className="flex items-center gap-3 p-3 rounded-md bg-muted">
                            <button onClick={() => toggleGoal(g.id, !!g.completed)}>
                              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${g.completed ? "bg-primary border-primary" : "border-border"}`}>
                                {g.completed && <Check className="h-3 w-3 text-primary-foreground" />}
                              </div>
                            </button>
                            <span className={`font-body text-sm ${g.completed ? "line-through text-muted-foreground" : ""}`}>
                              {g.title}
                            </span>
                          </div>
                        ))}
                      </TabsContent>
                      <TabsContent value="sessions" className="space-y-3 mt-4">
                        {p.sessions.map((s) => (
                          <div key={s.id} className="p-3 rounded-md bg-muted">
                            <div className="flex justify-between font-body text-sm">
                              <span className="font-medium">{new Date(s.session_date).toLocaleDateString()}</span>
                              {s.duration_minutes && <span className="text-muted-foreground">{s.duration_minutes} min</span>}
                            </div>
                            {s.notes && <p className="font-body text-sm text-muted-foreground mt-1">{s.notes}</p>}
                          </div>
                        ))}
                        {p.sessions.length === 0 && (
                          <p className="font-body text-sm text-muted-foreground text-center py-4">No sessions logged yet.</p>
                        )}
                      </TabsContent>
                    </Tabs>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Pairings;
