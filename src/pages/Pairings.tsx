import { useAuth } from "@/hooks/useAuth";
import { Navigate, Link, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Plus, Check, Target, Calendar, User } from "lucide-react";
import { COURSES, ACCENT_COLORS } from "@/lib/courseData";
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
  created_at: string;
  partner_name: string;
  partner_bio: string | null;
  goals: Goal[];
  sessions: SessionLog[];
  courseProgress: Record<string, string[]>;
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

// Example pairings for mentors when no real data exists
const EXAMPLE_PAIRINGS: PairingWithProfile[] = [
  {
    id: "example-1",
    mentor_id: "",
    mentee_id: "example-mentee-1",
    status: "active",
    matched_by: null,
    ai_match_score: null,
    ai_match_reason: null,
    created_at: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString(),
    partner_name: "Amara Osei",
    partner_bio: "Business & Entrepreneurship",
    goals: [],
    sessions: Array.from({ length: 6 }, (_, i) => ({
      id: `ex-s-${i}`,
      session_date: new Date(Date.now() - i * 14 * 24 * 60 * 60 * 1000).toISOString(),
      duration_minutes: 45,
      notes: null,
    })),
    courseProgress: {
      "professional-networking": ["pn-1", "pn-2", "pn-3", "pn-4"],
      "career-clarity": [],
    },
  },
  {
    id: "example-2",
    mentor_id: "",
    mentee_id: "example-mentee-2",
    status: "active",
    matched_by: null,
    ai_match_score: null,
    ai_match_reason: null,
    created_at: new Date(Date.now() - 150 * 24 * 60 * 60 * 1000).toISOString(),
    partner_name: "Fatima Koné",
    partner_bio: "Finance & Accounting",
    goals: [],
    sessions: Array.from({ length: 11 }, (_, i) => ({
      id: `ex-s2-${i}`,
      session_date: new Date(Date.now() - i * 14 * 24 * 60 * 60 * 1000).toISOString(),
      duration_minutes: 60,
      notes: null,
    })),
    courseProgress: {
      "professional-networking": ["pn-1", "pn-2", "pn-3", "pn-4", "pn-5"],
      "career-clarity": ["cc-1"],
    },
  },
  {
    id: "example-3",
    mentor_id: "",
    mentee_id: "example-mentee-3",
    status: "active",
    matched_by: null,
    ai_match_score: null,
    ai_match_reason: null,
    created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    partner_name: "Themba Nkosi",
    partner_bio: "Technology",
    goals: [],
    sessions: Array.from({ length: 2 }, (_, i) => ({
      id: `ex-s3-${i}`,
      session_date: new Date(Date.now() - i * 14 * 24 * 60 * 60 * 1000).toISOString(),
      duration_minutes: 30,
      notes: null,
    })),
    courseProgress: {
      "professional-networking": ["pn-1", "pn-2"],
    },
  },
];

function getTimeSince(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const months = Math.floor(diff / (30 * 24 * 60 * 60 * 1000));
  if (months < 1) return "< 1 month";
  return `${months} month${months > 1 ? "s" : ""}`;
}

const MenteeCourseProgress = ({ courseProgress }: { courseProgress: Record<string, string[]> }) => {
  const sharedCourses = COURSES.filter((c) => !c.mentorOnly);

  return (
    <div className="space-y-2">
      <p className="font-body text-xs sora-semibold text-muted-foreground uppercase tracking-wider">Course Progress</p>
      {sharedCourses.map((course) => {
        const completed = courseProgress[course.id] || [];
        const progress = Math.round((completed.length / course.modules.length) * 100);
        const colors = ACCENT_COLORS[course.accent];

        return (
          <div key={course.id} className="flex items-center gap-3">
            <span className="font-body text-xs text-foreground/80 w-28 truncate" title={course.title}>
              {course.title.split(" ")[0]}
            </span>
            <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${colors.bar}`} style={{ width: `${progress}%` }} />
            </div>
            <span className="font-body text-xs sora-semibold w-8 text-right">{progress}%</span>
          </div>
        );
      })}
    </div>
  );
};

const MentorPairingCard = ({ pairing, isNew }: { pairing: PairingWithProfile; isNew: boolean }) => {
  const navigate = useNavigate();

  const handleNameClick = () => {
    navigate(`/dashboard/messages?to=${pairing.mentee_id}`);
  };

  return (
    <Card className="shadow-card">
      <CardContent className="p-5 space-y-4">
        {/* Header - Avatar, Name, Status */}
        <div className="flex items-start gap-4">
          <button
            onClick={handleNameClick}
            className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-body text-lg sora-semibold shrink-0 hover:opacity-80 transition-opacity cursor-pointer"
          >
            {pairing.partner_name[0]?.toUpperCase()}
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <button onClick={handleNameClick} className="font-body text-base sora-semibold truncate hover:text-primary transition-colors cursor-pointer text-left">
                {pairing.partner_name}
              </button>
              {isNew && (
                <Badge className="bg-purple-100 text-purple-800 font-body text-[10px]">New</Badge>
              )}
              <Badge className={`font-body text-[10px] ${statusColors[pairing.status]}`}>
                {pairing.status}
              </Badge>
            </div>
            {pairing.partner_bio && (
              <p className="font-body text-xs text-muted-foreground mt-0.5">{pairing.partner_bio}</p>
            )}
            <p className="font-body text-xs text-muted-foreground">
              Paired {getTimeSince(pairing.created_at)} ago
            </p>
          </div>
        </div>

        {/* Stat tiles */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-lg bg-muted text-center">
            <p className="font-body text-xl sora-bold text-foreground">{pairing.sessions.length}</p>
            <p className="font-body text-[10px] text-muted-foreground">Sessions completed</p>
          </div>
          <div className="p-3 rounded-lg bg-muted text-center">
            <p className="font-body text-sm sora-semibold text-foreground">
              {pairing.sessions.length > 0
                ? new Date(
                    new Date(pairing.sessions[0].session_date).getTime() + 14 * 24 * 60 * 60 * 1000
                  ).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
                : "—"}
            </p>
            <p className="font-body text-[10px] text-muted-foreground">Next session</p>
          </div>
        </div>

        {/* Course progress */}
        <MenteeCourseProgress courseProgress={pairing.courseProgress} />

        {/* View profile button */}
        {!pairing.id.startsWith("example") && (
          <Link to={`/dashboard/profile/${pairing.mentee_id}`}>
            <Button variant="outline" size="sm" className="w-full font-body">
              <User className="h-3.5 w-3.5 mr-2" />
              View full profile
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
};

const MenteeGoalsSection = ({
  pairing,
  newGoalTitle,
  selectedPairing,
  setSelectedPairing,
  setNewGoalTitle,
  addGoal,
  toggleGoal,
}: {
  pairing: PairingWithProfile;
  newGoalTitle: string;
  selectedPairing: string | null;
  setSelectedPairing: (id: string) => void;
  setNewGoalTitle: (v: string) => void;
  addGoal: (id: string) => void;
  toggleGoal: (goalId: string, completed: boolean) => void;
}) => (
  <Card className="shadow-card">
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <CardTitle className="font-body text-lg">
          Mentor: {pairing.partner_name}
        </CardTitle>
        <Badge className={`font-body ${statusColors[pairing.status]}`}>
          {pairing.status}
        </Badge>
      </div>
      {pairing.ai_match_reason && (
        <p className="font-body text-sm text-muted-foreground mt-1">
          AI Match ({pairing.ai_match_score}%): {pairing.ai_match_reason}
        </p>
      )}
    </CardHeader>
    <CardContent>
      {pairing.status === "active" && (
        <Tabs defaultValue="goals">
          <TabsList className="font-body">
            <TabsTrigger value="goals">Goals ({pairing.goals.length})</TabsTrigger>
            <TabsTrigger value="sessions">Sessions ({pairing.sessions.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="goals" className="space-y-3 mt-4">
            <div className="flex gap-2">
              <Input
                placeholder="Add a new goal..."
                value={selectedPairing === pairing.id ? newGoalTitle : ""}
                onFocus={() => setSelectedPairing(pairing.id)}
                onChange={(e) => { setSelectedPairing(pairing.id); setNewGoalTitle(e.target.value); }}
                onKeyDown={(e) => e.key === "Enter" && addGoal(pairing.id)}
                className="font-body"
              />
              <Button size="icon" onClick={() => addGoal(pairing.id)}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {pairing.goals.map((g) => (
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
            {pairing.sessions.map((s) => (
              <div key={s.id} className="p-3 rounded-md bg-muted">
                <div className="flex justify-between font-body text-sm">
                  <span className="font-medium">{new Date(s.session_date).toLocaleDateString()}</span>
                  {s.duration_minutes && <span className="text-muted-foreground">{s.duration_minutes} min</span>}
                </div>
                {s.notes && <p className="font-body text-sm text-muted-foreground mt-1">{s.notes}</p>}
              </div>
            ))}
            {pairing.sessions.length === 0 && (
              <p className="font-body text-sm text-muted-foreground text-center py-4">No sessions logged yet.</p>
            )}
          </TabsContent>
        </Tabs>
      )}
    </CardContent>
  </Card>
);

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

      if (!pairingData?.length) {
        // For mentors, show example pairings
        if (isMentor) {
          setPairings(EXAMPLE_PAIRINGS);
        }
        return;
      }

      const partnerIds = pairingData.map((p) => isMentor ? p.mentee_id : p.mentor_id);
      const pairingIds = pairingData.map((p) => p.id);

      const [profiles, goals, sessions] = await Promise.all([
        supabase.from("profiles").select("user_id, full_name, bio").in("user_id", partnerIds),
        supabase.from("goals").select("*").in("pairing_id", pairingIds).order("created_at", { ascending: false }),
        supabase.from("session_logs").select("*").in("pairing_id", pairingIds).order("session_date", { ascending: false }),
      ]);

      // Fetch course progress for mentees if mentor view
      let courseProgressMap: Record<string, Record<string, string[]>> = {};
      if (isMentor) {
        const { data: cpData } = await supabase
          .from("course_progress")
          .select("user_id, course_id, completed_modules")
          .in("user_id", partnerIds);

        (cpData || []).forEach((row: any) => {
          if (!courseProgressMap[row.user_id]) courseProgressMap[row.user_id] = {};
          courseProgressMap[row.user_id][row.course_id] = row.completed_modules || [];
        });
      }

      const profileMap = new Map(profiles.data?.map((p: any) => [p.user_id, { name: p.full_name, bio: p.bio }]) || []);

      setPairings(
        pairingData.map((p) => {
          const partnerId = isMentor ? p.mentee_id : p.mentor_id;
          const profile = profileMap.get(partnerId);
          return {
            ...p,
            partner_name: profile?.name || "Unknown",
            partner_bio: profile?.bio || null,
            goals: (goals.data || []).filter((g) => g.pairing_id === p.id),
            sessions: (sessions.data || []).filter((s) => s.pairing_id === p.id),
            courseProgress: courseProgressMap[partnerId] || {},
          };
        })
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
  if (!user) return <Navigate to="/auth" replace />;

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
        ) : isMentor ? (
          /* Mentor view - profile summary cards with course tracking */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pairings.map((p) => {
              const monthsSincePaired = Math.floor(
                (Date.now() - new Date(p.created_at).getTime()) / (30 * 24 * 60 * 60 * 1000)
              );
              return (
                <MentorPairingCard key={p.id} pairing={p} isNew={monthsSincePaired <= 1} />
              );
            })}
          </div>
        ) : (
          /* Mentee view - goals and sessions */
          <div className="space-y-4">
            {pairings.map((p) => (
              <MenteeGoalsSection
                key={p.id}
                pairing={p}
                newGoalTitle={newGoalTitle}
                selectedPairing={selectedPairing}
                setSelectedPairing={setSelectedPairing}
                setNewGoalTitle={setNewGoalTitle}
                addGoal={addGoal}
                toggleGoal={toggleGoal}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Pairings;
