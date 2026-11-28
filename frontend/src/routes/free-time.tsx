import { createFileRoute } from "@tanstack/react-router";
import { FreeTimePage } from "@/components/campus/pages";

export const Route = createFileRoute("/free-time")({
  head: () => ({
    meta: [
      { title: "Free-Time Match | CampusSync" },
      {
        name: "description",
        content:
          "Find study sessions, low-key meetups, and activities that fit your lecture breaks.",
      },
      { property: "og:title", content: "Free-Time Match | CampusSync" },
      {
        property: "og:description",
        content:
          "Find study sessions, low-key meetups, and activities that fit your lecture breaks.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FreeTimePage,
});
