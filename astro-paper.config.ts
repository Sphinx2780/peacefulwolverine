import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://peacefulwolverine.com/",
    title: "Peaceful Wolverine",
    description: "The personal blog of writer Gordon A. Edgar — daily writing, short stories, and assorted ideas.",
    author: "Gordon A. Edgar",
    profile: "https://peacefulwolverine.com/",
    ogImage: "default-og.jpg",
    lang: "en",
    timezone: "America/Regina",
    dir: "ltr",
  },
  posts: {
    perPage: 4,
    perIndex: 4,
    scheduledPostMargin: 15 * 60 * 1000,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: true,
    showBackButton: true,
    editPost: {
      enabled: false,
      },
    search: "pagefind",
  },
  socials: [
    { name: "mail", url: "mailto:gordon@peacefulwolverine.com" },
  ],
  shareLinks: [
    { name: "facebook", url: "https://www.facebook.com/sharer.php?u=" },
    { name: "mail", url: "mailto:?subject=From%20Peaceful%20Wolverine&body=" },
  ],
});
