import { createFileRoute } from "@tanstack/react-router";
import { PeoplePage } from "@/components/campus/pages";

export const Route = createFileRoute("/people")({
  head: () => ({
    meta: [
      { title: "Find Your People | CampusSync" },
      {
        name: "description",
        content: "Connect with students who have chosen to make their profiles discoverable.",
      },
      { property: "og:title", content: "Find Your People | CampusSync" },
      {
        property: "og:description",
        content: "Connect with students who have chosen to make their profiles discoverable.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PeoplePage,
});
