import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardLayout, type NavItem } from "@/components/DashboardLayout";
import { LayoutDashboard, BookOpen, Users, ClipboardEdit, BarChart3, Settings } from "lucide-react";

const items: NavItem[] = [
  { label: "Dashboard", to: "/teacher/dashboard", icon: LayoutDashboard },
  { label: "Assigned Subjects", to: "/teacher/assigned-subjects", icon: BookOpen },
  { label: "Students", to: "/teacher/students", icon: Users },
  { label: "Enter Marks", to: "/teacher/marks", icon: ClipboardEdit },
  { label: "Student Performance", to: "/teacher/performance", icon: BarChart3 },
  { label: "Account", to: "/teacher/account", icon: Settings },
];

export const Route = createFileRoute("/teacher")({
  component: () => (
    <ProtectedRoute roles={["teacher"]}>
      <DashboardLayout items={items} title="Teacher">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
