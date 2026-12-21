import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { linkName, safeLink } from "@/lib/chatbot/config";

/*
 * Renders the assistant's replies: paragraphs, "- " bullet lists, **bold** and [links](/page).
 * Only our own pages and channels become links; anything else stays plain text.
 * The assistant is asked to write named links, but sometimes gives a bare route or address
 * ("/contact", "https://wa.me/..."). Those become named links too, so nobody has to type one in.
 */

const LINK_CLASS =
  "font-medium text-[#5A43C0] underline decoration-[#7057D9]/30 underline-offset-[3px] transition-colors hover:decoration-[#7057D9] focus-visible:rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7057D9]";

const ROUTE = String.raw`\/(?:(?:contact|services|case-studies|insights|intro|about|how-we-work|industries|testimonials|portfolio)(?![\w-])(?:\/[\w-]+)*(?:#[\w-]+)?|#[\w-]+)`;
const PHONE = String.raw`\+?91[\s-]?97247[\s-]?80021`;
const WHATSAPP = String.raw`https:\/\/wa\.me\/919724780021`;

/** "our contact page: /contact" and "+91 … (https://wa.me/…)" say the same thing twice: make each one link. */
const PAGE_THEN_ROUTE = new RegExp(String.raw`\b((?:our|the)\s+(?:[\w'’-]+\s+){1,3}page)\s*(?::|\(|–|-|\bat\b)\s*\x60?(${ROUTE})\x60?\)?`, "gi");
const PHONE_THEN_WHATSAPP = new RegExp(String.raw`(${PHONE})\s*(?::|\(|–|-)\s*(${WHATSAPP})\/?\)?`, "g");
const mergeRepeats = (text: string) => text.replace(PAGE_THEN_ROUTE, "[$1]($2)").replace(PHONE_THEN_WHATSAPP, "[$1]($2)");

/** Bold, [label](address), our email, then bare web addresses, routes and our phone number. */
const INLINE = new RegExp(
  String.raw`\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(info@21spheres\.com)|\x60?((?:https?:\/\/|(?:www\.)?21spheres\.com\/)[^\s)\]\x60*]+|${ROUTE})\x60?|(${PHONE})`,
  "g",
);
const IS_ADDRESS = /^(?:https?:\/\/|www\.|\/|mailto:|tel:|21spheres\.com)/i;

function inline(text: string, onNavigate: () => void): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    last = match.index + match[0].length;
    const key = match.index;
    const [whole, bold, label, address, email, bare, phone] = match;
    if (bold !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-[#171717]">
          {inline(bold, onNavigate)}
        </strong>,
      );
      continue;
    }
    // A slash in the middle of a word ("sales/services") is not a route
    if (bare?.startsWith("/") && /[\w/]/.test(text[match.index - 1] ?? "")) {
      nodes.push(whole);
      continue;
    }
    // A bare web address at the end of a sentence shouldn't swallow the full stop
    const tail = bare?.match(/[.,;:!?'"]+$/)?.[0] ?? "";
    const target = bare?.slice(0, bare.length - tail.length).replace(/^(?=(?:www\.)?21spheres)/i, "https://");
    const link = safeLink(address ?? target ?? (email ? `mailto:${email}` : "tel:+919724780021"));
    if (!link) {
      nodes.push(label ?? whole);
      continue;
    }
    const written = label?.replace(/\*\*|`/g, "").trim();
    const name = written && !IS_ADDRESS.test(written) ? written : (email ?? phone ?? linkName(link.href));
    if (link.kind === "internal")
      nodes.push(
        <Link key={key} href={link.href} onClick={onNavigate} className={LINK_CLASS}>
          {name}
        </Link>,
      );
    else
      nodes.push(
        <a key={key} href={link.href} target={link.href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className={LINK_CLASS}>
          {name}
        </a>,
      );
    if (tail) nodes.push(tail);
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

const BULLET = /^\s*[-*•]\s+/;

export function ChatMessageText({ text, onNavigate }: { text: string; onNavigate: () => void }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const raw of mergeRepeats(text).split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      blocks.push({ list: false, lines: [] });
      continue;
    }
    const list = BULLET.test(line);
    const current = blocks[blocks.length - 1];
    if (list && current?.list) current.lines.push(line.replace(BULLET, ""));
    else blocks.push({ list, lines: [list ? line.replace(BULLET, "") : line] });
  }

  return (
    <div className="space-y-2.5">
      {blocks
        .filter((block) => block.lines.length)
        .map((block, index) =>
          block.list ? (
            <ul key={index} className="space-y-1.5">
              {block.lines.map((line, item) => (
                <li key={item} className="relative pl-4 before:absolute before:left-0.5 before:top-[0.62em] before:h-1 before:w-1 before:rounded-full before:bg-[#7057D9]/70">
                  {inline(line, onNavigate)}
                </li>
              ))}
            </ul>
          ) : (
            <Fragment key={index}>
              {block.lines.map((line, item) => (
                <p key={item}>{inline(line, onNavigate)}</p>
              ))}
            </Fragment>
          ),
        )}
    </div>
  );
}
