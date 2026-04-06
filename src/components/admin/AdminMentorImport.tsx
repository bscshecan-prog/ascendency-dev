import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Upload, Loader2, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { MENTOR_POOL_DATA } from "@/data/mentorPoolData";

interface ImportResult {
  email: string;
  status: "success" | "exists" | "error" | "skipped";
  reason?: string;
}

const AdminMentorImport = () => {
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ImportResult[]>([]);
  const [summary, setSummary] = useState<any>(null);

  const runImport = async () => {
    setImporting(true);
    setResults([]);
    setSummary(null);
    setProgress(0);

    try {
      // Send mentors in batches of 10 to avoid timeouts
      const batchSize = 10;
      const allResults: ImportResult[] = [];

      for (let i = 0; i < MENTOR_POOL_DATA.length; i += batchSize) {
        const batch = MENTOR_POOL_DATA.slice(i, i + batchSize);

        const { data, error } = await supabase.functions.invoke("import-mentors", {
          body: { mentors: batch },
        });

        if (error) {
          console.error("Batch error:", error);
          // Mark all in this batch as failed
          batch.forEach((m) => {
            allResults.push({ email: m.email, status: "error", reason: error.message });
          });
        } else if (data?.details) {
          allResults.push(...data.details);
        }

        setResults([...allResults]);
        setProgress(Math.min(100, Math.round(((i + batchSize) / MENTOR_POOL_DATA.length) * 100)));
      }

      const finalSummary = {
        total: MENTOR_POOL_DATA.length,
        success: allResults.filter((r) => r.status === "success").length,
        exists: allResults.filter((r) => r.status === "exists").length,
        errors: allResults.filter((r) => r.status === "error").length,
        skipped: allResults.filter((r) => r.status === "skipped").length,
      };
      setSummary(finalSummary);

      if (finalSummary.errors === 0) {
        toast.success(`Import complete! ${finalSummary.success} mentors invited, ${finalSummary.exists} already existed.`);
      } else {
        toast.warning(`Import finished with ${finalSummary.errors} errors. Check the results below.`);
      }
    } catch (err: any) {
      toast.error("Import failed: " + (err.message || "Unknown error"));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="font-body text-base flex items-center gap-2">
            <Upload className="h-4 w-4" /> Import Mentor Pool
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="font-body text-sm text-muted-foreground">
            This will create accounts for <strong>{MENTOR_POOL_DATA.length} mentors</strong> from the mentor pool CSV,
            set them as approved mentors, and send each one an invitation email to set their password.
          </p>

          {!importing && !summary && (
            <Button onClick={runImport} className="font-body">
              <Upload className="h-4 w-4 mr-2" /> Import & Send Invitations
            </Button>
          )}

          {importing && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="font-body text-sm">Importing mentors... {progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}

          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="text-center p-3 rounded-md bg-green-50">
                <p className="font-display text-lg font-bold text-green-700">{summary.success}</p>
                <p className="font-body text-xs text-green-600">Invited</p>
              </div>
              <div className="text-center p-3 rounded-md bg-blue-50">
                <p className="font-display text-lg font-bold text-blue-700">{summary.exists}</p>
                <p className="font-body text-xs text-blue-600">Already exist</p>
              </div>
              <div className="text-center p-3 rounded-md bg-red-50">
                <p className="font-display text-lg font-bold text-red-700">{summary.errors}</p>
                <p className="font-body text-xs text-red-600">Errors</p>
              </div>
              <div className="text-center p-3 rounded-md bg-gray-50">
                <p className="font-display text-lg font-bold text-gray-700">{summary.skipped}</p>
                <p className="font-body text-xs text-gray-600">Skipped</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="font-body text-base">Import Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 max-h-96 overflow-y-auto">
            {results.map((r, i) => (
              <div key={i} className="flex items-center justify-between p-2 rounded-md hover:bg-muted/30">
                <div className="flex items-center gap-2 min-w-0">
                  {r.status === "success" && <CheckCircle className="h-4 w-4 text-green-600 shrink-0" />}
                  {r.status === "exists" && <AlertCircle className="h-4 w-4 text-blue-600 shrink-0" />}
                  {r.status === "error" && <XCircle className="h-4 w-4 text-red-600 shrink-0" />}
                  {r.status === "skipped" && <AlertCircle className="h-4 w-4 text-gray-400 shrink-0" />}
                  <span className="font-body text-sm truncate">{r.email}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge
                    variant={r.status === "success" ? "default" : r.status === "exists" ? "secondary" : "destructive"}
                  >
                    {r.status}
                  </Badge>
                  {r.reason && <span className="font-body text-xs text-muted-foreground">{r.reason}</span>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default AdminMentorImport;
