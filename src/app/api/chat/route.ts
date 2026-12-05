import { COMPANY_EMAIL, COMPANY_PHONE } from "@/content/company";
import { ChatUnavailableError, streamReply, type ChatTurn } from "@/lib/chatbot/models";
import { MAX_MESSAGE_CHARS } from "@/lib/chatbot/config";
import { systemPrompt } from "@/lib/chatbot/prompt";

/**
 * POST /api/chat — { messages: { role: "user" | "assistant", content: string }[] }
 * Streams the assistant's reply as plain text.
 */

/** Only the latest turns go to the model: enough to follow the conversation, and it saves quota. */
const MAX_TURNS = 12;

// Per-visitor limits, so one visitor can't use up the free daily quota for everyone.
// Kept in memory: this holds per server instance (fine on one server; on serverless, each
// instance counts on its own, so move this to a shared store like Upstash if traffic grows).
const LIMITS = [
  { windowMs: 10 * 60_000, max: 20 },
  { windowMs: 24 * 60 * 60_000, max: 80 },
];
const hits = new Map<string, number[]>();

function rateLimited(visitor: string) {
  const now = Date.now();
  const longest = Math.max(...LIMITS.map((limit) => limit.windowMs));
  const recent = (hits.get(visitor) ?? []).filter((time) => now - time < longest);
  const blocked = LIMITS.some((limit) => recent.filter((time) => now - time < limit.windowMs).length >= limit.max);
  if (!blocked) recent.push(now);
  hits.set(visitor, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) if (!times.some((time) => now - time < longest)) hits.delete(key);
  }
  return blocked;
}

const FALLBACK_REPLY = `Sorry, I can't answer right now. The team is happy to help directly: email ${COMPANY_EMAIL}, WhatsApp ${COMPANY_PHONE.label}, or book a call at [/contact](/contact).`;

/** The model's built-in refusal line, and the warmer openers that replace it. */
const STOCK_REFUSAL = /^\s*I[\u2019']m sorry,?\s+but\s+I\s+can(?:not|[\u2019']t)\s+(?:help|assist)\s+with\s+(?:that|this)(?:\s+request)?\.?/i;
const WARM_DECLINES = [
  "That's outside what I can help with here.",
  "That one's beyond what I'm here for.",
  "I'll have to pass on that one.",
  "That's not something I can help with in this chat.",
];
const HELP_LINE = "I'm here for anything about 21 Spheres: our services, our work, or how we'd approach your project.";

const CODE_NOTE =
  "Code is something our team writes for clients rather than something I share in chat. If you have a project in mind, I'm happy to tell you how we'd approach it, or you can reach the team on [our contact page](/contact).";

function plain(text: string, status = 200) {
  return new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

function parseTurns(body: unknown): ChatTurn[] | null {
  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 50) return null;
  const turns: ChatTurn[] = [];
  for (const message of messages) {
    const role = (message as ChatTurn)?.role;
    const content = (message as ChatTurn)?.content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.trim().slice(0, role === "user" ? MAX_MESSAGE_CHARS : 4000);
    if (text) turns.push({ role, content: text });
  }
  // The model expects the conversation to start with the visitor and end with their question.
  const recent = turns.slice(-MAX_TURNS);
  while (recent.length && recent[0].role !== "user") recent.shift();
  if (!recent.length || recent[recent.length - 1].role !== "user") return null;
  return recent;
}

/** Development only: shows exactly what the model is given (instructions + knowledge), for review. */
export async function GET() {
  if (process.env.NODE_ENV !== "development") return plain("Not found.", 404);
  return plain(systemPrompt());
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return plain("Invalid request.", 400);
  }
  const turns = parseTurns(body);
  if (!turns) return plain("Invalid request.", 400);

  const visitor = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "local";
  if (rateLimited(visitor)) {
    return plain(
      `You've sent a lot of messages in a short time, so I need a short break. Meanwhile, the team is reachable at ${COMPANY_EMAIL} or on WhatsApp at ${COMPANY_PHONE.label}.`,
      429,
    );
  }

  const encoder = new TextEncoder();
  const reply = streamReply(systemPrompt(), turns, request.signal);
  // Two output guards, applied as the reply streams:
  //  - The assistant never shares code: if a reply starts a code block, it stops there and closes
  //    with a friendly note. A trailing "`" or "``" is held back until we know it isn't one.
  //  - The model's stock refusal ("I'm sorry, but I can't help with that.") becomes a warmer opener
  //    in our voice. The first few words are held back until it's clear whether it's there.
  const opener = WARM_DECLINES[Math.floor(Math.random() * WARM_DECLINES.length)];
  const shown = (raw: string, finished: boolean) => {
    const stock = raw.match(STOCK_REFUSAL);
    if (!stock) return raw;
    const rest = raw.slice(stock[0].length).trimStart();
    return `${opener}${rest ? ` ${rest}` : finished ? ` ${HELP_LINE}` : ""}`;
  };
  let text = "";
  let sentUpTo = 0;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        // Keep reading until there's something to send (or the reply ends)
        while (true) {
          const { value, done } = await reply.next();
          if (!done) text += value;
          if (!done && text.length < 60 && sentUpTo === 0) continue;
          const display = shown(text, Boolean(done));
          const fence = display.indexOf("```");
          if (fence >= 0) {
            controller.enqueue(encoder.encode(display.slice(sentUpTo, fence).trimEnd() + (fence > 0 ? "\n\n" : "") + CODE_NOTE));
            controller.close();
            void reply.return(undefined);
            return;
          }
          const safe = done ? display.length : display.length - (display.match(/`{1,2}$/)?.[0].length ?? 0);
          if (safe > sentUpTo) {
            controller.enqueue(encoder.encode(display.slice(sentUpTo, safe)));
            sentUpTo = safe;
          }
          if (done) controller.close();
          return;
        }
      } catch (error) {
        if (!(error instanceof ChatUnavailableError)) console.error("[chat]", error);
        // If the reply broke off midway, end it there rather than tacking an apology onto half a sentence.
        if (!text) controller.enqueue(encoder.encode(FALLBACK_REPLY));
        controller.close();
      }
    },
    cancel() {
      void reply.return(undefined);
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
