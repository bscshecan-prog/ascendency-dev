import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { Search, GraduationCap, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface ExploreUser {
  user_id: string;
  full_name: string;
  bio: string | null;
  expertise: string[] | null;
  interests: string[] | null;
  pathway_level: string | null;
  avatar_url: string | null;
  role: "mentor" | "mentee";
  isMock?: boolean;
}

const MOCK_MENTORS: ExploreUser[] = [
  {
    user_id: "mock-1",
    full_name: "Amara Okafor",
    bio: "Senior product manager with 10+ years in fintech. Passionate about helping women break into leadership roles in tech.",
    expertise: ["Product Management", "Fintech", "Leadership"],
    interests: null,
    pathway_level: null,
    avatar_url: null,
    role: "mentor",
    isMock: true,
  },
  {
    user_id: "mock-2",
    full_name: "Priya Sharma",
    bio: "Founder & CEO of a healthtech startup. Previously at McKinsey. I mentor on entrepreneurship, fundraising, and career pivots.",
    expertise: ["Entrepreneurship", "Fundraising", "Strategy"],
    interests: null,
    pathway_level: null,
    avatar_url: null,
    role: "mentor",
    isMock: true,
  },
  {
    user_id: "mock-3",
    full_name: "Fatima Al-Rashid",
    bio: "Engineering director at a Fortune 500 company. I love coaching early-career engineers on technical growth and navigating corporate culture.",
    expertise: ["Software Engineering", "Career Growth", "Engineering Management"],
    interests: null,
    pathway_level: null,
    avatar_url: null,
    role: "mentor",
    isMock: true,
  },
];

const UserCard = ({ u, navigate }: { u: ExploreUser; navigate: ReturnType<typeof useNavigate> }) => (
  <Card
    className="shadow-card hover:shadow-elevated transition-shadow border-l-4 cursor-pointer"
    style={{ borderLeftColor: u.role === "mentor" ? "hsl(var(--primary))" : "hsl(var(--secondary))" }}
    onClick={() => !u.isMock && navigate(`/dashboard/profile/${u.user_id}`)}
  >
    <CardContent className="p-6">
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold shrink-0 ${u.role === "mentor" ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`}>
          {u.avatar_url ? (
            <img src={u.avatar_url} alt={u.full_name} className="w-12 h-12 rounded-full object-cover" />
          ) : (
            u.full_name?.[0]?.toUpperCase() || "?"
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-body font-semibold text-foreground truncate">{u.full_name}</h3>
            <Badge variant={u.role === "mentor" ? "default" : "secondary"} className="font-body text-xs shrink-0">
              {u.role === "mentor" ? <><GraduationCap className="h-3 w-3 mr-1" />Mentor</> : <><Users className="h-3 w-3 mr-1" />Mentee</>}
            </Badge>
          </div>
          <p className="font-body text-sm text-muted-foreground line-clamp-2 mt-1">
            {u.bio || "No bio yet"}
          </p>
        </div>
      </div>

      {(u.expertise?.length || u.interests?.length) ? (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {(u.expertise || u.interests || []).slice(0, 4).map((tag) => (
            <Badge key={tag} variant="outline" className="font-body text-xs">
              {tag}
            </Badge>
          ))}
        </div>
      ) : null}

      {!u.isMock && <p className="font-body text-xs text-primary mt-3">View Profile →</p>}
      {u.isMock && <p className="font-body text-xs text-muted-foreground mt-3 italic">Sample profile</p>}
    </CardContent>
  </Card>
);

const Explore = () => {
  const { user, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [users, setUsers] = useState<ExploreUser[]>([]);
  const [fetching, setFetching] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;

    const fetchUsers = async () => {
      setFetching(true);

      // Fetch only approved mentors by joining mentor_details (RLS already enforces approved-only for non-owners/non-admins)
      const { data: mentorRows } = await supabase
        .from("mentor_details")
        .select("user_id")
        .eq("approval_status", "approved");

      const approvedMentorIds = (mentorRows || []).map((r) => r.user_id);

      // Fetch profiles for approved mentors
      let results: ExploreUser[] = [];

      if (approvedMentorIds.length > 0) {
        const { data: mentorProfiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, bio, expertise, interests, pathway_level, avatar_url")
          .in("user_id", approvedMentorIds);

        results = (mentorProfiles || []).map((p) => ({
          ...p,
          role: "mentor" as const,
        }));
      }

      // Exclude current user from results
      results = results.filter((u) => u.user_id !== user.id);

      setUsers([...MOCK_MENTORS, ...results]);
      setFetching(false);
    };

    fetchUsers();
  }, [user]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      u.full_name.toLowerCase().includes(q) ||
      u.expertise?.some((e) => e.toLowerCase().includes(q)) ||
      u.interests?.some((i) => i.toLowerCase().includes(q));
    const matchesTab = tab === "all" || u.role === tab;
    return matchesSearch && matchesTab;
  });

  const mentorCount = users.filter((u) => u.role === "mentor").length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Explore the Community</h1>
          <p className="font-body text-muted-foreground mt-1">
            Browse approved mentors in the Ascendency community.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="all" className="font-body">All ({users.length})</TabsTrigger>
              <TabsTrigger value="mentor" className="font-body">
                <GraduationCap className="h-4 w-4 mr-1.5" /> Mentors ({mentorCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or skills..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 font-body"
            />
          </div>
        </div>

        {fetching ? (
          <div className="text-center py-12">
            <p className="font-body text-muted-foreground">Loading profiles...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((u) => (
              <UserCard key={u.user_id} u={u} navigate={navigate} />
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full text-center py-12">
                <p className="font-body text-muted-foreground">No mentors found.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Explore;
