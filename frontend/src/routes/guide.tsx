import { createFileRoute } from "@tanstack/react-router";
import { GuidePage } from "@/components/campus/pages";

export const Route = createFileRoute("/guide")({
  head: () => ({
    meta: [
      { title: "My Campus Guide | CampusSync" },
      {
        name: "description",
        content: "Ask questions using verified campus information configured by your college.",
      },
      { property: "og:title", content: "My Campus Guide | CampusSync" },
      {
        property: "og:description",
        content: "Ask questions using verified campus information configured by your college.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GuidePage,
});
