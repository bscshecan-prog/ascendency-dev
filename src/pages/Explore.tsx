import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useState } from "react";
import { Search, Mail, Phone, Linkedin, MessageSquare, GraduationCap, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PaywallDialog from "@/components/PaywallDialog";

interface MockUser {
  user_id: string;
  full_name: string;
  bio: string | null;
  email: string | null;
  phone: string | null;
  linkedin_url: string | null;
  expertise: string[] | null;
  interests: string[] | null;
  pathway_level: string | null;
  avatar_url: string | null;
  role: "mentor" | "mentee";
}

const mockUsers: MockUser[] = [
  { user_id: "1", full_name: "Dr. Sarah Chen", bio: "15+ years in leadership development and executive coaching. Passionate about helping emerging leaders find their voice.", email: "sarah@example.com", phone: null, linkedin_url: "https://linkedin.com", expertise: ["Leadership", "Executive Coaching", "Strategy"], interests: null, pathway_level: "Advanced", avatar_url: null, role: "mentor" },
  { user_id: "2", full_name: "Marcus Johnson", bio: "Serial entrepreneur with exits in fintech and edtech. Love mentoring the next generation of founders.", email: "marcus@example.com", phone: "+1234567890", linkedin_url: "https://linkedin.com", expertise: ["Entrepreneurship", "Fintech", "Fundraising"], interests: null, pathway_level: "Advanced", avatar_url: null, role: "mentor" },
  { user_id: "3", full_name: "Priya Patel", bio: "Product leader at a Fortune 500 company. Specializing in AI/ML product strategy.", email: null, phone: null, linkedin_url: "https://linkedin.com", expertise: ["Product Management", "AI/ML", "Data Strategy"], interests: null, pathway_level: "Intermediate", avatar_url: null, role: "mentor" },
  { user_id: "4", full_name: "James Okonkwo", bio: "Recent graduate eager to break into the tech industry. Looking for guidance on career paths.", email: "james@example.com", phone: null, linkedin_url: null, expertise: null, interests: ["Software Engineering", "Career Growth", "Networking"], pathway_level: "Beginner", avatar_url: null, role: "mentee" },
  { user_id: "5", full_name: "Aisha Rahman", bio: "Mid-career professional transitioning from finance to product management.", email: "aisha@example.com", phone: null, linkedin_url: "https://linkedin.com", expertise: null, interests: ["Product Management", "Career Transition", "Finance"], pathway_level: "Intermediate", avatar_url: null, role: "mentee" },
  { user_id: "6", full_name: "Carlos Rivera", bio: "Aspiring entrepreneur working on a social impact startup. Seeking mentorship in fundraising.", email: null, phone: "+1987654321", linkedin_url: null, expertise: null, interests: ["Social Impact", "Fundraising", "Startups"], pathway_level: "Beginner", avatar_url: null, role: "mentee" },
  { user_id: "7", full_name: "Elena Volkov", bio: "Data scientist with 8 years of experience. Happy to guide aspiring analysts and ML engineers.", email: "elena@example.com", phone: null, linkedin_url: "https://linkedin.com", expertise: ["Data Science", "Machine Learning", "Python"], interests: null, pathway_level: "Advanced", avatar_url: null, role: "mentor" },
  { user_id: "8", full_name: "David Mensah", bio: "College junior studying computer science. Interested in internships and building real-world projects.", email: "david@example.com", phone: null, linkedin_url: null, expertise: null, interests: ["Web Development", "Internships", "Open Source"], pathway_level: "Beginner", avatar_url: null, role: "mentee" },
];

const UserCard = ({ u, navigate, onRequestMentor }: { u: MockUser; navigate: ReturnType<typeof useNavigate>; onRequestMentor: () => void }) => (
  <Card className="shadow-card hover:shadow-elevated transition-shadow border-l-4" style={{ borderLeftColor: u.role === "mentor" ? "hsl(var(--primary))" : "hsl(var(--secondary))" }}>
    <CardContent className="p-6">
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold shrink-0 ${u.role === "mentor" ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`}>
          {u.full_name?.[0]?.toUpperCase() || "?"}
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

      <div className="flex items-center gap-3 mt-4 text-muted-foreground">
        {u.email && <a href={`mailto:${u.email}`} title={u.email}><Mail className="h-4 w-4 hover:text-primary transition-colors" /></a>}
        {u.phone && <a href={`tel:${u.phone}`} title={u.phone}><Phone className="h-4 w-4 hover:text-primary transition-colors" /></a>}
        {u.linkedin_url && <a href={u.linkedin_url} target="_blank" rel="noopener noreferrer"><Linkedin className="h-4 w-4 hover:text-primary transition-colors" /></a>}
      </div>

      <div className="flex gap-2 mt-4">
        <Button size="sm" variant="outline" className="font-body flex-1" onClick={() => navigate(`/dashboard/messages?to=${u.user_id}`)}>
          <MessageSquare className="h-3.5 w-3.5 mr-1" /> Message
        </Button>
        {u.role === "mentor" && (
          <Button size="sm" className="font-body flex-1" onClick={onRequestMentor}>
            Request Mentor
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
);

const Explore = () => {
  const { user, profile, roles, loading } = useAuth();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallType, setPaywallType] = useState<"pathway" | "session">("session");
  const navigate = useNavigate();

  const isMentee = roles.includes("mentee");
  const hasSubscription = profile?.pathway_level && !["none", "curious"].includes(profile.pathway_level);

  const handleRequestMentor = () => {
    if (isMentee && !hasSubscription) {
      setPaywallType("session");
      setPaywallOpen(true);
    } else {
      // Would normally create a pairing request
      navigate("/dashboard/pairings");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  const filtered = mockUsers.filter((u) => {
    const matchesSearch =
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.expertise?.some((e) => e.toLowerCase().includes(search.toLowerCase())) ||
      u.interests?.some((i) => i.toLowerCase().includes(search.toLowerCase()));
    const matchesTab = tab === "all" || u.role === tab;
    return matchesSearch && matchesTab;
  });

  const mentorCount = mockUsers.filter((u) => u.role === "mentor").length;
  const menteeCount = mockUsers.filter((u) => u.role === "mentor" ? false : true).length;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Explore the Community</h1>
          <p className="font-body text-muted-foreground mt-1">
            Browse mentors and mentees in the Ascendency community.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="all" className="font-body">All ({mockUsers.length})</TabsTrigger>
              <TabsTrigger value="mentor" className="font-body">
                <GraduationCap className="h-4 w-4 mr-1.5" /> Mentors ({mentorCount})
              </TabsTrigger>
              <TabsTrigger value="mentee" className="font-body">
                <Users className="h-4 w-4 mr-1.5" /> Mentees ({menteeCount})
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((u) => (
            <UserCard key={u.user_id} u={u} navigate={navigate} onRequestMentor={handleRequestMentor} />
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-12">
              <p className="font-body text-muted-foreground">No users found.</p>
            </div>
          )}
        </div>

        <PaywallDialog
          open={paywallOpen}
          onOpenChange={setPaywallOpen}
          feature="mentor requests"
          type={paywallType}
        />
      </div>
    </DashboardLayout>
  );
};

export default Explore;
