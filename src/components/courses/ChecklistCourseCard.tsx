import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ExternalLink, CheckCircle2 } from "lucide-react";
import type { DbCourse, DbChecklistItem } from "@/lib/coursesData";

interface Props {
  course: DbCourse;
  items: DbChecklistItem[];
  completedItemIds: Set<string>;
  onToggle: (item: DbChecklistItem, complete: boolean) => Promise<void>;
}

const ChecklistCourseCard = ({ course, items, completedItemIds, onToggle }: Props) => {
  const [pending, setPending] = useState<Set<string>>(new Set());

  const total = items.length;
  const completed = items.filter((i) => completedItemIds.has(i.id)).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const isDone = total > 0 && completed === total;

  const handleToggle = async (item: DbChecklistItem) => {
    const isComplete = completedItemIds.has(item.id);
    setPending((p) => new Set(p).add(item.id));
    try {
      await onToggle(item, !isComplete);
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(item.id);
        return next;
      });
    }
  };

  return (
    <Card className="shadow-card border-border overflow-hidden">
      <CardHeader className="bg-muted/40 pb-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold text-foreground">{course.title}</h2>
            {course.description && (
              <p className="font-body text-sm text-muted-foreground mt-1">{course.description}</p>
            )}
            {course.cohort_label && (
              <Badge variant="secondary" className="font-body text-xs mt-2">
                {course.cohort_label}
              </Badge>
            )}
          </div>
          <Badge
            className={`font-body text-xs shrink-0 ${
              isDone
                ? "bg-green-100 text-green-800 hover:bg-green-100"
                : completed > 0
                ? "bg-primary/10 text-primary hover:bg-primary/10"
                : "bg-muted text-muted-foreground hover:bg-muted"
            }`}
          >
            {isDone ? "Completed" : completed > 0 ? "In progress" : "Not started"}
          </Badge>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="font-body text-xs text-muted-foreground">
              {completed} of {total} complete
            </span>
            <span className="font-body text-xs sora-semibold text-foreground">{pct}%</span>
          </div>
          <Progress value={pct} className="h-2" />
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-2">
        {items.length === 0 && (
          <p className="font-body text-sm text-muted-foreground text-center py-4">
            No checklist items yet.
          </p>
        )}
        {items.map((item) => {
          const done = completedItemIds.has(item.id);
          const isPending = pending.has(item.id);
          return (
            <div
              key={item.id}
              className={`flex items-start gap-3 p-3 rounded-md border transition-colors ${
                done ? "bg-muted/30 border-muted" : "border-border hover:bg-muted/20"
              }`}
            >
              <Checkbox
                checked={done}
                disabled={isPending}
                onCheckedChange={() => handleToggle(item)}
                className="mt-0.5"
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`font-body text-sm sora-medium ${
                    done ? "line-through text-muted-foreground" : "text-foreground"
                  }`}
                >
                  {item.title}
                </p>
                {item.description && (
                  <p
                    className={`font-body text-xs mt-1 ${
                      done ? "line-through text-muted-foreground/70" : "text-muted-foreground"
                    }`}
                  >
                    {item.description}
                  </p>
                )}
                {item.resource_url && (
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="font-body mt-2 h-7 text-xs"
                  >
                    <a href={item.resource_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Open resource
                    </a>
                  </Button>
                )}
              </div>
              {done && <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-1" />}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default ChecklistCourseCard;