import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import CourseCard from "@/components/courses/CourseCard";
import AdminCoursesView from "@/components/courses/AdminCoursesView";
import { COURSES } from "@/lib/courseData";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Info } from "lucide-react";

const Courses = () => {
  const { user, roles, loading } = useAuth();
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>({});

  const isMentor = roles.includes("mentor");
  const isAdmin = roles.includes("admin");

  // Determine which courses to show
  const visibleCourses = isAdmin
    ? []
    : isMentor
    ? [
        COURSES.find((c) => c.id === "effective-mentorship")!,
        ...COURSES.filter((c) => !c.mentorOnly),
      ]
    : COURSES.filter((c) => !c.mentorOnly);

  const fetchProgress = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("course_progress")
      .select("course_id, completed_modules")
      .eq("user_id", user.id);

    const map: Record<string, string[]> = {};
    (data || []).forEach((row: any) => {
      map[row.course_id] = row.completed_modules || [];
    });

    // Set defaults for demo if no data exists
    if (!data || data.length === 0) {
      if (isMentor) {
        // Mentor default: Course 3 at 40% (2/5)
        const mentorDefaults: Record<string, string[]> = {
          "effective-mentorship": ["em-1", "em-2"],
        };
        for (const [courseId, modules] of Object.entries(mentorDefaults)) {
          await supabase.from("course_progress").insert({
            user_id: user.id,
            course_id: courseId,
            completed_modules: modules,
          });
          map[courseId] = modules;
        }
      } else if (!isAdmin) {
        // Mentee default: Course 1 at 67% (4/6), Course 2 at 0%
        const menteeDefaults: Record<string, string[]> = {
          "professional-networking": ["pn-1", "pn-2", "pn-3", "pn-4"],
          "career-clarity": [],
        };
        for (const [courseId, modules] of Object.entries(menteeDefaults)) {
          await supabase.from("course_progress").insert({
            user_id: user.id,
            course_id: courseId,
            completed_modules: modules,
          });
          map[courseId] = modules;
        }
      }
    }

    setProgressMap(map);
  }, [user, isMentor, isAdmin]);

  useEffect(() => {
    if (user && !isAdmin) fetchProgress();
  }, [user, isAdmin, fetchProgress]);

  const handleToggleModule = async (courseId: string, moduleId: string) => {
    if (!user) return;

    const current = progressMap[courseId] || [];
    const updated = current.includes(moduleId)
      ? current.filter((m) => m !== moduleId)
      : [...current, moduleId];

    // Optimistic update
    setProgressMap((prev) => ({ ...prev, [courseId]: updated }));

    const { error } = await supabase
      .from("course_progress")
      .upsert(
        { user_id: user.id, course_id: courseId, completed_modules: updated },
        { onConflict: "user_id,course_id" }
      );

    if (error) {
      toast.error("Failed to save progress");
      setProgressMap((prev) => ({ ...prev, [courseId]: current }));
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
            <div className="flex items-start gap-3 p-4 rounded-lg bg-purple-50 border border-purple-200">
              <Info className="h-5 w-5 text-purple-600 shrink-0 mt-0.5" />
              <p className="font-body text-sm text-purple-800">
                These are courses for your own growth. To track your mentees' progress, visit the{" "}
                <a href="/dashboard/pairings" className="underline sora-semibold">Pairings tab</a>.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {visibleCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                completedModules={progressMap[course.id] || []}
                onToggleModule={handleToggleModule}
              />
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default Courses;
