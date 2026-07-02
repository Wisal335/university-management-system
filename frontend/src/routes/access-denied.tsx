import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/access-denied")({
  head: () => ({ meta: [{ title: "Access Denied" }] }),
  component: AccessDenied,
});

function AccessDenied() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to access this resource.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to="/"><Button variant="outline">Home</Button></Link>
          <Link to="/login"><Button>Login</Button></Link>
        </div>
      </div>
    </div>
  );
}
