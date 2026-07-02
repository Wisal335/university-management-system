import { createFileRoute, Link } from "@tanstack/react-router";
import { GraduationCap, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — University Management System" },
      { name: "description", content: "A modern, secure portal that unifies academic operations for administrators, teachers, and students." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/30">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-primary" />
            <span className="font-bold">UniPortal</span>
          </Link>
          <Link to="/"><Button variant="ghost" size="sm"><ArrowLeft className="mr-2 h-4 w-4" />Home</Button></Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-4xl font-bold tracking-tight">About UniPortal</h1>
        <p className="mt-6 text-lg text-muted-foreground">
          UniPortal is a modern University Management System designed to streamline academic
          operations across an entire institution. It brings administrators, teachers, and
          students into a single, secure platform with a clean and intuitive experience.
        </p>
        <div className="mt-10 space-y-6 text-muted-foreground">
          <p>
            Administrators manage admins, students, teachers, subjects, enrollments, and
            transcripts — with rich analytics that surface the metrics that matter most.
          </p>
          <p>
            Teachers see their assigned subjects, the students enrolled, and can record
            internal, mid, and final marks while keeping a real-time view of student progress.
          </p>
          <p>
            Students can review their profile, enrolled subjects, latest marks, and download
            their official transcript including GPA, CGPA, and promotion status.
          </p>
          <p>
            The platform is responsive, fast, and built with security in mind — role-based
            access, JWT authentication, and secure password flows including automated email
            delivery for newly issued credentials.
          </p>
        </div>
      </main>
    </div>
  );
}
