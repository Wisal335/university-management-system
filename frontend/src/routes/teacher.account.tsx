import { createFileRoute } from "@tanstack/react-router";
import { SharedAccount } from "./admin.account";

export const Route = createFileRoute("/teacher/account")({
  component: () => <SharedAccount />,
});
