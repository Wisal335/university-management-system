import { createFileRoute } from "@tanstack/react-router";
import { SharedAccount } from "./admin.account";

export const Route = createFileRoute("/student/account")({
  component: () => <SharedAccount />,
});
