import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Calendar } from "lucide-react";

interface PairingOption {
  id: string;
  partner_name: string;
}

const Sessions = () => {
  const { user, roles, loading } = useAuth();
  const [pairings, setPairings] = useState<PairingOption[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedPairing, setSelectedPairing] = useState("");
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");

  const isMentor = roles.includes("mentor");

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const col = isMentor ? "mentor_id" : "mentee_id";
      const { data: pairingData } = await supabase
        .from("pairings")
        .select("*")
        .eq(col, user.id)
        .eq("status", "active");

      if (pairingData?.length) {
        const partnerIds = pairingData.map((p) => isMentor ? p.mentee_id : p.mentor_id);
        const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", partnerIds);
        const profileMap = new Map(profiles?.map((p) => [p.user_id, p.full_name]) || []);

        setPairings(pairingData.map((p) => ({
          id: p.id,
          partner_name: profileMap.get(isMentor ? p.mentee_id : p.mentor_id) || "Unknown",
        })));

        const pairingIds = pairingData.map((p) => p.id);
        const { data: sessionData } = await supabase
          .from("session_logs")
          .select("*")
          .in("pairing_id", pairingIds)
          .order("session_date", { ascending: false });
        setSessions(sessionData || []);
      }
    };
    fetchData();
  }, [user, roles]);

  const logSession = async () => {
    if (!selectedPairing || !user) return;
    const { error } = await supabase.from("session_logs").insert({
      pairing_id: selectedPairing,
      logged_by: user.id,
      session_date: sessionDate,
      duration_minutes: duration ? parseInt(duration) : null,
      notes: notes || null,
    });
    if (error) toast.error("Failed to log session.");
    else {
      toast.success("Session logged!");
      setSessions((prev) => [{
        id: crypto.randomUUID(),
        pairing_id: selectedPairing,
        logged_by: user.id,
        session_date: sessionDate,
        duration_minutes: duration ? parseInt(duration) : null,
        notes,
        created_at: new Date().toISOString(),
      }, ...prev]);
      setNotes("");
      setDuration("");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold">Session Logs</h1>

        {pairings.length > 0 && (
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-body text-base">Log a Session</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <select
                value={selectedPairing}
                onChange={(e) => setSelectedPairing(e.target.value)}
                className="w-full border border-input rounded-md px-3 py-2 font-body text-sm bg-background"
              >
                <option value="">Select pairing...</option>
                {pairings.map((p) => (
                  <option key={p.id} value={p.id}>{p.partner_name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <Input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="font-body" />
                <Input type="number" placeholder="Duration (min)" value={duration} onChange={(e) => setDuration(e.target.value)} className="font-body" />
              </div>
              <Input placeholder="Session notes..." value={notes} onChange={(e) => setNotes(e.target.value)} className="font-body" />
              <Button onClick={logSession} className="font-body">
                <Plus className="h-4 w-4 mr-2" /> Log Session
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          {sessions.map((s) => (
            <Card key={s.id} className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span className="font-body text-sm font-medium">
                      {new Date(s.session_date).toLocaleDateString()}
                    </span>
                  </div>
                  {s.duration_minutes && (
                    <span className="font-body text-sm text-muted-foreground">{s.duration_minutes} min</span>
                  )}
                </div>
                {s.notes && <p className="font-body text-sm text-muted-foreground mt-2">{s.notes}</p>}
              </CardContent>
            </Card>
          ))}
          {sessions.length === 0 && (
            <p className="font-body text-muted-foreground text-center py-8">No sessions logged yet.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Sessions;
