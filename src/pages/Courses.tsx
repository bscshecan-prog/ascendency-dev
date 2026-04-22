import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import AdminCoursesView from "@/components/courses/AdminCoursesView";
import ChecklistCourseCard from "@/components/courses/ChecklistCourseCard";
import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { BookOpen } from "lucide-react";
import { Info } from "lucide-react";
import { Link } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  fetchCoursesForUser,
  fetchChecklistItems,
  fetchCompletionsForUser,
  markItemComplete,
  unmarkItemComplete,
  itemRolesForUser,
  type DbCourse,
  type DbChecklistItem,
} from "@/lib/coursesData";

const Courses = () => {
  const { user, roles, loading } = useAuth();
  const [courses, setCourses] = useState<DbCourse[]>([]);
  const [itemsByCourse, setItemsByCourse] = useState<Record<string, DbChecklistItem[]>>({});
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [coursesLoading, setCoursesLoading] = useState(true);

  const isMentor = roles.includes("mentor");
  const isMentee = roles.includes("mentee");
  const isAdmin = roles.includes("admin");

  const loadAll = useCallback(async () => {
    if (!user) return;
    setCoursesLoading(true);
    try {
      const visibleCourses = await fetchCoursesForUser(isMentor, isMentee);
      setCourses(visibleCourses);

      const allowedRoles = itemRolesForUser(isMentor, isMentee);
      const itemsMap: Record<string, DbChecklistItem[]> = {};
      await Promise.all(
        visibleCourses.map(async (c) => {
          const allItems = await fetchChecklistItems(c.id);
          itemsMap[c.id] = allItems.filter((i) => allowedRoles.includes(i.target_role));
        })
      );
      setItemsByCourse(itemsMap);

      const completions = await fetchCompletionsForUser(user.id);
      setCompletedIds(new Set(completions.map((c) => c.item_id)));
    } catch (e: any) {
      toast.error("Failed to load courses");
    } finally {
      setCoursesLoading(false);
    }
  }, [user, isMentor, isMentee]);

  useEffect(() => {
    if (user && !isAdmin) loadAll();
    else if (isAdmin) setCoursesLoading(false);
  }, [user, isAdmin, loadAll]);

  const handleToggle = async (item: DbChecklistItem, complete: boolean) => {
    if (!user) return;
    const prev = new Set(completedIds);
    const next = new Set(completedIds);
    if (complete) next.add(item.id);
    else next.delete(item.id);
    setCompletedIds(next);

    try {
      if (complete) {
        await markItemComplete(user.id, item.course_id, item.id);
      } else {
        await unmarkItemComplete(user.id, item.id);
      }
    } catch (e: any) {
      toast.error("Failed to save");
      setCompletedIds(prev);
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center font-body">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;

  return (
    <DashboardLayout>
      {isAdmin ? (
        <AdminCoursesView />
      ) : (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-bold">Courses</h1>

          {isMentor && (
            <Alert className="bg-primary/5 border-primary/20">
              <Info className="h-4 w-4 text-primary" />
              <AlertDescription className="font-body text-primary">
                These are courses for your own growth. To track your mentees' progress, visit the{" "}
                <Link to="/dashboard/pairings" className="font-bold underline">
                  Pairings tab
                </Link>
                .
              </AlertDescription>
            </Alert>
          )}

          {coursesLoading ? (
            <p className="font-body text-sm text-muted-foreground text-center py-8">Loading...</p>
          ) : courses.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-body text-muted-foreground">
                No courses available right now. Check back soon!
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {courses.map((course) => (
                <ChecklistCourseCard
                  key={course.id}
                  course={course}
                  items={itemsByCourse[course.id] || []}
                  completedItemIds={completedIds}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};

export default Courses;
