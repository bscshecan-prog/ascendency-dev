import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Trash2, Pencil, Star } from "lucide-react";

type Question = {
  id: string;
  question: string;
  question_type: "text" | "rating";
  target_role: "mentor" | "mentee" | "both";
  sort_order: number;
  is_active: boolean;
};

type Response = {
  id: string;
  user_id: string;
  role: string;
  period_month: string;
  answers: Record<string, any>;
  created_at: string;
  full_name?: string;
  email?: string;
};

const currentMonthISO = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
};

const AdminFeedback = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [responses, setResponses] = useState<Response[]>([]);
  const [month, setMonth] = useState<string>(currentMonthISO());
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState<Question | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Question>>({
    question: "",
    question_type: "text",
    target_role: "both",
    sort_order: 0,
    is_active: true,
  });

  const fetchAll = async () => {
    setLoading(true);
    const [qRes, rRes] = await Promise.all([
      supabase.from("feedback_questions" as any).select("*").order("sort_order"),
      supabase.from("feedback_responses" as any).select("*").order("created_at", { ascending: false }),
    ]);
    setQuestions((qRes.data as any[]) || []);
    const list = (rRes.data as any[]) || [];
    if (list.length > 0) {
      const ids = Array.from(new Set(list.map((r: any) => r.user_id)));
      const [profilesRes, contactsRes] = await Promise.all([
        supabase.from("profiles").select("user_id, full_name").in("user_id", ids),
        supabase.rpc("admin_get_profile_contacts", { _user_ids: ids as any }),
      ]);
      const pMap = new Map((profilesRes.data || []).map((p: any) => [p.user_id, p]));
      const cMap = new Map(((contactsRes.data as any[]) || []).map((c: any) => [c.user_id, c]));
      setResponses(
        list.map((r: any) => ({
          ...r,
          full_name: pMap.get(r.user_id)?.full_name,
          email: cMap.get(r.user_id)?.email,
        })),
      );
    } else {
      setResponses([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const months = useMemo(() => {
    const set = new Set(responses.map((r) => r.period_month));
    set.add(currentMonthISO());
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [responses]);

  const filteredResponses = responses.filter(
    (r) => r.period_month === month && (roleFilter === "all" || r.role === roleFilter),
  );

  const qById = new Map(questions.map((q) => [q.id, q]));

  // Aggregates: ratings averaged, text answers listed
  const aggregates = useMemo(() => {
    const result: { question: Question; ratings: number[]; texts: { name?: string; value: string }[] }[] = [];
    const relevant = questions.filter(
      (q) => roleFilter === "all" || q.target_role === "both" || q.target_role === roleFilter,
    );
    for (const q of relevant) {
      const ratings: number[] = [];
      const texts: { name?: string; value: string }[] = [];
      for (const r of filteredResponses) {
        const v = r.answers?.[q.id];
        if (v === undefined || v === null || v === "") continue;
        if (q.question_type === "rating") {
          const n = Number(v);
          if (!isNaN(n)) ratings.push(n);
        } else {
          texts.push({ name: r.full_name, value: String(v) });
        }
      }
      result.push({ question: q, ratings, texts });
    }
    return result;
  }, [questions, filteredResponses, roleFilter]);

  const openNew = () => {
    setEditing(null);
    setDraft({ question: "", question_type: "text", target_role: "both", sort_order: questions.length, is_active: true });
    setDialogOpen(true);
  };

  const openEdit = (q: Question) => {
    setEditing(q);
    setDraft(q);
    setDialogOpen(true);
  };

  const saveQuestion = async () => {
    if (!draft.question?.trim()) {
      toast.error("Question text is required.");
      return;
    }
    if (editing) {
      const { error } = await supabase
        .from("feedback_questions" as any)
        .update({
          question: draft.question?.trim(),
          question_type: draft.question_type,
          target_role: draft.target_role,
          sort_order: draft.sort_order ?? 0,
          is_active: draft.is_active ?? true,
        })
        .eq("id", editing.id);
      if (error) return toast.error("Save failed.");
    } else {
      const { error } = await supabase.from("feedback_questions" as any).insert({
        question: draft.question?.trim(),
        question_type: draft.question_type,
        target_role: draft.target_role,
        sort_order: draft.sort_order ?? 0,
        is_active: draft.is_active ?? true,
      });
      if (error) return toast.error("Save failed.");
    }
    toast.success("Saved.");
    setEditing(null);
    setDraft({});
    setDialogOpen(false);
    fetchAll();
  };

  const removeQuestion = async (id: string) => {
    if (!confirm("Delete this question? Existing answers will remain in the database but won't show.")) return;
    const { error } = await supabase.from("feedback_questions" as any).delete().eq("id", id);
    if (error) return toast.error("Delete failed.");
    fetchAll();
  };

  return (
    <Tabs defaultValue="responses">
      <TabsList>
        <TabsTrigger value="responses">Responses</TabsTrigger>
        <TabsTrigger value="questions">Questions ({questions.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="responses" className="mt-4 space-y-4">
        <div className="flex flex-wrap gap-2 items-end">
          <div>
            <label className="font-body text-xs text-muted-foreground block mb-1">Month</label>
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-48 font-body"><SelectValue /></SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m} value={m} className="font-body">
                    {new Date(m + "T00:00:00Z").toLocaleString(undefined, { month: "long", year: "numeric", timeZone: "UTC" })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="font-body text-xs text-muted-foreground block mb-1">Role</label>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-40 font-body"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="font-body">All</SelectItem>
                <SelectItem value="mentor" className="font-body">Mentors</SelectItem>
                <SelectItem value="mentee" className="font-body">Mentees</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Badge variant="secondary" className="font-body ml-auto">
            {filteredResponses.length} response{filteredResponses.length === 1 ? "" : "s"}
          </Badge>
        </div>

        {loading ? (
          <p className="font-body text-muted-foreground text-center py-8">Loading...</p>
        ) : filteredResponses.length === 0 ? (
          <p className="font-body text-muted-foreground text-center py-8">No responses for this month.</p>
        ) : (
          <div className="space-y-4">
            {aggregates.map(({ question, ratings, texts }) => {
              const avg = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
              return (
                <Card key={question.id} className="shadow-card">
                  <CardHeader>
                    <CardTitle className="font-body text-base font-medium flex items-start justify-between gap-3">
                      <span>{question.question}</span>
                      <Badge variant="outline" className="font-body text-xs capitalize shrink-0">
                        {question.target_role}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {question.question_type === "rating" ? (
                      <div>
                        {avg !== null ? (
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <Star className="h-5 w-5 fill-primary text-primary" />
                              <span className="font-display text-2xl font-bold">{avg.toFixed(1)}</span>
                              <span className="font-body text-sm text-muted-foreground">/ 5</span>
                            </div>
                            <span className="font-body text-sm text-muted-foreground">
                              from {ratings.length} response{ratings.length === 1 ? "" : "s"}
                            </span>
                          </div>
                        ) : (
                          <p className="font-body text-sm text-muted-foreground">No ratings yet.</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {texts.length === 0 ? (
                          <p className="font-body text-sm text-muted-foreground">No written answers yet.</p>
                        ) : (
                          texts.map((t, i) => (
                            <div key={i} className="border-l-2 border-primary/20 pl-3 py-1">
                              <p className="font-body text-sm">{t.value}</p>
                              {t.name && (
                                <p className="font-body text-xs text-muted-foreground mt-1">— {t.name}</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}

            <details className="rounded-md border border-border p-3">
              <summary className="font-body text-sm cursor-pointer">
                Individual responses ({filteredResponses.length})
              </summary>
              <div className="mt-3 space-y-3">
                {filteredResponses.map((r) => (
                  <Card key={r.id} className="shadow-card">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-body font-semibold">
                          {r.full_name || "Unknown"}{" "}
                          <Badge variant="secondary" className="font-body text-xs ml-1 capitalize">{r.role}</Badge>
                        </p>
                        <p className="font-body text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="space-y-2">
                        {Object.entries(r.answers || {}).map(([qid, v]) => {
                          const q = qById.get(qid);
                          if (!q) return null;
                          return (
                            <div key={qid}>
                              <p className="font-body text-xs text-muted-foreground">{q.question}</p>
                              <p className="font-body text-sm">
                                {q.question_type === "rating" ? `${v} / 5` : String(v)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </details>
          </div>
        )}
      </TabsContent>

      <TabsContent value="questions" className="mt-4 space-y-3">
        <div className="flex justify-end">
          <Button onClick={openNew} className="font-body">
            <Plus className="h-4 w-4 mr-1" /> New question
          </Button>
        </div>
        {questions.length === 0 ? (
          <p className="font-body text-muted-foreground text-center py-8">No questions yet.</p>
        ) : (
          questions.map((q) => (
            <Card key={q.id} className="shadow-card">
              <CardContent className="p-4 flex items-start justify-between gap-3">
                <div className="flex-1">
                  <p className="font-body font-medium">{q.question}</p>
                  <div className="flex gap-2 mt-2">
                    <Badge variant="outline" className="font-body text-xs capitalize">{q.target_role}</Badge>
                    <Badge variant="outline" className="font-body text-xs">{q.question_type}</Badge>
                    <Badge variant={q.is_active ? "default" : "secondary"} className="font-body text-xs">
                      {q.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <span className="font-body text-xs text-muted-foreground">order {q.sort_order}</span>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(q)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => removeQuestion(q.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}

        <Dialog
          open={dialogOpen}
          onOpenChange={(o) => {
            setDialogOpen(o);
            if (!o) {
              setDraft({});
              setEditing(null);
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="font-display">
                {editing ? "Edit question" : "New question"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Textarea
                value={draft.question || ""}
                onChange={(e) => setDraft({ ...draft, question: e.target.value })}
                placeholder="Question text..."
                rows={3}
                className="font-body"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-body text-xs text-muted-foreground block mb-1">Type</label>
                  <Select
                    value={draft.question_type || "text"}
                    onValueChange={(v) => setDraft({ ...draft, question_type: v as any })}
                  >
                    <SelectTrigger className="font-body"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="text" className="font-body">Text</SelectItem>
                      <SelectItem value="rating" className="font-body">Rating (1–5)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="font-body text-xs text-muted-foreground block mb-1">Target role</label>
                  <Select
                    value={draft.target_role || "both"}
                    onValueChange={(v) => setDraft({ ...draft, target_role: v as any })}
                  >
                    <SelectTrigger className="font-body"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="both" className="font-body">Both</SelectItem>
                      <SelectItem value="mentor" className="font-body">Mentors</SelectItem>
                      <SelectItem value="mentee" className="font-body">Mentees</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="font-body text-xs text-muted-foreground block mb-1">Sort order</label>
                  <Input
                    type="number"
                    value={draft.sort_order ?? 0}
                    onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
                    className="font-body"
                  />
                </div>
                <div className="flex items-center gap-2 h-10">
                  <Switch
                    checked={draft.is_active ?? true}
                    onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                  />
                  <span className="font-body text-sm">Active</span>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setDraft({}); setEditing(null); setDialogOpen(false); }} className="font-body">
                Cancel
              </Button>
              <Button onClick={saveQuestion} className="font-body">Save</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </TabsContent>
    </Tabs>
  );
};

export default AdminFeedback;