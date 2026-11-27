import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prashnex — Practice. Perform. Progress.",
    short_name: "Prashnex",
    description: "MCQ exam preparation for Nepal. Practice, timed mocks, and honest progress.",
    start_url: "/en",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3f0e7",
    theme_color: "#20372d",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      { name: "Practice", url: "/en/practice" },
      { name: "Exams", url: "/en/exams" },
    ],
  };
}
