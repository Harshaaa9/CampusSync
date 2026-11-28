import { createFileRoute } from "@tanstack/react-router";
import { UpdatesPage } from "@/components/campus/pages";

export const Route = createFileRoute("/updates")({
  head: () => ({
    meta: [
      { title: "College Updates | CampusSync" },
      {
        name: "description",
        content: "Stay up to date with campus notices, deadlines, and announcements.",
      },
      { property: "og:title", content: "College Updates | CampusSync" },
      {
        property: "og:description",
        content: "Stay up to date with campus notices, deadlines, and announcements.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UpdatesPage,
});
