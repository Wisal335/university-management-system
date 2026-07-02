import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useAuth, type Role, dashboardPathFor } from "@/lib/auth";

export function ProtectedRoute({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { ready, token, role } = useAuth();
  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (!token) return <Navigate to="/login" />;
  if (roles && role && !roles.includes(role)) {
    return <Navigate to={dashboardPathFor(role)} />;
  }
  return <>{children}</>;
}
