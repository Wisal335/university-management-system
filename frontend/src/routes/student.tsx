import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardLayout, type NavItem } from "@/components/DashboardLayout";
import { LayoutDashboard, User, BookOpen, Bookmark, ClipboardList, FileText, Settings } from "lucide-react";

const items: NavItem[] = [
  { label: "Dashboard", to: "/student/dashboard", icon: LayoutDashboard },
  { label: "Profile", to: "/student/profile", icon: User },
  { label: "My Subjects", to: "/student/subjects", icon: BookOpen },
  { label: "Current Subjects", to: "/student/current-subjects", icon: Bookmark },
  { label: "Marks", to: "/student/marks", icon: ClipboardList },
  { label: "Transcript", to: "/student/transcript", icon: FileText },
  { label: "Account", to: "/student/account", icon: Settings },
];

export const Route = createFileRoute("/student")({
  component: () => (
    <ProtectedRoute roles={["student"]}>
      <DashboardLayout items={items} title="Student">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
