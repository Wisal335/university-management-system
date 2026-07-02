import { createFileRoute, Outlet } from "@tanstack/react-router";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardLayout, type NavItem } from "@/components/DashboardLayout";
import {
  LayoutDashboard, Shield, Users, GraduationCap, BookOpen,
  ClipboardList, UserCheck, FileText, UsersRound, BarChart3, Settings,
} from "lucide-react";

const items: NavItem[] = [
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutDashboard },

  { label: "Admins", to: "/admin/admins", icon: Shield },

  { label: "Students", to: "/admin/students", icon: GraduationCap },

  { label: "Teachers", to: "/admin/teachers", icon: Users },

  { label: "Subjects", to: "/admin/subjects", icon: BookOpen },

  { label: "Enrollments", to: "/admin/enrollments", icon: ClipboardList },

  { label: "Teacher Assignments", to: "/admin/teacher-assignments", icon: UserCheck },

  { label: "Transcripts", to: "/admin/transcripts", icon: FileText },

  // NEW SETUP MODULE
  { label: "Departments", to: "/admin/departments", icon: BookOpen },

  { label: "Sessions", to: "/admin/sessions", icon: Settings },

  { label: "Users", to: "/admin/users", icon: UsersRound },

  { label: "Analytics", to: "/admin/analytics", icon: BarChart3 },

  { label: "Account", to: "/admin/account", icon: Settings },
];

export const Route = createFileRoute("/admin")({
  component: () => (
    <ProtectedRoute roles={["admin"]}>
      <DashboardLayout items={items} title="Admin">
        <Outlet />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
