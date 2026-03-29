import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Calendar, Clock, Users, BarChart3 } from "lucide-react";

interface PairingOption {
  id: string;
  partner_name: string;
}

interface SessionEntry {
  id: string;
  pairing_id: string;
  logged_by: string;
  session_date: string;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
  partner_name?: string;
}

const MOCK_MENTOR_PAIRINGS: PairingOption[] = [
  { id: "mock-p1", partner_name: "Amara Osei" },
  { id: "mock-p2", partner_name: "Fatima Koné" },
  { id: "mock-p3", partner_name: "Themba Nkosi" },
];

const MOCK_MENTEE_PAIRINGS: PairingOption[] = [
  { id: "mock-p4", partner_name: "Dr. Nkechi Adeyemi" },
  { id: "mock-p5", partner_name: "Sipho Mthembu" },
];

const MOCK_MENTOR_SESSIONS: SessionEntry[] = [
  { id: "ms-1", pairing_id: "mock-p1", logged_by: "mock", session_date: "2025-03-20", duration_minutes: 45, notes: "Reviewed career goals and set a 90-day action plan. Amara is making great progress on her portfolio.", created_at: "2025-03-20T10:00:00Z", partner_name: "Amara Osei" },
  { id: "ms-2", pairing_id: "mock-p1", logged_by: "mock", session_date: "2025-03-06", duration_minutes: 30, notes: "Discussed interview preparation strategies and practiced common questions.", created_at: "2025-03-06T10:00:00Z", partner_name: "Amara Osei" },
  { id: "ms-3", pairing_id: "mock-p2", logged_by: "mock", session_date: "2025-03-18", duration_minutes: 60, notes: "Deep dive into UX research methods. Fatima shared her user interview findings.", created_at: "2025-03-18T10:00:00Z", partner_name: "Fatima Koné" },
  { id: "ms-4", pairing_id: "mock-p2", logged_by: "mock", session_date: "2025-03-04", duration_minutes: 45, notes: "Reviewed Fatima's design portfolio and provided feedback on case study structure.", created_at: "2025-03-04T10:00:00Z", partner_name: "Fatima Koné" },
  { id: "ms-5", pairing_id: "mock-p3", logged_by: "mock", session_date: "2025-03-15", duration_minutes: 30, notes: "Introductory session — discussed Themba's goals in product management.", created_at: "2025-03-15T10:00:00Z", partner_name: "Themba Nkosi" },
  { id: "ms-6", pairing_id: "mock-p1", logged_by: "mock", session_date: "2025-02-20", duration_minutes: 50, notes: "Worked through a product strategy case study together.", created_at: "2025-02-20T10:00:00Z", partner_name: "Amara Osei" },
];

const MOCK_MENTEE_SESSIONS: SessionEntry[] = [
  { id: "ms-7", pairing_id: "mock-p4", logged_by: "mock", session_date: "2025-03-22", duration_minutes: 60, notes: "Dr. Adeyemi walked me through systems thinking frameworks for leadership.", created_at: "2025-03-22T10:00:00Z", partner_name: "Dr. Nkechi Adeyemi" },
  { id: "ms-8", pairing_id: "mock-p4", logged_by: "mock", session_date: "2025-03-08", duration_minutes: 45, notes: "Career mapping exercise — identified key skills to develop over the next quarter.", created_at: "2025-03-08T10:00:00Z", partner_name: "Dr. Nkechi Adeyemi" },
  { id: "ms-9", pairing_id: "mock-p5", logged_by: "mock", session_date: "2025-03-19", duration_minutes: 30, notes: "Sipho shared insights on navigating corporate culture as a young professional.", created_at: "2025-03-19T10:00:00Z", partner_name: "Sipho Mthembu" },
  { id: "ms-10", pairing_id: "mock-p4", logged_by: "mock", session_date: "2025-02-25", duration_minutes: 55, notes: "Reviewed my project proposal and got actionable feedback on stakeholder management.", created_at: "2025-02-25T10:00:00Z", partner_name: "Dr. Nkechi Adeyemi" },
  { id: "ms-11", pairing_id: "mock-p5", logged_by: "mock", session_date: "2025-03-01", duration_minutes: 40, notes: "First session with Sipho — set expectations and discussed mentorship goals.", created_at: "2025-03-01T10:00:00Z", partner_name: "Sipho Mthembu" },
];

const Sessions = () => {
  const { user, roles, loading } = useAuth();
  const [pairings, setPairings] = useState<PairingOption[]>([]);
  const [sessions, setSessions] = useState<SessionEntry[]>([]);
  const [selectedPairing, setSelectedPairing] = useState("");
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split("T")[0]);
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [usingMockData, setUsingMockData] = useState(false);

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

        const pairingOptions = pairingData.map((p) => ({
          id: p.id,
          partner_name: profileMap.get(isMentor ? p.mentee_id : p.mentor_id) || "Unknown",
        }));
        setPairings(pairingOptions);

        const pairingNameMap = new Map(pairingOptions.map((p) => [p.id, p.partner_name]));
        const pairingIds = pairingData.map((p) => p.id);
        const { data: sessionData } = await supabase
          .from("session_logs")
          .select("*")
          .in("pairing_id", pairingIds)
          .order("session_date", { ascending: false });

        setSessions(
          (sessionData || []).map((s) => ({
            ...s,
            partner_name: pairingNameMap.get(s.pairing_id) || "Unknown",
          }))
        );
        setUsingMockData(false);
      } else {
        // Use mock data
        const mockPairings = isMentor ? MOCK_MENTOR_PAIRINGS : MOCK_MENTEE_PAIRINGS;
        const mockSessions = isMentor ? MOCK_MENTOR_SESSIONS : MOCK_MENTEE_SESSIONS;
        setPairings(mockPairings);
        setSessions(mockSessions);
        setUsingMockData(true);
      }
    };
    fetchData();
  }, [user, roles]);

  const stats = useMemo(() => {
    const totalSessions = sessions.length;
    const totalMinutes = sessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
    const totalHours = Math.round((totalMinutes / 60) * 10) / 10;
    const activePairings = pairings.length;
    return { totalSessions, totalHours, activePairings };
  }, [sessions, pairings]);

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
      const partnerName = pairings.find((p) => p.id === selectedPairing)?.partner_name || "Unknown";
      toast.success("Session logged!");
      setSessions((prev) => [{
        id: crypto.randomUUID(),
        pairing_id: selectedPairing,
        logged_by: user.id,
        session_date: sessionDate,
        duration_minutes: duration ? parseInt(duration) : null,
        notes,
        created_at: new Date().toISOString(),
        partner_name: partnerName,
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

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <BarChart3 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-body text-2xl font-bold">{stats.totalSessions}</p>
                <p className="font-body text-xs text-muted-foreground">Total Sessions</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-body text-2xl font-bold">{stats.totalHours}</p>
                <p className="font-body text-xs text-muted-foreground">Total Hours</p>
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-body text-2xl font-bold">{stats.activePairings}</p>
                <p className="font-body text-xs text-muted-foreground">Active Pairings</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Log a Session Form */}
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
                disabled={usingMockData}
              >
                <option value="">Select {isMentor ? "mentee" : "mentor"}...</option>
                {pairings.map((p) => (
                  <option key={p.id} value={p.id}>{p.partner_name}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <Input type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} className="font-body" disabled={usingMockData} />
                <Input type="number" placeholder="Duration (min)" value={duration} onChange={(e) => setDuration(e.target.value)} className="font-body" disabled={usingMockData} />
              </div>
              <Input placeholder="Session notes..." value={notes} onChange={(e) => setNotes(e.target.value)} className="font-body" disabled={usingMockData} />
              <Button onClick={logSession} className="font-body" disabled={usingMockData}>
                <Plus className="h-4 w-4 mr-2" /> Log Session
              </Button>
              {usingMockData && (
                <p className="font-body text-xs text-muted-foreground">
                  This is example data. Get paired with a {isMentor ? "mentee" : "mentor"} to start logging sessions.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Session List */}
        <div className="space-y-3">
          {sessions.map((s) => (
            <Card key={s.id} className="shadow-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-primary" />
                    <div>
                      <span className="font-body text-sm font-medium">
                        {new Date(s.session_date).toLocaleDateString()}
                      </span>
                      {s.partner_name && (
                        <span className="font-body text-xs text-muted-foreground ml-2">
                          with {s.partner_name}
                        </span>
                      )}
                    </div>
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
