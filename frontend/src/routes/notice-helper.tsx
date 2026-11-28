import { createFileRoute } from "@tanstack/react-router";
import { NoticeHelperPage } from "@/components/campus/pages";

export const Route = createFileRoute("/notice-helper")({
  head: () => ({
    meta: [
      { title: "AI Notice Helper | CampusSync" },
      {
        name: "description",
        content:
          "Use AI to summarize college notices, identify important dates, and clarify next steps.",
      },
      { property: "og:title", content: "AI Notice Helper | CampusSync" },
      {
        property: "og:description",
        content:
          "Use AI to summarize college notices, identify important dates, and clarify next steps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NoticeHelperPage,
});
