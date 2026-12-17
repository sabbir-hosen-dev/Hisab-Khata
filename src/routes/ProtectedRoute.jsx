import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useApp } from "../contexts/AppContext";
import { errMsg } from "../services/api";
import { safeInternalPath } from "../utils/url";

export const Spinner = () => (
  <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-600 border-t-transparent" />
  </div>
);
function BootError({
  error,
  onRetry,
  onLogout,
  title = "সার্ভারের সাথে সংযোগ হয়নি",
}) {
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="card max-w-sm space-y-3 p-6 text-center text-sm">
        <h1 className="text-lg font-bold text-brand-600">{title}</h1>
        <p className="text-gray-600 dark:text-gray-300">{errMsg(error)}</p>
        <button
          type="button"
          className="btn btn-primary w-full"
          onClick={onRetry}
        >
          আবার চেষ্টা করুন
        </button>
        <button
          type="button"
          className="btn btn-ghost w-full"
          onClick={onLogout}
        >
          লগআউট
        </button>
      </div>
    </div>
  );
}
export default function ProtectedRoute({ children }) {
  const { status, syncError, retrySync, logout } = useAuth();
  const { ready, error, boot } = useApp();
  const location = useLocation();
  if (status === "initializing" || status === "synchronizing")
    return <Spinner />;
  if (status === "unauthenticated")
    return <Navigate to="/login" state={{ from: location }} replace />;
  if (status === "error")
    return (
      <BootError
        title="প্রোফাইল প্রস্তুত করা যায়নি"
        error={syncError}
        onRetry={retrySync}
        onLogout={logout}
      />
    );
  if (!ready)
    return error ? (
      <BootError error={error} onRetry={boot} onLogout={logout} />
    ) : (
      <Spinner />
    );
  return children;
}
export function PublicOnly({ children }) {
  const { status } = useAuth();
  const loc = useLocation();
  if (status === "initializing" || status === "synchronizing")
    return <Spinner />;
  const f = loc.state?.from;
  const dest = safeInternalPath(
    `${f?.pathname || ""}${f?.search || ""}${f?.hash || ""}`,
    "/",
  );
  return status === "unauthenticated" ? (
    children
  ) : (
    <Navigate to={dest} replace />
  );
}
