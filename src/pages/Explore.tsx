import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Search, Mail, Phone, Linkedin, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

interface UserProfile {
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
  role: string;
}

const Explore = () => {
  const { user, roles, loading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const isMentor = roles.includes("mentor");

  useEffect(() => {
    if (!user) return;
    const fetchUsers = async () => {
      // Fetch profiles with their roles
      const targetRole = isMentor ? "mentee" : "mentor";
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .eq("role", targetRole);

      if (!roleData?.length) return;

      const userIds = roleData.map((r) => r.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", userIds);

      if (profiles) {
        // If looking at mentors, filter only approved ones
        let filteredProfiles = profiles;
        if (!isMentor) {
          const { data: mentorDetails } = await supabase
            .from("mentor_details")
            .select("user_id")
            .eq("approval_status", "approved")
            .in("user_id", userIds);
          const approvedIds = new Set(mentorDetails?.map((m) => m.user_id) || []);
          filteredProfiles = profiles.filter((p) => approvedIds.has(p.user_id));
        }

        setUsers(
          filteredProfiles.map((p) => ({ ...p, role: targetRole }))
        );
      }
    };
    fetchUsers();
  }, [user, roles]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  const filtered = users.filter(
    (u) =>
      u.full_name.toLowerCase().includes(search.toLowerCase()) ||
      u.expertise?.some((e) => e.toLowerCase().includes(search.toLowerCase())) ||
      u.interests?.some((i) => i.toLowerCase().includes(search.toLowerCase()))
  );

  const requestPairing = async (mentorId: string) => {
    const { error } = await supabase.from("pairings").insert({
      mentor_id: mentorId,
      mentee_id: user.id,
      status: "pending",
      matched_by: "request",
    });
    if (error) {
      if (error.code === "23505") toast.info("You've already requested this mentor.");
      else toast.error("Could not send request.");
    } else {
      toast.success("Pairing request sent! Awaiting admin approval.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">
            Explore {isMentor ? "Mentees" : "Mentors"}
          </h1>
          <p className="font-body text-muted-foreground mt-1">
            Browse and connect with {isMentor ? "mentees" : "mentors"} in the Ascendency community.
          </p>
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, expertise, or interests..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 font-body"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((u) => (
            <Card key={u.user_id} className="shadow-card hover:shadow-elevated transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-full bg-accent flex items-center justify-center text-accent-foreground font-body text-lg font-bold shrink-0">
                    {u.full_name?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-body font-semibold text-foreground truncate">{u.full_name}</h3>
                    <p className="font-body text-sm text-muted-foreground line-clamp-2 mt-1">
                      {u.bio || "No bio yet"}
                    </p>
                  </div>
                </div>

                {(u.expertise?.length || u.interests?.length) ? (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(u.expertise || u.interests || []).slice(0, 4).map((tag) => (
                      <Badge key={tag} variant="secondary" className="font-body text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                ) : null}

                {/* Contact info */}
                <div className="flex items-center gap-3 mt-4 text-muted-foreground">
                  {u.email && (
                    <a href={`mailto:${u.email}`} title={u.email}>
                      <Mail className="h-4 w-4 hover:text-primary transition-colors" />
                    </a>
                  )}
                  {u.phone && (
                    <a href={`tel:${u.phone}`} title={u.phone}>
                      <Phone className="h-4 w-4 hover:text-primary transition-colors" />
                    </a>
                  )}
                  {u.linkedin_url && (
                    <a href={u.linkedin_url} target="_blank" rel="noopener noreferrer">
                      <Linkedin className="h-4 w-4 hover:text-primary transition-colors" />
                    </a>
                  )}
                </div>

                <div className="flex gap-2 mt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    className="font-body flex-1"
                    onClick={() => navigate(`/dashboard/messages?to=${u.user_id}`)}
                  >
                    <MessageSquare className="h-3.5 w-3.5 mr-1" />
                    Message
                  </Button>
                  {!isMentor && (
                    <Button
                      size="sm"
                      className="font-body flex-1"
                      onClick={() => requestPairing(u.user_id)}
                    >
                      Request Mentor
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full text-center py-12">
              <p className="font-body text-muted-foreground">
                No {isMentor ? "mentees" : "mentors"} found.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Explore;
