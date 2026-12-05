"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { animate, useMotionValue, type MotionValue } from "framer-motion";
import { Play, X } from "lucide-react";
import { chatLauncherSpace } from "@/lib/chatbot/config";

const SMALL_VIDEO = "/hero/explainer-720.mp4";
const POSTER = "/hero/explainer-poster.webp";

/** How far the page must scroll before the button flies off (a few pixels, so a trackpad's bounce
    at the very top can't flick it back and forth). */
const SCROLL_TRIGGER = 6;
/** The flight: one calm ease-in-out glide, the same both ways. */
const FLIGHT = { duration: 0.95, ease: [0.65, 0, 0.35, 1] as const };
/** How high the path bows above a straight line, like the spheres arcing into the footer wordmark. */
const ARC = 90;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Box = { x: number; y: number; w: number; h: number; r: number };

/**
 * The floating window's box, bottom right: just left of the chat button, its bottom edge level with
 * the button's, so the corner reads as one tidy group (back-to-top sits above the chat button).
 */
function windowBox(): Box {
  const phone = window.innerWidth < 640;
  const w = phone ? 168 : 232;
  const margin = phone ? 12 : 16;
  const h = Math.round(((w - 12) * 9) / 16 + 12); // a 16:9 video inside a 6px glass frame
  const chat = chatLauncherSpace(window.innerWidth); // the chat button plus its 12px gap
  return { x: window.innerWidth - margin - chat - w, y: window.innerHeight - margin - h, w, h, r: 16 };
}

const anchorBox = (el: HTMLElement): Box => {
  const rect = el.getBoundingClientRect();
  return { x: rect.left, y: rect.top, w: rect.width, h: rect.height, r: rect.height / 2 };
};

const closedBefore = () => {
  try {
    return sessionStorage.getItem("intro-mini-closed") === "1";
  } catch {
    return false;
  }
};

/**
 * The intro video's floating window, bottom right beside the chat button. On the home page it is the hero's
 * "Watch our intro" button: one element that, as the page scrolls, flies along a gentle arc into the
 * corner, growing from the pill into the window while the label dissolves out and the video in, and
 * flies back into the button at the top. Every frame is set directly from one progress value, so the
 * motion is continuous. It appears on the landing page only. Clicking it opens /intro with sound;
 * it can be closed for the visit and hides over the footer.
 */
export function FloatingIntroVideo() {
  const pathname = usePathname();
  // Only on the landing page: case studies, services, insights and the rest go without it.
  const onIntroPage = pathname !== "/";

  const shellRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const anchorRef = useRef<HTMLElement | null>(null);
  const footerInView = useRef(false);
  const placed = useRef(false); // the very first placement is instant; every later move is a flight
  /* Where the current flight started. Frozen for the flight, so the glide doesn't chase the hero
     button as the page scrolls under it (on phones the scroll runs ahead of script, which made the
     pill judder); at rest on the hero it follows the button live. */
  const flightStart = useRef<Box | null>(null);
  const shownRef = useRef(false);

  const progress = useMotionValue(0); // 0 = the hero button, 1 = the window
  const visibility = useMotionValue(0); // fades the whole thing in and out
  const [interactive, setInteractive] = useState(false);
  const [closed, setClosed] = useState(false);

  // Paint one frame from the current progress and visibility.
  const paint = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    const p = progress.get();
    const end = windowBox();
    const anchor = anchorRef.current ? flightStart.current ?? anchorBox(anchorRef.current) : null;
    const start: Box = anchor ?? end;

    const x = lerp(start.x, end.x, p);
    const y = lerp(start.y, end.y, p) - (anchor ? ARC * Math.sin(Math.PI * p) : 0);
    const w = lerp(start.w, end.w, p);
    const h = lerp(start.h, end.h, p);
    const r = lerp(start.r, end.r, p);

    shell.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    shell.style.width = `${w.toFixed(2)}px`;
    shell.style.height = `${h.toFixed(2)}px`;
    shell.style.borderRadius = `${r.toFixed(2)}px`;
    // From the hero's dark glass to the window's light glass
    shell.style.backgroundColor = `rgba(255,255,255,${lerp(0.1, 0.55, p).toFixed(3)})`;
    shell.style.borderColor = `rgba(255,255,255,${lerp(0.25, 0.8, p).toFixed(3)})`;
    shell.style.opacity = String(visibility.get());

    if (labelRef.current) labelRef.current.style.opacity = String(1 - clamp01(p / 0.32));
    if (mediaRef.current) mediaRef.current.style.opacity = String(clamp01((p - 0.5) / 0.4));
    if (closeRef.current) closeRef.current.style.opacity = String(clamp01((p - 0.85) / 0.15));

  }, [progress, visibility]);

  const syncVideo = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const play = progress.get() >= 0.999 && shownRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (play && video.paused) {
      video.muted = true;
      video.play().catch(() => undefined);
    } else if (!play && !video.paused) {
      video.pause();
    }
  }, [progress]);

  // A new page starts fresh: its first placement is instant again. (Declared before the effect below,
  // so it runs first.)
  useEffect(() => {
    placed.current = false;
  }, [pathname]);

  useEffect(() => {
    if (onIntroPage) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    anchorRef.current = document.getElementById("intro-cta-anchor");
    const hasAnchor = Boolean(anchorRef.current);
    // The flying copy takes over from the hero's static button
    if (hasAnchor) document.documentElement.setAttribute("data-intro-morph", "");

    let target = -1;
    let shown = -1;
    const flights: { stop: () => void }[] = [];
    const go = (value: MotionValue<number>, to: number, options: object, onComplete?: () => void) => {
      flights.push(animate(value, to, { ...(reduce ? { duration: 0 } : options), onComplete }));
    };

    const update = () => {
      frame = 0;
      const scrolled = window.scrollY >= SCROLL_TRIGGER;
      const isClosed = closedBefore();
      // Where it should be: the hero button at the top, the window once scrolled
      const nextTarget = hasAnchor ? (scrolled && !isClosed ? 1 : 0) : 1;
      // Whether it should be seen at all
      const nextShown = hasAnchor ? !scrolled || (!isClosed && !footerInView.current) : scrolled && !isClosed && !footerInView.current;
      if (nextTarget !== target) {
        // A flight turned around mid-air keeps its start, so the path stays continuous.
        if (anchorRef.current && !flightStart.current && placed.current) flightStart.current = anchorBox(anchorRef.current);
        go(progress, nextTarget, placed.current ? FLIGHT : { duration: 0 }, () => {
          flightStart.current = null;
          paint();
        });
        placed.current = true;
        target = nextTarget;
      }
      if (Number(nextShown) !== shown) {
        shown = Number(nextShown);
        shownRef.current = nextShown;
        go(visibility, shown, { duration: 0.35, ease: "easeOut" });
        syncVideo();
      }
      setInteractive(nextShown);
      // Settled in the corner, scrolling changes nothing about the window, so there's nothing to paint.
      if (progress.get() < 1 || flightStart.current) paint();
    };
    // Scroll and resize can fire several times a frame; do the work once, at the start of the next one.
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const footer = document.querySelector("footer");
    const observer = footer
      ? new IntersectionObserver(([entry]) => {
          footerInView.current = entry.isIntersecting;
          schedule();
        })
      : null;
    if (footer && observer) observer.observe(footer);

    const stopProgress = progress.on("change", paint);
    const stopVisibility = visibility.on("change", paint);
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      flights.forEach((flight) => flight.stop());
      stopProgress();
      stopVisibility();
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      flightStart.current = null;
      document.documentElement.removeAttribute("data-intro-morph");
    };
  }, [onIntroPage, pathname, closed, paint, progress, visibility, syncVideo]);

  // The video plays, silently, once the window has landed in the corner (not mid-flight, where
  // starting the download and decoder would cost frames), and pauses whenever it is out of sight.
  useEffect(() => {
    if (onIntroPage) return;
    return progress.on("change", syncVideo);
  }, [onIntroPage, progress, syncVideo]);

  const close = () => {
    try {
      sessionStorage.setItem("intro-mini-closed", "1");
    } catch {
      /* ignore */
    }
    setClosed(true);
  };

  if (onIntroPage) return null;

  return (
    <div
      ref={shellRef}
      data-intro-float=""
      aria-hidden={!interactive}
      className={`group fixed left-0 top-0 z-[60] overflow-hidden border opacity-0 shadow-[0_18px_40px_-14px_rgba(40,30,90,.45),0_2px_6px_rgba(40,30,90,.08),inset_0_1px_0_rgba(255,255,255,.6)] backdrop-blur-xl [contain:layout_paint_style] will-change-transform max-sm:backdrop-blur-md ${
        interactive ? "" : "pointer-events-none"
      }`}
    >
      <Link href="/intro" tabIndex={interactive ? 0 : -1} aria-label="Watch the intro video" className="absolute inset-0 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#7057D9]">
        {/* The hero button's label */}
        <span ref={labelRef} className="absolute inset-y-0 left-0 flex items-center gap-2.5 whitespace-nowrap pl-1.5 pr-5 text-[14px] font-medium text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5A43C0] sm:h-9 sm:w-9">
            <Play aria-hidden="true" className="ml-0.5 h-3.5 w-3.5 fill-current" />
          </span>
          Watch our intro
          <span className="text-white/55">0:50</span>
        </span>

        {/* The window's video, inside a 6px glass frame */}
        <div ref={mediaRef} className="absolute inset-1.5 overflow-hidden rounded-xl bg-[#F5F2FD] opacity-0">
          <video ref={videoRef} poster={POSTER} loop muted playsInline preload="metadata" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none">
            <source src={SMALL_VIDEO} type="video/mp4" />
          </video>
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/60 via-black/25 to-transparent px-2.5 pb-2 pt-6 text-[11px] font-medium tracking-[-0.01em] text-white">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#5A43C0] shadow-[0_2px_8px_rgba(0,0,0,.25)] transition-transform duration-300 group-hover:scale-110">
              <Play aria-hidden="true" className="ml-px h-2.5 w-2.5 fill-current" />
            </span>
            <span className="truncate">Watch our intro</span>
            <span className="ml-auto hidden text-white/70 sm:inline">0:50</span>
          </span>
        </div>
      </Link>
      <button
        ref={closeRef}
        type="button"
        onClick={close}
        tabIndex={interactive ? 0 : -1}
        aria-label="Close the intro video"
        className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white opacity-0 backdrop-blur transition-colors hover:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
      >
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
