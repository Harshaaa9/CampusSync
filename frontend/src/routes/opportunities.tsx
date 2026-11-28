import { createFileRoute } from "@tanstack/react-router";
import { OpportunitiesPage } from "@/components/campus/pages";

export const Route = createFileRoute("/opportunities")({
  head: () => ({
    meta: [
      { title: "Opportunities | CampusSync" },
      {
        name: "description",
        content: "Explore opportunities published by your college.",
      },
      { property: "og:title", content: "Opportunities | CampusSync" },
      {
        property: "og:description",
        content: "Explore opportunities published by your college.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OpportunitiesPage,
});
