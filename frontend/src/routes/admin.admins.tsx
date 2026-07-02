import { createFileRoute } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/DashboardLayout";
import { ResourceForm, type Field } from "@/components/ResourceForm";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/admin/admins")({
  component: AdminsPage,
});

const STATUS = [{ value: "Active", label: "Active" }, { value: "Inactive", label: "Inactive" }];
const GENDER = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Other", label: "Other" },
];

const fields: Field[] = [
  { name: "username", label: "Username", required: true },
  { name: "password", label: "Password", type: "password", required: true },
  { name: "full_name", label: "Full name", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "phone", label: "Phone" },
  { name: "address", label: "Address", type: "textarea" },
  { name: "gender", label: "Gender", type: "select", options: GENDER },
  { name: "date_of_birth", label: "Date of birth", type: "date" },
  { name: "status", label: "Status", type: "select", options: STATUS, defaultValue: "Active" },
];

function AdminsPage() {
  return (
    <div>
      <PageHeader title="Create Admin" description="Add a new administrator to the system" />
      <Card className="bg-card/50 backdrop-blur">
        <CardContent className="pt-6">
          <ResourceForm
            fields={fields}
            submitLabel="Create Admin"
            successMessage="Admin created successfully"
            onSubmit={(values) => api.post("/admin/admins", values)}
          />
        </CardContent>
      </Card>
    </div>
  );
}
