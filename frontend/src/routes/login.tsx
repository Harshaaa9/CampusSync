import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/campus/login-page";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in | CampusSync" },
      {
        name: "description",
        content: "Sign in or create a verified CampusSync student account.",
      },
    ],
  }),
  component: LoginPage,
});
