import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { COURSES, getCourseById, ACCENT_COLORS } from "@/lib/courseData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Award, TrendingUp } from "lucide-react";

interface ProgressRow {
  user_id: string;
  course_id: string;
  completed_modules: string[];
  updated_at: string;
}

interface ProfileRow {
  user_id: string;
  full_name: string;
}

const AdminCoursesView = () => {
  const [allProgress, setAllProgress] = useState<ProgressRow[]>([]);
  const [profiles, setProfiles] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    const fetchData = async () => {
      const { data: progressData } = await supabase
        .from("course_progress")
        .select("user_id, course_id, completed_modules, updated_at")
        .order("updated_at", { ascending: false });

      const rows = (progressData || []) as ProgressRow[];
      setAllProgress(rows);

      if (rows.length > 0) {
        const userIds = [...new Set(rows.map((r) => r.user_id))];
        const { data: profileData } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);

        const map = new Map<string, string>();
        (profileData || []).forEach((p: ProfileRow) => map.set(p.user_id, p.full_name));
        setProfiles(map);
      }
    };
    fetchData();
  }, []);

  const sharedCourses = COURSES.filter((c) => !c.mentorOnly);

  const totalEnrolled = allProgress.length;
  const completions = allProgress.filter((r) => {
    const course = getCourseById(r.course_id);
    return course && r.completed_modules.length === course.modules.length;
  }).length;

  const avgProgress =
    allProgress.length > 0
      ? Math.round(
          allProgress.reduce((sum, r) => {
            const course = getCourseById(r.course_id);
            if (!course) return sum;
            return sum + (r.completed_modules.length / course.modules.length) * 100;
          }, 0) / allProgress.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Course Analytics</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="shadow-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
              <Users className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="font-body text-2xl sora-bold text-foreground">{totalEnrolled}</p>
              <p className="font-body text-xs text-muted-foreground">Total enrolled</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
              <Award className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="font-body text-2xl sora-bold text-foreground">{completions}</p>
              <p className="font-body text-xs text-muted-foreground">Completions</p>
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-card">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-teal-100 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <p className="font-body text-2xl sora-bold text-foreground">{avgProgress}%</p>
              <p className="font-body text-xs text-muted-foreground">Avg. progress</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Course breakdown */}
      <div>
        <h2 className="font-body text-lg sora-semibold mb-3">Course Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sharedCourses.map((course) => {
            const colors = ACCENT_COLORS[course.accent];
            const courseRows = allProgress.filter((r) => r.course_id === course.id);
            const enrolled = courseRows.length;
            const completed = courseRows.filter(
              (r) => r.completed_modules.length === course.modules.length
            ).length;
            const avg =
              enrolled > 0
                ? Math.round(
                    courseRows.reduce(
                      (s, r) => s + (r.completed_modules.length / course.modules.length) * 100,
                      0
                    ) / enrolled
                  )
                : 0;

            return (
              <Card key={course.id} className={`shadow-card border ${colors.border}`}>
                <CardHeader className={`${colors.bg} pb-3`}>
                  <CardTitle className="font-body text-base sora-semibold">{course.title}</CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                  <div className="flex justify-between font-body text-sm">
                    <span className="text-muted-foreground">Enrolled</span>
                    <span className="sora-semibold">{enrolled}</span>
                  </div>
                  <div className="flex justify-between font-body text-sm">
                    <span className="text-muted-foreground">Completions</span>
                    <span className="sora-semibold">{completed}</span>
                  </div>
                  <div>
                    <div className="flex justify-between font-body text-xs mb-1">
                      <span className="text-muted-foreground">Avg. progress</span>
                      <span className="sora-semibold">{avg}%</span>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${colors.bar}`} style={{ width: `${avg}%` }} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Recent activity */}
      <div>
        <h2 className="font-body text-lg sora-semibold mb-3">Recent Activity</h2>
        <Card className="shadow-card">
          <CardContent className="p-0">
            {allProgress.length === 0 ? (
              <p className="font-body text-sm text-muted-foreground text-center py-8">No course activity yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {allProgress.slice(0, 20).map((row, i) => {
                  const course = getCourseById(row.course_id);
                  if (!course) return null;
                  const progress = Math.round(
                    (row.completed_modules.length / course.modules.length) * 100
                  );
                  const colors = ACCENT_COLORS[course.accent];
                  return (
                    <div key={`${row.user_id}-${row.course_id}-${i}`} className="flex items-center gap-4 px-4 py-3">
                      <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-body text-xs sora-semibold shrink-0">
                        {(profiles.get(row.user_id) || "?")[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-body text-sm sora-medium truncate">
                          {profiles.get(row.user_id) || "Unknown user"}
                        </p>
                        <p className="font-body text-xs text-muted-foreground truncate">{course.title}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${colors.bar}`} style={{ width: `${progress}%` }} />
                        </div>
                        <span className="font-body text-xs sora-semibold w-8 text-right">{progress}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminCoursesView;
