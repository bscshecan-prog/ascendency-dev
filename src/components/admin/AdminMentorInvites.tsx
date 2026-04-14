import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Mail, CheckSquare, Square, Loader2, Users } from "lucide-react";

interface AdminMentorInvitesProps {
  allUsers: any[];
}

const AdminMentorInvites = ({ allUsers }: AdminMentorInvitesProps) => {
  const [invitedEmails, setInvitedEmails] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
  const [sendingEmails, setSendingEmails] = useState(false);
  const [progress, setProgress] = useState(0);

  // Filter users to only those with 'mentor' role
  const mentors = allUsers.filter((u) => u.roles?.includes("mentor") && u.email);

  useEffect(() => {
    fetchEmailLogs();
  }, [allUsers]);

  const fetchEmailLogs = async () => {
    if (mentors.length === 0) {
      setLoading(false);
      return;
    }

    try {
      // Fetch logs to see who already received the invite
      const { data, error } = await supabase
        .from("email_send_log")
        .select("recipient_email, status")
        .eq("template_name", "mentor-pool-invite")
        .not("status", "eq", "failed");

      if (error) throw error;

      const emails = new Set<string>();
      if (data) {
        data.forEach((log: any) => {
          if (log.recipient_email) {
            emails.add(log.recipient_email.toLowerCase());
          }
        });
      }
      setInvitedEmails(emails);
    } catch (error) {
      console.error("Error fetching email logs", error);
    } finally {
      setLoading(false);
    }
  };

  const notInvitedMentors = mentors.filter((m) => !invitedEmails.has(m.email.toLowerCase()));
  const invitedMentors = mentors.filter((m) => invitedEmails.has(m.email.toLowerCase()));

  const toggleSelection = (email: string) => {
    const newSelection = new Set(selectedEmails);
    if (newSelection.has(email)) {
      newSelection.delete(email);
    } else {
      newSelection.add(email);
    }
    setSelectedEmails(newSelection);
  };

  const selectAll = () => {
    if (selectedEmails.size === notInvitedMentors.length && notInvitedMentors.length > 0) {
      setSelectedEmails(new Set());
    } else {
      setSelectedEmails(new Set(notInvitedMentors.map((m) => m.email)));
    }
  };

  const sendInvites = async () => {
    if (selectedEmails.size === 0) {
      toast.error("No mentors selected.");
      return;
    }

    setSendingEmails(true);
    setProgress(0);

    const emailsToInvite = Array.from(selectedEmails);

    try {
      // Send in batches of 10
      const batchSize = 10;

      for (let i = 0; i < emailsToInvite.length; i += batchSize) {
        const batch = emailsToInvite.slice(i, i + batchSize);

        const { data, error } = await supabase.functions.invoke("send-mentor-invites", {
          body: { emails: batch },
        });

        if (error) {
          console.error("Batch send error:", error);
          toast.error("Batch error: " + error.message);
        }

        setProgress(Math.min(100, Math.round(((i + batchSize) / emailsToInvite.length) * 100)));
      }

      toast.success(`Finished sending ${emailsToInvite.length} invite emails!`);
      // clear selection and refresh list
      setSelectedEmails(new Set());
      await fetchEmailLogs();
    } catch (err: any) {
      toast.error("Failed to send emails: " + (err.message || "Unknown error"));
    } finally {
      setSendingEmails(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="shadow-card border-none bg-blue-50/50">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-full">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="font-body text-sm text-muted-foreground">Not Invited</p>
                <p className="font-display text-2xl font-bold text-blue-900">{notInvitedMentors.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card border-none bg-green-50/50">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-full">
                <Mail className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="font-body text-sm text-muted-foreground">Already Invited</p>
                <p className="font-display text-2xl font-bold text-green-900">{invitedMentors.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="font-body text-base flex items-center gap-2">
            <Mail className="h-4 w-4" /> Mentors Pending Invitations
          </CardTitle>
          {notInvitedMentors.length > 0 && (
            <Button
              onClick={sendInvites}
              disabled={sendingEmails || selectedEmails.size === 0}
              size="sm"
              className="font-body bg-purple-600 hover:bg-purple-700 text-white"
            >
              {sendingEmails ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
              Send {selectedEmails.size > 0 ? selectedEmails.size : ""} Invites
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {sendingEmails && (
            <div className="mb-4 space-y-2">
              <div className="flex justify-between text-xs font-body text-muted-foreground">
                <span>Sending emails...</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          {notInvitedMentors.length > 0 ? (
            <div className="border rounded-md overflow-hidden">
              <div className="bg-muted/50 px-4 py-2 flex items-center border-b">
                <button
                  onClick={selectAll}
                  className="flex items-center gap-2 text-sm font-body text-muted-foreground hover:text-foreground"
                >
                  {selectedEmails.size === notInvitedMentors.length ? (
                    <CheckSquare className="h-4 w-4" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                  Select All
                </button>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                <table className="w-full text-left text-sm font-body">
                  <tbody>
                    {notInvitedMentors.map((m) => (
                      <tr
                        key={m.email}
                        className={`border-b last:border-0 hover:bg-muted/20 cursor-pointer ${
                          selectedEmails.has(m.email) ? "bg-purple-50/50" : ""
                        }`}
                        onClick={() => toggleSelection(m.email)}
                      >
                        <td className="px-4 py-3 w-10">
                          {selectedEmails.has(m.email) ? (
                            <CheckSquare className="h-4 w-4 text-purple-600" />
                          ) : (
                            <Square className="h-4 w-4 text-muted-foreground" />
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium">{m.full_name || "Unknown"}</td>
                        <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                        <td className="px-4 py-3 text-right">
                          <Badge variant="outline" className="text-amber-600 bg-amber-50">
                            Pending Invite
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center border rounded-md bg-muted/20 border-dashed">
              <p className="text-muted-foreground font-body text-sm">All imported mentors have been invited!</p>
            </div>
          )}
        </CardContent>
      </Card>

      {invitedMentors.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-body text-base flex items-center gap-2 text-muted-foreground">
              <CheckSquare className="h-4 w-4" /> Already Invited
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-h-[300px] overflow-y-auto border rounded-md">
              <table className="w-full text-left text-sm font-body">
                <tbody>
                  {invitedMentors.map((m) => (
                    <tr key={m.email} className="border-b last:border-0">
                      <td className="px-4 py-3 font-medium text-muted-foreground">{m.full_name || "Unknown"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{m.email}</td>
                      <td className="px-4 py-3 text-right">
                        <Badge variant="secondary" className="bg-green-50 text-green-700">
                          Invited
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminMentorInvites;
