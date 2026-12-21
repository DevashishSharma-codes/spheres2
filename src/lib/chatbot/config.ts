/** Chat assistant settings shared by the server and the chat window. Safe to import in the browser. */

/** The assistant's name, as visitors see it. */
export const ASSISTANT_NAME = "21 Spheres";

/** The longest message a visitor can send (the server enforces it too). */
export const MAX_MESSAGE_CHARS = 800;

/**
 * Links the assistant may show as clickable: our own pages, plus our own channels elsewhere.
 * Anything else it writes as a link is shown as plain text.
 */
const OWN_CHANNELS = [
  /^mailto:info@21spheres\.com$/,
  /^tel:\+?919724780021$/,
  /^https:\/\/wa\.me\/919724780021\/?$/,
  /^https:\/\/calendar\.google\.com\/calendar\/appointments\//,
  /^https:\/\/(www\.)?linkedin\.com\/company\/21spheres\/?$/,
  /^https:\/\/(www\.)?instagram\.com\/21_spheres\/?$/,
  /^https:\/\/(www\.)?x\.com\/21Spheres\/?$/,
  /^https:\/\/(www\.)?facebook\.com\/profile\.php\?id=61570321127336$/,
];

export type SafeLink = { kind: "internal" | "external"; href: string } | null;

export function safeLink(href: string): SafeLink {
  // A full link to our own site ("https://www.21spheres.com/insights/…") becomes an in-site path
  const url = href.trim().replace(/^https?:\/\/(www\.)?21spheres\.com(?=\/|$)/i, "") || "/";
  if (/^\/(?!\/)/.test(url)) return { kind: "internal", href: url };
  if (OWN_CHANNELS.some((pattern) => pattern.test(url))) return { kind: "external", href: url };
  return null;
}

/** What a link is called when the assistant gives only its address: a visitor never sees a raw route. */
const PAGE_NAMES: Record<string, string> = {
  "/": "our home page",
  "/contact": "our contact page",
  "/services": "our services",
  "/case-studies": "our case studies",
  "/portfolio": "our case studies",
  "/insights": "our insights",
  "/insights/founders-note": "the Founder's Note",
  "/intro": "our intro video",
  "/about": "about us",
  "/#about": "about us",
  "/how-we-work": "how we work",
  "/#how-we-work": "how we work",
  "/industries": "the industries we serve",
  "/#industries": "the industries we serve",
  "/testimonials": "what clients say",
  "/#testimonials": "what clients say",
};
const CHANNEL_NAMES: [RegExp, string][] = [
  [/^mailto:/, "info@21spheres.com"],
  [/^tel:/, "+91 97247 80021"],
  [/wa\.me/, "WhatsApp"],
  [/calendar\.google/, "our booking calendar"],
  [/linkedin/, "LinkedIn"],
  [/instagram/, "Instagram"],
  [/facebook/, "Facebook"],
  [/x\.com/, "X"],
];
const ACRONYMS = /\b(ai|llm|rag|saas|crm|erp|ui|ux|iot|api)\b/gi;

export function linkName(href: string): string {
  const path = href.replace(/(.)\/$/, "$1");
  if (PAGE_NAMES[path]) return PAGE_NAMES[path];
  if (!path.startsWith("/")) return CHANNEL_NAMES.find(([pattern]) => pattern.test(path))?.[1] ?? path;
  // A deeper page: its slug, read as words ("/services/llm-integration" is "LLM Integration")
  const slug = path.split(/[/#]/).pop() ?? "";
  return slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(ACRONYMS, (word) => (word.toLowerCase() === "saas" ? "SaaS" : word.toUpperCase()));
}

/**
 * Room the chat capsule takes in the bottom-right corner (its width plus a 12px gap): the intro video
 * window sits this far to its left. Matches the capsule's classes (44px on phones, 48px above).
 */
export const chatLauncherSpace = (viewportWidth: number) => (viewportWidth < 640 ? 44 + 12 : 48 + 12);
