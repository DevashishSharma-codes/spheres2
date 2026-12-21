"use client";

import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import { ArrowUp, Cpu, MousePointer2, Rocket, RotateCcw, Workflow, X, type LucideIcon } from "lucide-react";
import { PillArrow, pillClassName } from "@/components/ui/PillLink";
import { LOGO_VIEW, MARK_BOX, MARK_DOTS, MARK_SIZE, TAGLINE_PATH, WORDMARK_PATH } from "@/components/layout/logoShapes";

type AnniversaryPage = "home" | "contact";

/** Remembered for this visit only (sessionStorage), so the pop-up greets every new visit to the site
    but doesn't nag while someone browses. Each page keeps its own note, so closing it on the home
    page doesn't stop it reappearing on Contact Us. */
const storageKey = (page: AnniversaryPage) => `anniversary-3y-dismissed-${page}`;
/** The offer stops showing after this date, so the pop-up retires on its own. */
const OFFER_ENDS = new Date("2027-01-31T23:59:59");
/** Let the page settle before the pop-up arrives. */
const OPEN_DELAY_MS = 2200;
/** Where the Contact Us pop-up's button scrolls to: the booking calendar panel. */
const BOOKING_ID = "booking";

const EASE = [0.16, 1, 0.3, 1] as const;
/** The footer logo's easing, so the logo plays exactly as it does there. */
const LOGO_EASE = [0.65, 0, 0.25, 1] as const;

/* The film: seven scenes, then the end card with the offer. Durations in ms. */
const SCENE_DURATIONS = [2300, 3100, 2600, 2300, 2900, 3900, 3600];
const END = SCENE_DURATIONS.length;
const FILM_MS = SCENE_DURATIONS.reduce((sum, ms) => sum + ms, 0);
const SCENE_STARTS = SCENE_DURATIONS.map((_, i) => SCENE_DURATIONS.slice(0, i).reduce((sum, ms) => sum + ms, 0));

/* The palette: warm off-white, graphite type and the brand purple as the accent. */
const INK = "text-[#19191C]";
const MUTED = "text-[#19191C]/45";
/** The accent: a quiet gradient from light to deep brand purple. */
const GRADIENT_TEXT = "bg-gradient-to-r from-[#8E79E8] to-[#4C38BE] bg-clip-text text-transparent";
const ACCENT = GRADIENT_TEXT;
const PURPLE = "#6D54F1";

/** Fine film grain (the hero's texture, in graphite), stepped a few times a second like real film. */
const FILM_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.6 -0.62'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`;
const GRAIN_CSS = `
.anniversary-grain { animation: anniversary-grain 0.8s steps(1) infinite; }
@keyframes anniversary-grain {
  0% { transform: translate3d(0, 0, 0); }
  25% { transform: translate3d(-31px, 17px, 0); }
  50% { transform: translate3d(23px, -38px, 0); }
  75% { transform: translate3d(-12px, 44px, 0); }
}
@media (prefers-reduced-motion: reduce) { .anniversary-grain { animation: none; } }
`;

const dismissedThisVisit = (page: AnniversaryPage) => {
  try {
    return sessionStorage.getItem(storageKey(page)) === "1";
  } catch {
    return false;
  }
};

const remember = (...pages: AnniversaryPage[]) => {
  try {
    pages.forEach((page) => sessionStorage.setItem(storageKey(page), "1"));
  } catch {
    /* storage blocked: it will just show again on the next page load */
  }
};

/** A line that rises into view from behind a mask, the classic kinetic-type reveal. */
function Rise({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <span className={`-mb-[0.14em] inline-block overflow-hidden pb-[0.14em] align-bottom ${className}`}>
      <motion.span
        className="inline-block"
        initial={{ y: "110%" }}
        animate={{ y: "0%" }}
        transition={{ duration: 0.8, delay, ease: EASE }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** A hairline that draws itself from the left. */
function Hairline({ delay = 0, className = "" }: { delay?: number; className?: string }) {
  return (
    <motion.span
      aria-hidden="true"
      className={`block h-px origin-left bg-[#19191C]/15 ${className}`}
      initial={{ scaleX: 0 }}
      animate={{ scaleX: 1 }}
      transition={{ duration: 0.9, delay, ease: EASE }}
    />
  );
}

/** Each scene cuts away quickly, lifting out as the next one comes in. */
const sceneMotion = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0, y: -14, transition: { duration: 0.26, ease: [0.4, 0, 1, 1] as const } },
};
const sceneClass = "absolute inset-0 flex flex-col justify-center px-[8cqw]";

function MarkDots() {
  return (
    <>
      {MARK_DOTS.map(([cx, cy, r]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </>
  );
}

/** The logo's mark on its own, sized to the text around it. */
function Mark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${MARK_SIZE[0]} ${MARK_SIZE[1]}`} className={`shrink-0 ${className}`} fill={PURPLE}>
      <MarkDots />
    </svg>
  );
}

/* 1 · A sentence held in a selection box, its corner handles popping in. */
const HANDLES = ["left-0 top-0", "right-0 top-0", "left-0 bottom-0", "right-0 bottom-0"];

function IntroScene() {
  return (
    <motion.div {...sceneMotion} className={`${sceneClass} items-center text-center`}>
      <div className="relative px-[4cqw] py-[3.2cqw] md:px-[2.4cqw] md:py-[1.5cqw]">
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 border border-[#19191C]/25"
          initial={{ clipPath: "inset(0 50% 0 50%)" }}
          animate={{ clipPath: "inset(0 0% 0 0%)" }}
          transition={{ duration: 0.7, delay: 0.55, ease: EASE }}
        />
        {HANDLES.map((position, i) => (
          <motion.span
            key={position}
            aria-hidden="true"
            className={`absolute h-[1.8cqw] w-[1.8cqw] bg-[#19191C] md:h-[0.8cqw] md:w-[0.8cqw] ${position} ${i % 2 ? "translate-x-1/2" : "-translate-x-1/2"} ${i < 2 ? "-translate-y-1/2" : "translate-y-1/2"}`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, delay: 1 + i * 0.05, ease: [0.34, 1.56, 0.64, 1] }}
          />
        ))}
        <p className="text-[8cqw] font-light leading-[1.2] tracking-[-0.03em] md:text-[4.6cqw]">
          <Rise className={MUTED}>Three years of</Rise>{" "}
          <Rise delay={0.15}>
            <span className={`inline-flex items-center gap-[0.26em] ${INK}`}>
              <Mark className="h-[0.86em] w-[0.86em]" />
              21 Spheres
            </span>
          </Rise>
        </p>
      </div>
    </motion.div>
  );
}

/* 2 · One sentence, three endings, each with a small widget beside it. */
type Ending =
  | { text: string; kind: "toast"; icon: LucideIcon; title: string; sub: string }
  | { text: string; kind: "ring" };
const ENDINGS: Ending[] = [
  { text: "building products.", kind: "toast", icon: Rocket, title: "v1.0 shipped", sub: "Live for every user" },
  { text: "launching startups.", kind: "ring" },
  { text: "shipping AI.", kind: "toast", icon: Cpu, title: "Agent deployed", sub: "Running in production" },
];
const ENDING_MS = 950;

const widgetClass =
  "flex items-center gap-[2.6cqw] rounded-[3cqw] border border-[#19191C]/[0.08] bg-white p-[2cqw] pr-[4.5cqw] text-left shadow-[0_18px_40px_-18px_rgba(25,25,28,.35)] md:gap-[1cqw] md:rounded-[1.1cqw] md:p-[0.8cqw] md:pr-[1.8cqw]";

function EndingWidget({ ending }: { ending: Ending }) {
  if (ending.kind === "ring") {
    return (
      <div className={widgetClass}>
        <svg viewBox="0 0 40 40" className="h-[9cqw] w-[9cqw] -rotate-90 md:h-[3.4cqw] md:w-[3.4cqw]">
          <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(25,25,28,.08)" strokeWidth="5" />
          <motion.circle
            cx="20"
            cy="20"
            r="15"
            fill="none"
            stroke={PURPLE}
            strokeWidth="5"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 0.82 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
          />
        </svg>
        <span>
          <span className={`block text-[3cqw] md:text-[1.1cqw] ${MUTED}`}>Startups ignited</span>
          <span className={`block text-[5cqw] font-medium leading-tight tracking-[-0.02em] md:text-[1.9cqw] ${INK}`}>100+</span>
        </span>
      </div>
    );
  }
  const Icon = ending.icon;
  return (
    <div className={widgetClass}>
      <span className="flex h-[8.5cqw] w-[8.5cqw] items-center justify-center rounded-[2.2cqw] bg-[#6D54F1] text-white md:h-[3.2cqw] md:w-[3.2cqw] md:rounded-[0.8cqw]">
        <Icon aria-hidden="true" className="h-[50%] w-[50%]" />
      </span>
      <span>
        <span className={`block text-[3.4cqw] font-medium md:text-[1.3cqw] ${INK}`}>{ending.title}</span>
        <span className={`block text-[3cqw] md:text-[1.1cqw] ${MUTED}`}>{ending.sub}</span>
      </span>
    </div>
  );
}

function SentenceScene() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (index >= ENDINGS.length - 1) return;
    const timer = window.setTimeout(() => setIndex(index + 1), ENDING_MS);
    return () => window.clearTimeout(timer);
  }, [index]);
  const ending = ENDINGS[index];
  const widgetMotion = {
    initial: { opacity: 0, y: 10, scale: 0.92 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -8, scale: 0.96 },
    transition: { duration: 0.35, delay: 0.12, ease: EASE },
  };

  return (
    <motion.div {...sceneMotion} className={sceneClass}>
      <div className="relative md:w-[78cqw] md:self-center">
        <p className={`text-[7cqw] font-light tracking-[-0.03em] md:text-[4cqw] ${MUTED}`}>
          <Rise>For three years, we&rsquo;ve been</Rise>
        </p>
        <div className="relative mt-[1cqw] flex items-center md:mt-[0.4cqw]">
          <div className="relative h-[11cqw] flex-1 overflow-hidden md:h-[6.4cqw]">
            <AnimatePresence initial={false}>
              <motion.span
                key={ending.text}
                className={`absolute inset-y-0 left-0 flex items-center whitespace-nowrap text-[8.6cqw] font-light tracking-[-0.035em] md:text-[5.2cqw] ${index === ENDINGS.length - 1 ? ACCENT : INK}`}
                initial={{ y: "100%" }}
                animate={{ y: "0%" }}
                exit={{ y: "-100%" }}
                transition={{ duration: 0.45, ease: [0.7, 0, 0.2, 1] }}
              >
                {ending.text}
              </motion.span>
            </AnimatePresence>
          </div>
          {/* Beside the ending on wider screens */}
          <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 md:block">
            <AnimatePresence mode="wait">
              <motion.div key={index} {...widgetMotion}>
                <EndingWidget ending={ending} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        {/* Below the sentence on phones */}
        <div className="mt-[6cqw] md:hidden">
          <AnimatePresence mode="wait">
            <motion.div key={index} className="inline-block" {...widgetMotion}>
              <EndingWidget ending={ending} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

/* 3 · A clean product card, rows arriving one by one, status pills floating in over the busy ones. */
const CARD_ROWS: { name: string; pill?: { icon: LucideIcon; label: string } }[] = [
  { name: "AI platform", pill: { icon: Cpu, label: "Training models" } },
  { name: "Startup MVP" },
  { name: "SaaS dashboard", pill: { icon: Rocket, label: "Onboarding users" } },
  { name: "Mobile app" },
  { name: "Automation suite", pill: { icon: Workflow, label: "Automating ops" } },
];

function CardScene() {
  return (
    <motion.div {...sceneMotion} className={`${sceneClass} items-center`}>
      <motion.div
        className="w-[80cqw] rounded-[4cqw] border border-[#19191C]/[0.08] bg-white p-[5cqw] text-[#19191C] shadow-[0_40px_80px_-36px_rgba(25,25,28,.45)] md:w-[44cqw] md:rounded-[1.6cqw] md:p-[2.2cqw]"
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: EASE }}
      >
        <p className="text-[3cqw] font-medium text-[#19191C]/50 md:text-[1.1cqw]">Built with 21 Spheres</p>
        <div className="mt-[2cqw] md:mt-[0.8cqw]">
          {CARD_ROWS.map((row, i) => {
            const Icon = row.pill?.icon;
            return (
              <motion.div
                key={row.name}
                className="flex items-center justify-between border-b border-[#19191C]/10 py-[2.2cqw] md:py-[0.85cqw]"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 + i * 0.09, ease: EASE }}
              >
                <span className="text-[4cqw] tracking-[-0.01em] md:text-[1.55cqw]">{row.name}</span>
                {row.pill && Icon ? (
                  <motion.span
                    className="-mr-[7cqw] flex items-center gap-[1.4cqw] rounded-full border border-black/5 bg-white py-[1cqw] pl-[1.2cqw] pr-[2.6cqw] text-[2.9cqw] font-medium shadow-[0_10px_24px_-8px_rgba(25,25,28,.35)] md:-mr-[3.6cqw] md:gap-[0.5cqw] md:py-[0.4cqw] md:pl-[0.45cqw] md:pr-[1cqw] md:text-[1.05cqw]"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.75 + i * 0.12, ease: [0.34, 1.4, 0.64, 1] }}
                  >
                    <span className="flex h-[5cqw] w-[5cqw] items-center justify-center rounded-full bg-[#6D54F1] text-white md:h-[1.9cqw] md:w-[1.9cqw]">
                      <Icon aria-hidden="true" className="h-[55%] w-[55%]" />
                    </span>
                    {row.pill.label}
                  </motion.span>
                ) : (
                  <span className="flex items-center gap-[1.2cqw] text-[3cqw] font-medium text-[#573EBF] md:gap-[0.45cqw] md:text-[1.1cqw]">
                    <span className="h-[1.6cqw] w-[1.6cqw] rounded-full bg-[#6D54F1] md:h-[0.6cqw] md:w-[0.6cqw]" />
                    Live
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
        <motion.div
          className="mt-[3.5cqw] md:mt-[1.4cqw]"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.1, ease: EASE }}
        >
          <p className="text-[8cqw] font-medium leading-none tracking-[-0.04em] md:text-[3.2cqw]">100+</p>
          <p className="mt-[1cqw] text-[3cqw] text-[#19191C]/55 md:mt-[0.4cqw] md:text-[1.1cqw]">startups ignited since 2023</p>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

/* 4 · Three years of work as an activity grid, filling in from 2023 to 2026. */
const GRID_COLS = 36;
const GRID_ROWS = 7;
const CELL_SHADES = ["bg-[#19191C]/[0.06]", "bg-[#DDD5FA]", "bg-[#B9A6FF]", "bg-[#8E79E8]", "bg-[#6D54F1]"];
/** A fixed pattern, busier as the years go on. */
const cellLevel = (row: number, col: number) => {
  const noise = (col * 37 + row * 61 + col * row * 13) % 7;
  return Math.max(0, Math.min(4, Math.round(noise / 2.2 + col / 14 - 0.6)));
};

function HeatmapScene() {
  return (
    <motion.div {...sceneMotion} className={`${sceneClass} items-center`}>
      <div>
        <p className="text-[7cqw] font-light tracking-[-0.03em] md:text-[3.6cqw]">
          <Rise className={INK}>Three years of</Rise> <Rise delay={0.1}><span className={ACCENT}>shipping.</span></Rise>
        </p>
        <div className="mt-[5cqw] flex gap-[0.9cqw] md:mt-[2.2cqw] md:gap-[0.36cqw]">
          {Array.from({ length: GRID_COLS }, (_, col) => (
            <motion.div
              key={col}
              className={`flex-col gap-[0.9cqw] md:flex md:gap-[0.36cqw] ${col < GRID_COLS / 2 ? "hidden" : "flex"}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 + col * 0.026 }}
            >
              {Array.from({ length: GRID_ROWS }, (_, row) => (
                <span key={row} className={`block h-[3.5cqw] w-[3.5cqw] rounded-[0.6cqw] md:h-[1.5cqw] md:w-[1.5cqw] md:rounded-[0.25cqw] ${CELL_SHADES[cellLevel(row, col)]}`} />
              ))}
            </motion.div>
          ))}
        </div>
        <div className={`mt-[3cqw] flex items-center justify-between text-[2.8cqw] tabular-nums tracking-[0.12em] md:mt-[1.2cqw] md:text-[1cqw] ${MUTED}`}>
          <span>2023</span>
          <span className="flex items-center gap-[1cqw] md:gap-[0.35cqw]">
            Less
            {CELL_SHADES.map((shade) => (
              <span key={shade} className={`block h-[2.4cqw] w-[2.4cqw] rounded-[0.4cqw] md:h-[0.9cqw] md:w-[0.9cqw] md:rounded-[0.15cqw] ${shade}`} />
            ))}
            More
          </span>
          <span>2026</span>
        </div>
      </div>
    </motion.div>
  );
}

/* 6 · A dithered pixel landscape (the "ASCII" look of the reference), slowly drifting, with a huge
   word over it and a frosted input where the offer types itself in. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Paper, then lilac, then a purple that deepens from left to right, like the brand gradient. */
const PAPER = [247, 245, 255];
const LILAC = [205, 192, 255];
const DEEP_FROM = [142, 121, 232];
const DEEP_TO = [76, 56, 190];

/** The visitor's question in the chat box, and its timing (seconds into the scene). */
const CHAT_QUESTION = "What do I get on your 3rd anniversary?";
const CHAT_TYPE_AT = 1;
const CHAT_TYPED_AT = CHAT_TYPE_AT + (CHAT_QUESTION.length * 55) / 1000;
const CHAT_CLICK_AT = CHAT_TYPED_AT + 0.35;

function DitherField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { width, height } = canvas.getBoundingClientRect();
    const W = Math.max(60, Math.round(width / 3));
    const H = Math.max(60, Math.round(height / 3));
    canvas.width = W;
    canvas.height = H;
    const image = ctx.createImageData(W, H);
    const start = performance.now();
    let frame = 0;
    let last = 0;

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 50) return; // about 20 frames a second is plenty for pixels
      last = now;
      const t = (now - start) / 1000;
      const fade = Math.min(1, t / 0.9);
      for (let y = 0; y < H; y++) {
        const v = y / H;
        for (let x = 0; x < W; x++) {
          const u = x / W;
          const ridgeA = 0.56 + 0.07 * Math.sin(u * 6.2 + t * 0.5) + 0.04 * Math.sin(u * 14 - t * 0.35);
          const ridgeB = 0.72 + 0.05 * Math.sin(u * 9 - t * 0.45 + 1.3) + 0.025 * Math.sin(u * 23 + t * 0.8);
          const level = fade * (v < ridgeA ? Math.max(0, (v - 0.25) * 0.5) : v < ridgeB ? 0.45 + (v - ridgeA) * 1.2 : 0.8 + (v - ridgeB) * 0.8);
          const threshold = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
          const i = (y * W + x) * 4;
          let r = PAPER[0], g = PAPER[1], b = PAPER[2];
          if (level > 0.55 + threshold * 0.5) {
            r = DEEP_FROM[0] + (DEEP_TO[0] - DEEP_FROM[0]) * u;
            g = DEEP_FROM[1] + (DEEP_TO[1] - DEEP_FROM[1]) * u;
            b = DEEP_FROM[2] + (DEEP_TO[2] - DEEP_FROM[2]) * u;
          } else if (level > threshold * 0.6) {
            [r, g, b] = LILAC;
          }
          image.data[i] = r;
          image.data[i + 1] = g;
          image.data[i + 2] = b;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full [image-rendering:pixelated]" />;
}

function HalftoneScene({ onNext }: { onNext: () => void }) {
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <DitherField />
      <div className={`${sceneClass} items-center pb-[18cqw] text-center md:pb-[9cqw]`}>
        <p className={`text-[4.4cqw] font-light tracking-[-0.01em] md:text-[1.8cqw] ${INK}`}>
          <Rise>Three years. One small thank-you.</Rise>
        </p>
        <div className="relative mt-[3cqw] md:mt-[1.2cqw]">
          <p className="text-[13.5cqw] font-medium leading-none tracking-[-0.05em] md:text-[12cqw]">
            <Rise delay={0.15}><span className={`px-[0.04em] ${GRADIENT_TEXT}`}>Anniversary</span></Rise>
          </p>
        </div>

        {/* A chat box below the word: the visitor's question types in, the pointer clicks send, and
            the popper goes off with the answer */}
        <motion.div
          className="mt-[6cqw] flex w-[84cqw] items-center justify-between gap-[2cqw] rounded-[4cqw] border border-[#7057D9]/30 bg-white/90 py-[1.6cqw] pl-[4cqw] pr-[1.6cqw] text-left shadow-[0_24px_50px_-22px_rgba(57,47,111,.55)] backdrop-blur-xl md:mt-[2.6cqw] md:w-[40cqw] md:gap-[0.8cqw] md:rounded-[1.5cqw] md:py-[0.6cqw] md:pl-[1.6cqw] md:pr-[0.6cqw]"
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.55, ease: EASE }}
        >
          <Typed text={CHAT_QUESTION} delay={CHAT_TYPE_AT} className={`text-[3.3cqw] md:text-[1.4cqw] ${INK}`} />
          <span className="relative shrink-0">
            {/* Send: grey while typing, the brand gradient once there is a message, pressed on click */}
            <motion.button
              type="button"
              onClick={onNext}
              aria-label="Send"
              className="relative flex h-[8cqw] w-[8cqw] items-center justify-center overflow-hidden rounded-full bg-[#E6E5EA] text-white md:h-[3cqw] md:w-[3cqw]"
              animate={{ scale: [1, 0.84, 1] }}
              transition={{ duration: 0.28, delay: CHAT_CLICK_AT, times: [0, 0.4, 1] }}
            >
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-br from-[#8E79E8] to-[#4C38BE]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25, delay: CHAT_TYPED_AT }}
              />
              <ArrowUp aria-hidden="true" className="relative h-[50%] w-[50%]" />
            </motion.button>
            {/* The pointer glides in and clicks */}
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute left-[55%] top-[55%] z-10"
              initial={{ opacity: 0, x: 60, y: 50 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              transition={{ duration: 0.55, delay: CHAT_CLICK_AT - 0.6, ease: EASE }}
            >
              <motion.span
                className="block"
                animate={{ scale: [1, 0.82, 1] }}
                transition={{ duration: 0.28, delay: CHAT_CLICK_AT, times: [0, 0.4, 1] }}
              >
                <MousePointer2 className="h-[6.5cqw] w-[6.5cqw] fill-[#19191C] text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.25)] md:h-[2.4cqw] md:w-[2.4cqw]" strokeWidth={1.5} />
              </motion.span>
            </motion.span>
          </span>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* 5 · The full logo, played as the footer plays it, then the address typed out beneath. */
const MARK_LAYOUT = {
  left: `${(MARK_BOX[0] / LOGO_VIEW[0]) * 100}%`,
  top: `${(MARK_BOX[1] / LOGO_VIEW[1]) * 100}%`,
  width: `${(MARK_BOX[2] / LOGO_VIEW[0]) * 100}%`,
  height: `${(MARK_BOX[3] / LOGO_VIEW[1]) * 100}%`,
};
const MARK_TRAVEL = `${((LOGO_VIEW[0] - MARK_BOX[0] - MARK_BOX[2]) / MARK_BOX[2]) * 100}%`;
const ADDRESS = "21spheres.com";

/** Text that types itself out, one character at a time, with a blinking cursor. */
function Typed({ text, delay, className = "" }: { text: string; delay: number; className?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let timer = window.setTimeout(function type() {
      setShown((n) => {
        if (n + 1 < text.length) timer = window.setTimeout(type, 55);
        return n + 1;
      });
    }, delay * 1000);
    return () => window.clearTimeout(timer);
  }, [text, delay]);

  return (
    <span className={`flex min-w-0 items-center whitespace-nowrap ${className}`}>
      {text.slice(0, shown)}
      <motion.span
        aria-hidden="true"
        className="ml-[0.08em] inline-block h-[1.1em] w-[2px] shrink-0 bg-[#6D54F1]"
        animate={{ opacity: [1, 1, 0, 0] }}
        transition={{ duration: 0.9, repeat: Infinity, times: [0, 0.5, 0.5, 1] }}
      />
    </span>
  );
}

function LogoScene() {
  return (
    <motion.div {...sceneMotion} className={`${sceneClass} items-center`}>
      <div
        role="img"
        aria-label="21 Spheres. A world within."
        className="relative w-[70cqw] text-[#6D54F1] md:w-[44cqw]"
        style={{ aspectRatio: `${LOGO_VIEW[0]} / ${LOGO_VIEW[1]}` }}
      >
        <motion.svg
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 1.1, delay: 0.2, ease: LOGO_EASE }}
          viewBox={`0 0 ${LOGO_VIEW[0]} ${LOGO_VIEW[1]}`}
          className="absolute inset-0 h-full w-full"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d={WORDMARK_PATH} />
          <path d={TAGLINE_PATH} fill="#392F6F" />
        </motion.svg>
        <motion.svg
          initial={{ opacity: 0, rotate: -120, scale: 0.85 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.6, ease: LOGO_EASE }}
          viewBox={`0 0 ${MARK_SIZE[0]} ${MARK_SIZE[1]}`}
          className="absolute"
          style={MARK_LAYOUT}
          fill="currentColor"
          aria-hidden="true"
        >
          <MarkDots />
        </motion.svg>
        <motion.svg
          initial={{ x: "0%", rotate: 0, opacity: 1 }}
          animate={{ x: MARK_TRAVEL, rotate: 360, opacity: [1, 1, 0] }}
          transition={{ duration: 1.1, delay: 0.2, ease: LOGO_EASE }}
          viewBox={`0 0 ${MARK_SIZE[0]} ${MARK_SIZE[1]}`}
          className="absolute"
          style={MARK_LAYOUT}
          fill="currentColor"
          aria-hidden="true"
        >
          <MarkDots />
        </motion.svg>
      </div>
      <Typed text={ADDRESS} delay={1.2} className={`mt-[6cqw] text-[5cqw] font-light tracking-[-0.01em] md:mt-[3cqw] md:text-[2.2cqw] ${INK}`} />
    </motion.div>
  );
}

/* 7 · The answer: a party popper shakes, bursts, and the gift flies out of it. */
const POP_AT = 0.65;
/** Mostly the brand purples, lifted by the Contact Us timeline's blue, lime and orange. */
const CONFETTI_COLORS = ["#6D54F1", "#8E79E8", "#C9BCFB", "#4C38BE", "#74C0FC", "#D8F28C", "#FF922B"];
const CONFETTI_COUNT = 130;

function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    // offset sizes, so the dialog's own scaling never skews the measurement
    const W = canvas.offsetWidth;
    const H = canvas.offsetHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    // Everything leaves the popper's mouth (the popper is centred, 15% of the width tall, 34% on phones)
    const mouthY = H / 2 - (W > H ? 0.15 : 0.34) * W * 0.4;
    const unit = Math.min(W, H);
    const pieces = Array.from({ length: CONFETTI_COUNT }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.3;
      const speed = H * (0.7 + Math.random() * 1.5);
      return {
        x: W / 2,
        y: mouthY,
        vx: Math.cos(angle) * speed * (W > H ? 1.5 : 0.7),
        vy: Math.sin(angle) * speed,
        size: unit * (0.012 + Math.random() * 0.012),
        round: i % 4 === 0,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        spin: Math.random() * Math.PI * 2,
        spinSpeed: (Math.random() - 0.5) * 14,
      };
    });

    let frame = 0;
    let last = 0;
    const draw = (now: number) => {
      const dt = last ? Math.min(0.033, (now - last) / 1000) : 0;
      last = now;
      ctx.clearRect(0, 0, W, H);
      let falling = false;
      for (const piece of pieces) {
        const drag = Math.exp(-1.9 * dt);
        piece.vx *= drag;
        piece.vy = piece.vy * drag + H * 0.75 * dt;
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.spin += piece.spinSpeed * dt;
        if (piece.y > H + piece.size * 2) continue;
        falling = true;
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.spin * 0.5);
        ctx.scale(1, Math.cos(piece.spin)); // the flutter of paper turning over
        ctx.fillStyle = piece.color;
        if (piece.round) {
          ctx.beginPath();
          ctx.arc(0, 0, piece.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-piece.size / 2, -piece.size * 0.3, piece.size, piece.size * 0.6);
        }
        ctx.restore();
      }
      if (falling) frame = requestAnimationFrame(draw);
    };
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(draw);
    }, POP_AT * 1000);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

function PopperScene() {
  return (
    <motion.div {...sceneMotion} className="absolute inset-0">
      <Confetti />

      {/* The gift, thrown up out of the popper */}
      <motion.div
        className="absolute inset-x-0 bottom-[48%] origin-bottom text-center"
        initial={{ opacity: 0, scale: 0.2, y: "45%" }}
        animate={{ opacity: 1, scale: 1, y: "0%" }}
        transition={{ duration: 0.75, delay: POP_AT + 0.05, ease: [0.22, 1.35, 0.36, 1], opacity: { duration: 0.2, delay: POP_AT + 0.05 } }}
      >
        <p className={`text-[4.4cqw] font-light tracking-[-0.01em] md:text-[1.8cqw] ${INK}`}>You get a</p>
        <p className="text-[30cqw] font-medium leading-[1.05] tracking-[-0.05em] md:text-[13cqw]">
          <span className={`px-[0.06em] ${GRADIENT_TEXT}`}>free</span>
        </p>
        <p className={`text-[8.4cqw] font-light leading-[1.15] tracking-[-0.03em] md:text-[4.4cqw] ${INK}`}>first consultation.</p>
      </motion.div>

      {/* The popper: pops in, shakes, then kicks back down as it goes off */}
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <motion.div
          initial={{ y: "0%" }}
          animate={{ y: "75%" }}
          transition={{ duration: 0.6, delay: POP_AT, ease: EASE }}
        >
          <motion.div
            className="origin-bottom"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
          >
            <motion.svg
              viewBox="0 0 100 130"
              className="h-[34cqw] w-auto origin-bottom drop-shadow-[0_14px_22px_rgba(57,47,111,.28)] md:h-[15cqw]"
              animate={{ rotate: [0, -8, 8, -10, 10, 0] }}
              transition={{ duration: 0.4, delay: POP_AT - 0.4, ease: "easeInOut" }}
            >
              <path d="M8 22 50 128 92 22Z" fill="#6D54F1" />
              <path d="M14.3 37.9 79.4 53.8 73.1 69.7 20.6 53.8Z" fill="#C9BCFB" />
              <path d="M26.9 69.7 66.8 85.6 60.5 101.5 33.2 85.6Z" fill="#C9BCFB" />
              <ellipse cx="50" cy="22" rx="42" ry="12" fill="#392F6F" stroke="#8E79E8" strokeWidth="4" />
            </motion.svg>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

/** A scene may call onNext to cut to the next one early. */
const SCENES: ComponentType<{ onNext: () => void }>[] = [IntroScene, SentenceScene, CardScene, HeatmapScene, LogoScene, HalftoneScene, PopperScene];

/* Each scene sits on its own soft gradient, crossfading as the film cuts. */
const BACKDROPS = {
  soft: "bg-[linear-gradient(160deg,#F8F6FF_0%,#FFFFFF_48%,#EEF0FF_100%)]",
  rise: "bg-[radial-gradient(120%_85%_at_50%_118%,#8E79E8_0%,#C9BCFB_32%,#EEEAFF_58%,#FBFAFF_80%)]",
  brand: "bg-[linear-gradient(150deg,#9D8BF0_0%,#6D54F1_45%,#4C38BE_100%)]",
  end: "bg-[radial-gradient(90%_75%_at_100%_100%,#DDD5FA_0%,rgba(221,213,250,0)_70%),linear-gradient(160deg,#F8F6FF_0%,#FFFFFF_50%,#F1EEFF_100%)]",
} as const;
type Backdrop = keyof typeof BACKDROPS;
const SCENE_BACKDROPS: Backdrop[] = ["rise", "soft", "brand", "soft", "soft", "soft", "soft"];
/** The scene whose backdrop is the full brand gradient, where the top bar and timeline turn white. */
const BRAND_SCENE = 2;

function SceneBackdrop({ kind }: { kind: Backdrop }) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={kind}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${BACKDROPS[kind]}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </AnimatePresence>
  );
}

/** The booking pill: a link from the home page, a button on Contact Us. */
function BookButton({ page, onBookFromHome, onBookOnContact }: { page: AnniversaryPage; onBookFromHome: () => void; onBookOnContact: () => void }) {
  const className = `group justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8E79E8] ${pillClassName()}`;
  return page === "home" ? (
    <Link href="/contact" onClick={onBookFromHome} className={className}>
      Book your free consultation
      <PillArrow />
    </Link>
  ) : (
    <button type="button" onClick={onBookOnContact} className={className}>
      Book your free consultation
      <PillArrow />
    </button>
  );
}

/**
 * The 3rd-anniversary pop-up, on the home page and on Contact Us: a short, light, launch-style
 * film (a selection-box title, a sentence with changing endings and widgets, a product card, an
 * activity grid, the logo and address, a chat question, a party popper with the answer), running along a
 * 2023 to 2026 timeline, that lands on the offer: a free first consultation. 16:9 on wider screens,
 * 9:16 on phones.
 */
export function AnniversaryPopup({ page }: { page: AnniversaryPage }) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [scene, setScene] = useState(0);
  const [take, setTake] = useState(0); // bumps on replay, so every scene starts over
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dismissedThisVisit(page) || Date.now() > OFFER_ENDS.getTime()) return;
    const timer = window.setTimeout(() => setOpen(true), OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [page]);

  // Play the film scene by scene (with reduced motion it is skipped; see `current` below).
  useEffect(() => {
    if (!open || reduceMotion || scene >= END) return;
    const timer = window.setTimeout(() => setScene(scene + 1), SCENE_DURATIONS[scene]);
    return () => window.clearTimeout(timer);
  }, [open, scene, reduceMotion, take]);

  const close = useCallback(() => {
    setOpen(false);
    remember(page);
  }, [page]);

  const replay = () => {
    setScene(0);
    setTake((n) => n + 1);
  };

  // Booking from the home page lands on Contact Us, so the pop-up doesn't greet them again there.
  const bookFromHome = () => {
    setOpen(false);
    remember("home", "contact");
  };

  // On Contact Us the booking calendar is already on the page: close and glide down to it.
  const bookOnContact = () => {
    close();
    document.getElementById(BOOKING_ID)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  // While open: Escape closes, the page behind doesn't scroll, and focus moves into the dialog.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const focus = window.setTimeout(() => dialogRef.current?.focus({ preventScroll: true }), 50);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = previous;
      window.clearTimeout(focus);
    };
  }, [open, close]);

  // With reduced motion the film is skipped and the offer shows straight away.
  const current = reduceMotion ? END : scene;
  const Scene = current < END ? SCENES[current] : null;
  const ended = current >= END;
  const onBrand = current === BRAND_SCENE;
  const chrome = onBrand ? "text-white/75" : "text-[#19191C]/55";

  const reveal = (delay: number) => ({
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: EASE },
  });

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <motion.div
            key="anniversary"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
            {/* Backdrop: dims and softens the page; clicking it closes the pop-up */}
            <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-[#141220]/55 backdrop-blur-[6px]" />

            {/* The screen */}
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              role="dialog"
              aria-modal="true"
              aria-label="21 Spheres' 3rd anniversary: your first consultation is free"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="relative w-full max-w-[min(400px,calc((100dvh-2rem)*9/16))] outline-none md:max-w-[min(960px,calc((100dvh-3rem)*16/9))]"
            >
              <div className="@container relative aspect-[9/16] overflow-hidden rounded-[18px] bg-[#FBFAFF] shadow-[0_0_0_1px_rgba(255,255,255,.6),0_50px_120px_-30px_rgba(10,8,30,.6)] md:aspect-video">
                {/* A soft purple light from above, film grain, and a faint vignette */}
                <SceneBackdrop kind={ended ? "end" : SCENE_BACKDROPS[current]} />
                <style href="anniversary-grain" precedence="default">{GRAIN_CSS}</style>
                <div
                  aria-hidden="true"
                  className="anniversary-grain pointer-events-none absolute -inset-16 z-30 opacity-[0.045]"
                  style={{ backgroundImage: FILM_GRAIN, backgroundSize: "180px 180px" }}
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 bg-[radial-gradient(ellipse_at_center,rgba(25,25,28,0)_60%,rgba(25,25,28,.06)_100%)]" />

                {/* Top bar */}
                <div className="absolute inset-x-0 top-0 z-40 flex items-center justify-between pl-[8cqw] pr-3 pt-3 md:pr-4 md:pt-4">
                  <span className={`text-[10px] font-semibold uppercase tracking-[0.24em] transition-colors duration-500 md:text-[11px] ${chrome}`}>21 Spheres</span>
                  <div className="flex items-center gap-1">
                    {!ended && (
                      <button
                        type="button"
                        onClick={() => setScene(END)}
                        className={`rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8] ${onBrand ? "text-white/75 hover:text-white" : "text-[#19191C]/55 hover:text-[#19191C]"}`}
                      >
                        Skip
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={close}
                      aria-label="Close"
                      className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8] ${onBrand ? "text-white/80 hover:bg-white/15 hover:text-white" : "text-[#19191C]/60 hover:bg-[#19191C]/[0.06] hover:text-[#19191C]"}`}
                    >
                      <X aria-hidden="true" className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </div>

                {/* The film */}
                <AnimatePresence mode="wait">
                  {Scene && <Scene key={`${take}-${current}`} onNext={() => setScene(current + 1)} />}
                </AnimatePresence>

                {/* The end card: the offer, and the anniversary numeral */}
                {ended && (
                  <div className="absolute inset-0 flex flex-col justify-center gap-[7cqw] px-[8cqw] pb-14 pt-14 md:flex-row-reverse md:items-center md:justify-between md:gap-[5cqw] md:pb-[7cqw] md:pt-[6cqw]">
                    {/* 3rd, with the years beneath a hairline */}
                    <div className="shrink-0 md:w-[30%]">
                      <span className="flex items-start leading-none">
                        <span className="overflow-hidden">
                          <motion.span
                            className={`block px-[0.03em] text-[30cqw] font-extralight leading-[0.8] md:text-[22cqw] ${ACCENT}`}
                            initial={{ y: "100%" }}
                            animate={{ y: "0%" }}
                            transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}
                          >
                            3
                          </motion.span>
                        </span>
                        <motion.span className={`mt-[1cqw] text-[6cqw] font-light md:text-[3.4cqw] ${INK}`} {...reveal(0.45)}>
                          rd
                        </motion.span>
                      </span>
                      <Hairline delay={0.35} className="mt-[3cqw] md:mt-[2cqw]" />
                      <motion.p
                        {...reveal(0.55)}
                        className={`mt-[2.4cqw] flex justify-between text-[10px] font-medium uppercase tracking-[0.24em] tabular-nums md:mt-[1.2cqw] md:text-[11px] ${MUTED}`}
                      >
                        <span>Anniversary</span>
                        <span>2023 — 2026</span>
                      </motion.p>
                    </div>

                    {/* The offer */}
                    <div className="min-w-0 md:max-w-[56%]">
                      <motion.p {...reveal(0.2)} className={`text-[11px] font-semibold uppercase tracking-[0.24em] md:text-xs ${ACCENT}`}>
                        Third anniversary
                      </motion.p>
                      <h2 className="mt-[3cqw] text-[7cqw] font-light leading-[1.12] tracking-[-0.03em] md:mt-[1.6cqw] md:text-[3.7cqw]">
                        <span className={`block ${MUTED}`}><Rise delay={0.25}>Three years in.</Rise></span>
                        <span className={`block ${INK}`}><Rise delay={0.37}>Your first consultation</Rise></span>
                        <span className={`block ${INK}`}><Rise delay={0.49}>is on us.</Rise></span>
                      </h2>
                      <motion.p
                        {...reveal(0.65)}
                        className="mt-[3cqw] max-w-[420px] text-[14px] leading-relaxed text-[#19191C]/65 md:mt-[1.6cqw] md:text-[15px]"
                      >
                        Bring an idea, a product or a problem, and we&rsquo;ll map out the next move with you.
                      </motion.p>
                      <motion.div
                        {...reveal(0.75)}
                        className="mt-[5cqw] flex flex-col items-stretch gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3 md:mt-[2.6cqw]"
                      >
                        <BookButton page={page} onBookFromHome={bookFromHome} onBookOnContact={bookOnContact} />
                        <div className="flex items-center justify-center gap-1 sm:justify-start">
                          <button
                            type="button"
                            onClick={close}
                            className="h-10 rounded-full px-2.5 text-[13px] font-medium text-[#19191C]/60 transition-colors hover:text-[#19191C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8]"
                          >
                            Maybe later
                          </button>
                          {!reduceMotion && (
                            <button
                              type="button"
                              onClick={replay}
                              className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-[#19191C]/60 transition-colors hover:text-[#19191C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8]"
                            >
                              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                              Replay
                            </button>
                          )}
                        </div>
                      </motion.div>
                    </div>
                  </div>
                )}

                {/* Bottom: the film's timeline, 2023 to 2026, filling as it plays */}
                {!ended && (
                  <div className={`absolute inset-x-0 bottom-0 z-40 flex items-center gap-4 px-[8cqw] pb-4 text-[10px] font-medium tracking-[0.18em] tabular-nums transition-colors duration-500 md:pb-5 md:text-[11px] ${onBrand ? "text-white/70" : "text-[#19191C]/45"}`}>
                    <span>2023</span>
                    <span className={`relative h-px flex-1 transition-colors duration-500 ${onBrand ? "bg-white/25" : "bg-[#19191C]/12"}`}>
                      <motion.span
                        key={`${take}-${current}`}
                        className={`absolute inset-y-0 left-0 ${onBrand ? "bg-white" : "bg-gradient-to-r from-[#8E79E8] to-[#4C38BE]"}`}
                        initial={{ width: `${(SCENE_STARTS[current] / FILM_MS) * 100}%` }}
                        animate={{ width: `${((SCENE_STARTS[current] + SCENE_DURATIONS[current]) / FILM_MS) * 100}%` }}
                        transition={{ duration: SCENE_DURATIONS[current] / 1000, ease: "linear" }}
                      />
                    </span>
                    <span>2026</span>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
