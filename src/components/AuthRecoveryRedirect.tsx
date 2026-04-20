import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Catches Supabase password recovery tokens (and other auth callbacks) that
 * land on any route other than /auth, and forwards them — preserving the URL
 * hash — to /auth so the recovery flow can complete.
 *
 * Without this, a user clicking the reset link could land on `/` with
 * `#access_token=...&type=recovery`, get silently signed in, and bypass the
 * "set new password" form entirely.
 */
const AuthRecoveryRedirect = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    const isRecovery =
      hash.includes("type=recovery") ||
      hash.includes("type=signup") ||
      hash.includes("type=invite") ||
      hash.includes("type=magiclink") ||
      hash.includes("type=email_change");

    if (isRecovery && location.pathname !== "/auth") {
      // Preserve the hash so Supabase can parse the tokens on /auth
      navigate(`/auth${hash}`, { replace: true });
    }
  }, [location.pathname, navigate]);

  return null;
};

export default AuthRecoveryRedirect;
