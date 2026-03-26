import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useState, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Camera, X, Plus, Save, Loader2, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const COUNTRY_CODES = [
  { code: "+1", label: "🇺🇸 +1", country: "US" },
  { code: "+44", label: "🇬🇧 +44", country: "UK" },
  { code: "+91", label: "🇮🇳 +91", country: "IN" },
  { code: "+61", label: "🇦🇺 +61", country: "AU" },
  { code: "+49", label: "🇩🇪 +49", country: "DE" },
  { code: "+33", label: "🇫🇷 +33", country: "FR" },
  { code: "+81", label: "🇯🇵 +81", country: "JP" },
  { code: "+86", label: "🇨🇳 +86", country: "CN" },
  { code: "+55", label: "🇧🇷 +55", country: "BR" },
  { code: "+52", label: "🇲🇽 +52", country: "MX" },
  { code: "+234", label: "🇳🇬 +234", country: "NG" },
  { code: "+27", label: "🇿🇦 +27", country: "ZA" },
  { code: "+254", label: "🇰🇪 +254", country: "KE" },
  { code: "+971", label: "🇦🇪 +971", country: "AE" },
  { code: "+65", label: "🇸🇬 +65", country: "SG" },
  { code: "+82", label: "🇰🇷 +82", country: "KR" },
  { code: "+39", label: "🇮🇹 +39", country: "IT" },
  { code: "+34", label: "🇪🇸 +34", country: "ES" },
  { code: "+31", label: "🇳🇱 +31", country: "NL" },
  { code: "+46", label: "🇸🇪 +46", country: "SE" },
  { code: "+41", label: "🇨🇭 +41", country: "CH" },
  { code: "+353", label: "🇮🇪 +353", country: "IE" },
  { code: "+64", label: "🇳🇿 +64", country: "NZ" },
  { code: "+233", label: "🇬🇭 +233", country: "GH" },
].sort((a, b) => a.country.localeCompare(b.country));

const TECHNICAL_SKILLS = [
  "Agile Methodologies", "Android Development", "Angular", "API Design",
  "Artificial Intelligence", "AWS", "Azure", "Blockchain",
  "Business Analysis", "C++", "Cloud Architecture", "Cybersecurity",
  "Data Analysis", "Data Engineering", "Data Science", "Database Management",
  "DevOps", "Django", "Docker", "Embedded Systems",
  "Financial Modeling", "Flutter", "Go", "Google Cloud",
  "GraphQL", "HTML/CSS", "iOS Development", "Java",
  "JavaScript", "Kotlin", "Kubernetes", "Machine Learning",
  "Marketing Analytics", "MATLAB", "Microservices", "MongoDB",
  "Natural Language Processing", "Node.js", "NoSQL", "PHP",
  "PostgreSQL", "Product Management", "Python", "R",
  "React", "React Native", "REST APIs", "Ruby",
  "Rust", "Salesforce", "Scala", "Scrum",
  "SQL", "Swift", "Tableau", "TensorFlow",
  "TypeScript", "UI/UX Design", "Unity", "Vue.js",
  "Web Development",
].sort();

const SOFT_SKILLS = [
  "Adaptability", "Coaching", "Communication", "Conflict Resolution",
  "Creative Thinking", "Critical Thinking", "Decision Making", "Delegation",
  "Emotional Intelligence", "Empathy", "Entrepreneurship", "Facilitation",
  "Giving Feedback", "Goal Setting", "Innovation", "Leadership",
  "Mentoring", "Negotiation", "Networking", "Organizational Skills",
  "Presentation Skills", "Problem Solving", "Project Management",
  "Public Speaking", "Resilience", "Self-Motivation", "Strategic Thinking",
  "Teamwork", "Time Management", "Work-Life Balance",
].sort();

const Settings = () => {
  const { user, profile, roles, loading, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+1");
  const [phone, setPhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [expertise, setExpertise] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newInterest, setNewInterest] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const isMentor = roles.includes("mentor");

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setBio(profile.bio || "");
      setEmail(profile.email || "");
      const savedPhone = profile.phone || "";
      const matchedCode = COUNTRY_CODES.find((c) => savedPhone.startsWith(c.code));
      if (matchedCode) {
        setCountryCode(matchedCode.code);
        setPhone(savedPhone.slice(matchedCode.code.length).trim());
      } else {
        setPhone(savedPhone);
      }
      setLinkedinUrl(profile.linkedin_url || "");
      setExpertise(profile.expertise || []);
      setInterests(profile.interests || []);
      setAvatarUrl(profile.avatar_url || null);
    }
  }, [profile]);

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2MB.");
      return;
    }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${user.id}/avatar.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });

    if (uploadError) {
      toast.error("Upload failed. Please try again.");
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(path);
    const url = `${urlData.publicUrl}?t=${Date.now()}`;
    setAvatarUrl(url);

    await supabase.from("profiles").update({ avatar_url: url }).eq("user_id", user.id);
    toast.success("Profile picture updated!");
    setUploading(false);
  };

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (expertise.length >= 6) {
      toast.error("Maximum of 6 technical skills allowed.");
      return;
    }
    if (trimmed && !expertise.includes(trimmed)) {
      setExpertise([...expertise, trimmed]);
      setNewSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    setExpertise(expertise.filter((s) => s !== skill));
  };

  const addInterest = () => {
    const trimmed = newInterest.trim();
    if (interests.length >= 6) {
      toast.error("Maximum of 6 soft skills allowed.");
      return;
    }
    if (trimmed && !interests.includes(trimmed)) {
      setInterests([...interests, trimmed]);
      setNewInterest("");
    }
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter((i) => i !== interest));
  };

  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        bio: bio.trim(),
        email: email.trim(),
        phone: phone.trim() ? `${countryCode} ${phone.trim()}` : "",
        linkedin_url: linkedinUrl.trim(),
        expertise,
        interests,
      })
      .eq("user_id", user.id);

    if (error) {
      toast.error("Failed to save. Please try again.");
    } else {
      toast.success("Profile updated successfully!");
      await refreshProfile();
    }
    setSaving(false);
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold">Profile Settings</h1>
          <p className="font-body text-muted-foreground mt-1">
            Manage your profile details. Your name, bio, and skills are visible to other community members.
          </p>
        </div>

        {/* Avatar */}
        <Card>
          <CardHeader>
            <CardTitle className="font-body text-lg">Profile Picture</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative group">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={avatarUrl || undefined} alt={fullName} />
                  <AvatarFallback className="text-2xl font-bold bg-primary/10 text-primary">
                    {fullName?.[0]?.toUpperCase() || "?"}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute inset-0 flex items-center justify-center bg-foreground/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {uploading ? (
                    <Loader2 className="h-5 w-5 text-white animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5 text-white" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
              <div>
                <p className="font-body text-sm text-muted-foreground">
                  Click the avatar to upload a new picture. Max 2MB.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="font-body text-lg">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="font-body">Full Name</Label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="font-body mt-1.5"
              />
            </div>
            <div>
              <Label className="font-body">Bio</Label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell the community about yourself..."
                className="font-body mt-1.5 min-h-[100px]"
                maxLength={500}
              />
              <p className="font-body text-xs text-muted-foreground mt-1">{bio.length}/500</p>
            </div>
            <div>
              <Label className="font-body">LinkedIn URL</Label>
              <Input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/yourprofile"
                className="font-body mt-1.5"
              />
            </div>
          </CardContent>
        </Card>

        {/* Contact */}
         <Card>
          <CardHeader>
            <CardTitle className="font-body text-lg">Contact Details</CardTitle>
            <p className="font-body text-sm text-muted-foreground">
              This information is private and will not be displayed on your public profile.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="font-body">Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="font-body mt-1.5"
              />
            </div>
            <div>
              <Label className="font-body">Phone</Label>
              <div className="flex gap-2 mt-1.5">
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="font-body w-[110px] shrink-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_CODES.map((c) => (
                      <SelectItem key={c.code} value={c.code} className="font-body">
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 123-4567"
                  className="font-body"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Technical Skills */}
        <Card>
          <CardHeader>
            <CardTitle className="font-body text-lg">Technical Skills</CardTitle>
            <p className="font-body text-sm text-muted-foreground">
              Select up to 6 technical skills ({expertise.length}/6).
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex gap-2">
                <Select
                  value=""
                  onValueChange={(value) => {
                    if (expertise.length < 6 && !expertise.includes(value)) {
                      setExpertise([...expertise, value]);
                    } else if (expertise.length >= 6) {
                      toast.error("Maximum of 6 technical skills allowed.");
                    }
                  }}
                >
                  <SelectTrigger className="font-body">
                    <SelectValue placeholder="Choose from list..." />
                  </SelectTrigger>
                  <SelectContent>
                    {TECHNICAL_SKILLS.filter((s) => !expertise.includes(s)).map((skill) => (
                      <SelectItem key={skill} value={skill} className="font-body">
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 mt-2">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                  placeholder="Or type a custom skill..."
                  className="font-body"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={addSkill}
                  disabled={expertise.length >= 6}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {expertise.map((skill) => (
                  <Badge key={skill} variant="secondary" className="font-body gap-1 pr-1">
                    {skill}
                    <button onClick={() => removeSkill(skill)} className="ml-1 hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {expertise.length === 0 && (
                  <p className="font-body text-sm text-muted-foreground">No technical skills added yet.</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Soft Skills */}
        <Card>
          <CardHeader>
            <CardTitle className="font-body text-lg">Soft Skills</CardTitle>
            <p className="font-body text-sm text-muted-foreground">
              Select up to 6 soft skills ({interests.length}/6).
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex gap-2">
                <Select
                  value=""
                  onValueChange={(value) => {
                    if (interests.length < 6 && !interests.includes(value)) {
                      setInterests([...interests, value]);
                    } else if (interests.length >= 6) {
                      toast.error("Maximum of 6 soft skills allowed.");
                    }
                  }}
                >
                  <SelectTrigger className="font-body">
                    <SelectValue placeholder="Choose from list..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SOFT_SKILLS.filter((s) => !interests.includes(s)).map((skill) => (
                      <SelectItem key={skill} value={skill} className="font-body">
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 mt-2">
                <Input
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addInterest())}
                  placeholder="Or type a custom skill..."
                  className="font-body"
                />
                <Button type="button" size="icon" variant="outline" onClick={addInterest} disabled={interests.length >= 6}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {interests.map((interest) => (
                  <Badge key={interest} variant="outline" className="font-body gap-1 pr-1">
                    {interest}
                    <button onClick={() => removeInterest(interest)} className="ml-1 hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {interests.length === 0 && (
                  <p className="font-body text-sm text-muted-foreground">No soft skills added yet.</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save */}
        <div className="flex justify-end pb-8">
          <Button onClick={handleSave} disabled={saving} className="font-body px-8">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Settings;
