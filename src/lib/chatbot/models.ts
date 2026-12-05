import "server-only";

import { RULES_REMINDER } from "./prompt";

/**
 * The AI models behind the assistant, called over plain REST with streaming.
 *
 * A reply tries a short chain: if a model is rate-limited, failing, or slow to start answering,
 * the next takes over. Groq comes first: openai/gpt-oss-20b is the cheapest and fastest model we
 * tested ($0.17 / $0.36 per 1M input / output tokens, ~1000 tokens/s, first words in ~1s), and
 * Groq caches our long, unchanging instructions (half price, not counted against rate limits).
 * Gemini, a different provider, is the safety net if Groq itself is down. A provider whose key
 * isn't set is skipped.
 */

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

type Provider = "groq" | "gemini";

interface ModelOption {
  provider: Provider;
  id: string;
  /** Gemini 3 models take a thinking level; a lower one answers sooner. */
  thinkingLevel?: "low" | "high";
}

const MODELS: ModelOption[] = [
  { provider: "groq", id: "openai/gpt-oss-20b" },
  { provider: "groq", id: "openai/gpt-oss-120b" },
  { provider: "gemini", id: "gemini-3.5-flash-lite" },
  { provider: "gemini", id: "gemini-3.1-flash-lite", thinkingLevel: "low" },
];

const KEYS: Record<Provider, string | undefined> = {
  groq: process.env.GROQ_API_KEY,
  gemini: process.env.GEMINI_API_KEY,
};

/** How long a model may take to send its first words before the next model is tried. */
const FIRST_TOKEN_TIMEOUT_MS = 9000;
const MAX_OUTPUT_TOKENS = 1024; // replies are short; the headroom is for the model's hidden reasoning

export class ChatUnavailableError extends Error {}

function request(model: ModelOption, key: string, system: string, turns: ChatTurn[]): { url: string; headers: Record<string, string>; body: unknown } {
  if (model.provider === "groq") {
    return {
      url: "https://api.groq.com/openai/v1/chat/completions",
      headers: { Authorization: `Bearer ${key}` },
      body: {
        model: model.id,
        stream: true,
        temperature: 0.5,
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        reasoning_effort: "low",
        include_reasoning: false,
        messages: [
          { role: "system", content: system },
          ...turns.map((turn) => ({ role: turn.role, content: turn.content })),
          { role: "system", content: RULES_REMINDER },
        ],
      },
    };
  }
  return {
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model.id}:streamGenerateContent?alt=sse`,
    headers: { "x-goog-api-key": key },
    body: {
      systemInstruction: { parts: [{ text: `${system}\n\n${RULES_REMINDER}` }] },
      contents: turns.map((turn) => ({ role: turn.role === "assistant" ? "model" : "user", parts: [{ text: turn.content }] })),
      generationConfig: {
        maxOutputTokens: MAX_OUTPUT_TOKENS,
        ...(model.thinkingLevel ? { thinkingConfig: { thinkingLevel: model.thinkingLevel } } : {}),
      },
    },
  };
}

/** The visible text in one streamed event (reasoning is never passed on). */
function textOf(provider: Provider, event: Record<string, unknown>): string {
  if (provider === "groq") {
    const choices = (event.choices ?? []) as { delta?: { content?: string } }[];
    return choices.map((choice) => choice.delta?.content ?? "").join("");
  }
  const candidates = (event.candidates ?? []) as { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  return (candidates[0]?.content?.parts ?? []).filter((part) => !part.thought && part.text).map((part) => part.text).join("");
}

/** Streams the reply's text. Throws ChatUnavailableError if no model could answer. */
export async function* streamReply(system: string, turns: ChatTurn[], signal?: AbortSignal): AsyncGenerator<string> {
  const available = MODELS.filter((model) => KEYS[model.provider]);
  if (!available.length) throw new ChatUnavailableError("No AI key is set (GROQ_API_KEY or GEMINI_API_KEY in .env).");

  for (const model of available) {
    if (signal?.aborted) return;
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort);
    const timer = setTimeout(abort, FIRST_TOKEN_TIMEOUT_MS);
    let started = false;

    try {
      const { url, headers, body } = request(model, KEYS[model.provider]!, system, turns);
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        console.warn(`[chat] ${model.id} answered ${response.status}; trying the next model.`);
        continue;
      }

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const data = line.replace(/^data:\s?/, "").trim();
          if (!line.startsWith("data:") || !data.startsWith("{")) continue;
          const text = textOf(model.provider, JSON.parse(data));
          if (!text) continue;
          if (!started) {
            started = true;
            clearTimeout(timer);
          }
          yield text;
        }
      }
      if (started) return;
      console.warn(`[chat] ${model.id} sent no text; trying the next model.`);
    } catch (error) {
      // Once words have reached the visitor, switching models would repeat them; stop here.
      if (started) throw error;
      if (signal?.aborted) return;
      console.warn(`[chat] ${model.id} failed (${(error as Error).name}); trying the next model.`);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  }
  throw new ChatUnavailableError("No model could answer.");
}
