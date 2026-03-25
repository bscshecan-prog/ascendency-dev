import { useAuth } from "@/hooks/useAuth";
import { Navigate, useParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Mail, Phone, Linkedin, MessageSquare, GraduationCap, Users, CalendarClock, UserPlus, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import PaywallDialog from "@/components/PaywallDialog";
import { toast } from "sonner";

interface ProfileData {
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
}

const Profile = () => {
  const { userId } = useParams<{ userId: string }>();
  const { user, profile: myProfile, roles, loading } = useAuth();
  const navigate = useNavigate();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [profileRole, setProfileRole] = useState<string | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallType, setPaywallType] = useState<"pathway" | "session">("session");

  const isMentee = roles.includes("mentee");
  const hasSubscription = myProfile?.pathway_level && !["none", "curious"].includes(myProfile.pathway_level);

  useEffect(() => {
    if (!userId) return;
    const fetchProfile = async () => {
      setLoadingProfile(true);
      const [{ data: prof }, { data: roleData }] = await Promise.all([
        supabase.from("profiles").select("user_id, full_name, bio, email, phone, linkedin_url, expertise, interests, pathway_level, avatar_url").eq("user_id", userId).single(),
        supabase.from("user_roles").select("role").eq("user_id", userId),
      ]);
      setProfileData(prof);
      setProfileRole(roleData?.[0]?.role || null);
      setLoadingProfile(false);
    };
    fetchProfile();
  }, [userId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  if (loadingProfile) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20 font-body text-muted-foreground">Loading profile...</div>
      </DashboardLayout>
    );
  }

  if (!profileData) {
    return (
      <DashboardLayout>
        <div className="text-center py-20">
          <p className="font-body text-muted-foreground">Profile not found.</p>
          <Button variant="ghost" className="font-body mt-4" onClick={() => navigate("/dashboard/explore")}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Explore
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const isMentor = profileRole === "mentor";
  const isOwnProfile = user.id === profileData.user_id;
  const avatarUrl = profileData.avatar_url
    ? `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/avatars/${profileData.avatar_url}`
    : null;

  const handleMessage = () => {
    if (isMentee && !hasSubscription && isMentor) {
      toast.error("You need to book a one-off session or subscribe to message mentors.");
      return;
    }
    navigate(`/dashboard/messages?to=${profileData.user_id}`);
  };

  const handleBookSession = () => {
    setPaywallType("session");
    setPaywallOpen(true);
  };

  const handleRequestPairing = () => {
    if (!hasSubscription) {
      setPaywallType("pathway");
      setPaywallOpen(true);
    } else {
      // Mock: would create a pairing request
      toast.success("Pairing request sent! An admin will review it shortly.");
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <Button variant="ghost" size="sm" className="font-body" onClick={() => navigate("/dashboard/explore")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to Explore
        </Button>

        <Card className="shadow-elevated overflow-hidden">
          {/* Header band */}
          <div className={`h-24 ${isMentor ? "bg-gradient-to-r from-primary/80 to-primary" : "bg-gradient-to-r from-secondary/80 to-secondary"}`} />

          <CardContent className="relative px-6 pb-6">
            {/* Avatar */}
            <div className="-mt-14 mb-4">
              <Avatar className="h-24 w-24 border-4 border-background shadow-card">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={profileData.full_name} />
                ) : null}
                <AvatarFallback className={`text-2xl font-bold ${isMentor ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"}`}>
                  {profileData.full_name?.[0]?.toUpperCase() || "?"}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Name & Role */}
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="font-display text-2xl font-bold text-foreground">{profileData.full_name}</h1>
              <Badge variant={isMentor ? "default" : "secondary"} className="font-body">
                {isMentor ? <><GraduationCap className="h-3.5 w-3.5 mr-1" />Mentor</> : <><Users className="h-3.5 w-3.5 mr-1" />Mentee</>}
              </Badge>
            </div>

            {/* Bio */}
            {profileData.bio && (
              <p className="font-body text-muted-foreground mt-3 leading-relaxed">{profileData.bio}</p>
            )}

            {/* Skills / Interests */}
            {(profileData.expertise?.length || profileData.interests?.length) ? (
              <div className="mt-4">
                <h3 className="font-body text-sm font-semibold text-foreground mb-2">
                  {isMentor ? "Expertise" : "Interests"}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(profileData.expertise || profileData.interests || []).map((tag) => (
                    <Badge key={tag} variant="outline" className="font-body">{tag}</Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Contact */}
            <div className="flex items-center gap-4 mt-5 text-muted-foreground">
              {profileData.email && (
                <a href={`mailto:${profileData.email}`} className="flex items-center gap-1.5 font-body text-sm hover:text-primary transition-colors">
                  <Mail className="h-4 w-4" /> {profileData.email}
                </a>
              )}
              {profileData.phone && (
                <a href={`tel:${profileData.phone}`} className="flex items-center gap-1.5 font-body text-sm hover:text-primary transition-colors">
                  <Phone className="h-4 w-4" /> {profileData.phone}
                </a>
              )}
              {profileData.linkedin_url && (
                <a href={profileData.linkedin_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 font-body text-sm hover:text-primary transition-colors">
                  <Linkedin className="h-4 w-4" /> LinkedIn
                </a>
              )}
            </div>

            {/* Action buttons */}
            {!isOwnProfile && (
              <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-border">
                {isMentor && (
                  <Button className="font-body" onClick={handleBookSession}>
                    <CalendarClock className="h-4 w-4 mr-1.5" /> Book One-Off Session
                  </Button>
                )}

                {isMentor && hasSubscription && (
                  <Button variant="secondary" className="font-body" onClick={handleRequestPairing}>
                    <UserPlus className="h-4 w-4 mr-1.5" /> Request Pairing
                  </Button>
                )}

                {isMentor && !hasSubscription && isMentee && (
                  <Button variant="outline" className="font-body" onClick={handleRequestPairing}>
                    <Lock className="h-4 w-4 mr-1.5" /> Request Pairing
                  </Button>
                )}

                <Button
                  variant="outline"
                  className="font-body"
                  onClick={handleMessage}
                  disabled={isMentee && !hasSubscription && isMentor}
                >
                  <MessageSquare className="h-4 w-4 mr-1.5" />
                  {isMentee && !hasSubscription && isMentor ? "Subscribe to Message" : "Message"}
                </Button>
              </div>
            )}

            {isOwnProfile && (
              <div className="mt-6 pt-6 border-t border-border">
                <Button variant="outline" className="font-body" onClick={() => navigate("/dashboard/settings")}>
                  Edit Your Profile
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <PaywallDialog
          open={paywallOpen}
          onOpenChange={setPaywallOpen}
          feature="mentor pairing"
          type={paywallType}
        />
      </div>
    </DashboardLayout>
  );
};

export default Profile;
