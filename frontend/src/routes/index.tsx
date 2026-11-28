import { createFileRoute } from "@tanstack/react-router";
import { Dashboard, campusImage } from "@/components/campus/pages";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | CampusSync" },
      {
        name: "description",
        content: "Your campus at a glance: schedules, announcements, people, and opportunities.",
      },
      { property: "og:title", content: "Dashboard | CampusSync" },
      {
        property: "og:description",
        content: "Your campus at a glance: schedules, announcements, people, and opportunities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: campusImage },
      { name: "twitter:image", content: campusImage },
    ],
  }),
  component: Dashboard,
});
