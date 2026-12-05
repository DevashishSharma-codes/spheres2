/**
 * Extra facts for the chat assistant that aren't on the website (pricing policy, NDAs, team, hours…).
 * Write plain facts or Q&A under a heading. Empty sections are skipped, so unfilled ones cost
 * nothing. If something here contradicts the website, the assistant trusts this file.
 * No code changes are needed: edit, commit and deploy.
 */
export const CHATBOT_EXTRA_INFO: { heading: string; text: string }[] = [
  { heading: "Pricing and quotes", text: "" },
  { heading: "Engagement models", text: "" },
  { heading: "Team and size", text: "" },
  { heading: "Working hours and response time", text: "" },
  { heading: "Confidentiality and NDAs", text: "" },
  { heading: "Careers and hiring", text: "" },
  { heading: "Support and maintenance plans", text: "" },
  {
    // From Deo's chatbot knowledge (21Spheres/21-spheres-website-bot); please confirm with the team.
    heading: "AI model providers in the Futureogy astrology products",
    text: [
      "Futureogy's AI features are built by 21 Spheres. Model providers per feature:",
      "- Maharishi (Vedic astrology guide): Claude (Anthropic)",
      "- Love Guru (relationship counselling): Claude (Anthropic)",
      "- Sankhya: Claude (Anthropic)",
      "- Dream Interpretation: Claude (Anthropic)",
      "- Maya, Daily Ritual, Kundli, Compatibility: provider not specified; say we don't have that detail and point to the contact page.",
    ].join("\n"),
  },
  { heading: "Corrections to the website", text: "" },
];
