import { useAuth } from "@/hooks/useAuth";
import { Navigate, useSearchParams, useNavigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Send } from "lucide-react";
import { toast } from "sonner";

interface Message {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
  read: boolean | null;
}

interface Contact {
  user_id: string;
  full_name: string;
  lastMessage?: string;
  unread: number;
}

const Messages = () => {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<string | null>(searchParams.get("to"));
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [contactName, setContactName] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch contacts (people user has messaged or received from)
  useEffect(() => {
    if (!user) return;
    const fetchContacts = async () => {
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order("created_at", { ascending: false });

      if (!msgs) return;

      const contactMap = new Map<string, { lastMessage: string; unread: number }>();
      msgs.forEach((m) => {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id;
        if (!contactMap.has(otherId)) {
          contactMap.set(otherId, { lastMessage: m.content, unread: 0 });
        }
        if (m.receiver_id === user.id && !m.read) {
          const entry = contactMap.get(otherId)!;
          entry.unread++;
        }
      });

      // Add the "to" param contact if not in list
      const toId = searchParams.get("to");
      if (toId && !contactMap.has(toId)) {
        contactMap.set(toId, { lastMessage: "", unread: 0 });
      }

      const userIds = Array.from(contactMap.keys());
      if (!userIds.length) return;

      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);

      const contactList: Contact[] = (profiles || []).map((p) => ({
        user_id: p.user_id,
        full_name: p.full_name,
        lastMessage: contactMap.get(p.user_id)?.lastMessage,
        unread: contactMap.get(p.user_id)?.unread || 0,
      }));

      setContacts(contactList);
    };
    fetchContacts();
  }, [user]);

  // Fetch messages for selected contact
  useEffect(() => {
    if (!user || !selectedContact) return;

    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${user.id},receiver_id.eq.${selectedContact}),and(sender_id.eq.${selectedContact},receiver_id.eq.${user.id})`
        )
        .order("created_at", { ascending: true });

      setMessages(data || []);

      // Mark as read
      await supabase
        .from("messages")
        .update({ read: true })
        .eq("sender_id", selectedContact)
        .eq("receiver_id", user.id)
        .eq("read", false);

      // Get contact name
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", selectedContact)
        .single();
      setContactName(profile?.full_name || "User");
    };
    fetchMessages();

    // Subscribe to new messages
    const channel = supabase
      .channel("messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `receiver_id=eq.${user.id}`,
        },
        (payload) => {
          const msg = payload.new as Message;
          if (msg.sender_id === selectedContact) {
            setMessages((prev) => [...prev, msg]);
            supabase.from("messages").update({ read: true }).eq("id", msg.id);
          }
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, selectedContact]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedContact || !user) return;
    const { error } = await supabase.from("messages").insert({
      sender_id: user.id,
      receiver_id: selectedContact,
      content: newMessage.trim(),
    });
    if (error) {
      toast.error("Failed to send message.");
    } else {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), sender_id: user.id, receiver_id: selectedContact, content: newMessage.trim(), created_at: new Date().toISOString(), read: false },
      ]);
      setNewMessage("");
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/mentee-auth" replace />;

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-8rem)] flex gap-4">
        {/* Contacts list */}
        <Card className="w-72 shrink-0 hidden md:flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-lg">Messages</CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            {contacts.map((c) => (
              <div
                key={c.user_id}
                className={`w-full text-left px-4 py-3 border-b border-border hover:bg-muted transition-colors cursor-pointer ${
                  selectedContact === c.user_id ? "bg-muted" : ""
                }`}
                onClick={() => setSelectedContact(c.user_id)}
              >
                <div className="flex items-center justify-between">
                  <p className="font-body text-sm font-medium truncate">{c.full_name}</p>
                  {c.unread > 0 && (
                    <span className="bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-body">
                      {c.unread}
                    </span>
                  )}
                </div>
                <p className="font-body text-xs text-muted-foreground truncate mt-0.5">{c.lastMessage}</p>
              </button>
            ))}
            {contacts.length === 0 && (
              <p className="font-body text-sm text-muted-foreground text-center py-8 px-4">
                No conversations yet. Visit Explore to find and message people.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Chat area */}
        <Card className="flex-1 flex flex-col">
          {selectedContact ? (
            <>
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle
                  className="font-body text-base hover:text-primary transition-colors cursor-pointer"
                  onClick={() => navigate(`/dashboard/profile/${selectedContact}`)}
                >
                  {contactName}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_id === user.id ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg px-4 py-2 font-body text-sm ${
                        m.sender_id === user.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </CardContent>
              <div className="p-4 border-t border-border flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  placeholder="Type a message..."
                  className="font-body"
                />
                <Button size="icon" onClick={sendMessage}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="font-body text-muted-foreground">Select a conversation to start messaging.</p>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Messages;
