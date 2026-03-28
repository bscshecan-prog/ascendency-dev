import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const AdminRouteGuard = ({ children }: { children: React.ReactNode }) => {
  const [status, setStatus] = useState<"loading" | "authorized" | "unauthorized">("loading");

  useEffect(() => {
    const check = async () => {
      // Must have been logged in via /admin/login
      if (sessionStorage.getItem("admin_session") !== "true") {
        setStatus("unauthorized");
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        sessionStorage.removeItem("admin_session");
        setStatus("unauthorized");
        return;
      }

      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin" as any);

      setStatus(roles && roles.length > 0 ? "authorized" : "unauthorized");
    };

    check();
  }, []);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="font-body text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (status === "unauthorized") {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
};

export default AdminRouteGuard;
