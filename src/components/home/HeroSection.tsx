"use client";

import { useRef, useEffect, useState } from "react";
import { preload } from "react-dom";
import Link from "next/link";
import { Play } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

/* The hero photo, pre-rendered from the 4096px master (public/product-hero-bg.png) at six widths in
   AVIF and WebP, with its brightness/contrast grade baked in. Each screen downloads only the width it
   needs, at visually lossless quality, instead of the 8.5 MB PNG. The photo is 3:2 and covers the
   screen, so on a screen taller than 3:2 (phones, tablets) it is drawn 150vh wide, not 100vw. */
const HERO_WIDTHS = [640, 960, 1280, 1920, 2560, 3840];
const heroSrcSet = (format: "avif" | "webp") => HERO_WIDTHS.map((w) => `/hero/hero-bg-${w}.${format} ${w}w`).join(", ");
const HERO_SIZES = "(min-aspect-ratio: 3/2) 100vw, 150vh";
/* A 32px copy of the photo, blurred, inlined so the hero shows its colours on the very first paint. */
const HERO_PLACEHOLDER =
  "url(data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAwBACdASogABUAPrFIoEmnJCMhMBgMAOAWCWMAyNQ0b2pwv+AMnd/5VAAA/vxGL8YW5Yg5Y2mx7xfSCtvsZrOpuDdMNfRKf1CjjcLwAAA=)";

const ROTATING_WORDS = ["Products", "Startups", "Tools", "Companies"];

/* Fine film grain. The noise is drawn once as a small tile; the layer is then nudged to a new
   position a few times a second, so it shimmers like film without redrawing anything. That keeps
   it crisp on large and low-density screens, and light on slower machines. */
const FILM_GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.62'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E")`;
const FILM_GRAIN_CSS = `
.hero-grain { animation: hero-grain 0.9s steps(1) infinite; }
@keyframes hero-grain {
  0% { transform: translate3d(0, 0, 0); }
  12% { transform: translate3d(-37px, 21px, 0); }
  25% { transform: translate3d(23px, -44px, 0); }
  37% { transform: translate3d(-58px, -13px, 0); }
  50% { transform: translate3d(41px, 52px, 0); }
  62% { transform: translate3d(-19px, 67px, 0); }
  75% { transform: translate3d(63px, 9px, 0); }
  87% { transform: translate3d(-48px, -61px, 0); }
}
@media (prefers-reduced-motion: reduce) { .hero-grain { animation: none; } }
`;

export function HeroSection() {
  // Ask for the photo in the document's <head>, before scripts and styles, so it arrives first.
  preload("/hero/hero-bg-1920.avif", {
    as: "image",
    type: "image/avif",
    fetchPriority: "high",
    imageSrcSet: heroSrcSet("avif"),
    imageSizes: HERO_SIZES,
  });

  const sectionRef = useRef<HTMLElement>(null);
  const [wordIdx, setWordIdx] = useState(0);

  // Rotate the last word smoothly every 2.8s
  useEffect(() => {
    const interval = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const handleScrollDown = () => {
    const nextSection = document.getElementById("partner-marquee") || document.getElementById("about");
    if (nextSection) {
      nextSection.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: window.innerHeight, behavior: "smooth" });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="hero"
      data-testid="product-hero-section"
      className="hero relative z-10 w-full min-h-screen h-[100dvh] bg-black text-white flex flex-col justify-end overflow-hidden select-none font-['Manrope','Inter',sans-serif]"
    >
      {/* LAYER 0: HERO BACKGROUND IMAGE */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-cover bg-top"
        style={{ backgroundImage: HERO_PLACEHOLDER }}
      />
      <picture>
        <source type="image/avif" srcSet={heroSrcSet("avif")} sizes={HERO_SIZES} />
        <source type="image/webp" srcSet={heroSrcSet("webp")} sizes={HERO_SIZES} />
        <img
          src="/hero/hero-bg-1920.webp"
          alt="21 Spheres - Turning Ideas into real Products"
          width={4096}
          height={2731}
          loading="eager"
          fetchPriority="high"
          className="hero-bg absolute inset-0 w-full h-full object-cover object-top z-0 pointer-events-none select-none"
        />
      </picture>

      {/* LAYER 1: FINE FILM GRAIN. Larger than the hero, so moving it never shows an edge */}
      <style href="hero-film-grain" precedence="default">{FILM_GRAIN_CSS}</style>
      <div
        aria-hidden="true"
        className="hero-grain absolute -inset-20 z-[1] pointer-events-none opacity-[0.2] will-change-transform"
        style={{ backgroundImage: FILM_GRAIN, backgroundRepeat: "repeat", backgroundSize: "180px 180px" }}
      />

      {/* LAYER 2: HERO PSEUDO VIGNETTE (RADIAL GRADIENT) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[2] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(0,0,0,0.35) 100%)",
        }}
      />

      {/* LAYER 3: HERO CONTENT (EXACT 1:1 REPLICA) */}
      <div className="hero-content relative z-[3] flex flex-col justify-end h-full w-full pointer-events-auto">

        {/* Main Headline & Subtitle */}
        <div className="w-full px-6 sm:px-10 md:px-14 lg:px-16 pb-12 sm:pb-16 mt-auto flex flex-col justify-end pointer-events-auto">
          <div className="max-w-5xl">
            {/* Main Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="text-4xl sm:text-6xl md:text-7xl lg:text-[5.8rem] xl:text-[6.6rem] 2xl:text-[7.2rem] font-normal tracking-[-0.035em] text-white leading-[1.06]"
            >
              Turning Ideas into
              <br />
              <span className="inline-flex items-baseline">
                <span className="text-white/35 font-light mr-3 sm:mr-4">real</span>
                <span className="text-white font-medium inline-block">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={ROTATING_WORDS[wordIdx]}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.26, ease: "easeOut" }}
                      className="inline-block"
                    >
                      {ROTATING_WORDS[wordIdx]}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.22, ease: "easeOut" }}
              className="mt-6 sm:mt-8 max-w-lg lg:max-w-xl"
            >
              <p className="text-sm sm:text-base md:text-[15px] lg:text-[16px] text-white/70 font-light leading-relaxed">
                A product studio building AI-native tools for founders, operators,
                <br />
                and the people who refuse to wait for the future.
              </p>
            </motion.div>

            {/* Watch our intro. This static pill is where the floating intro video starts its flight:
                once the page is running, the flying copy (FloatingIntroVideo) sits exactly on top of it and
                this one hides (html[data-intro-morph]), so the visitor sees one button that, on scroll,
                travels down into the corner and grows into the video window. */}
            <div className="mt-6 sm:mt-8">
              <Link
                id="intro-cta-anchor"
                href="/intro"
                className="group inline-flex h-11 items-center gap-2.5 rounded-[22px] border border-white/25 bg-white/10 pl-1.5 pr-5 text-[14px] font-medium text-white shadow-[0_10px_30px_-12px_rgba(0,0,0,.6),inset_0_1px_0_rgba(255,255,255,.25)] backdrop-blur-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:h-12 sm:rounded-[24px] [html[data-intro-morph]_&]:invisible"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#5A43C0] transition-transform duration-300 group-hover:scale-110 sm:h-9 sm:w-9">
                  <Play aria-hidden="true" className="ml-0.5 h-3.5 w-3.5 fill-current" />
                </span>
                Watch our intro
                <span className="text-white/55">0:50</span>
              </Link>
            </div>
          </div>

          {/* Bottom Right Large Geometric Arrow */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
            className="absolute right-6 sm:right-10 md:right-14 lg:right-16 bottom-6 sm:bottom-12 z-20 pointer-events-auto"
          >
            <button
              onClick={handleScrollDown}
              aria-label="Scroll down"
              className="group relative flex items-center justify-center p-2 rounded-xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none"
            >
              <svg
                width="140"
                height="140"
                viewBox="0 0 140 140"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-24 h-24 sm:w-32 sm:h-32 md:w-36 md:h-36 lg:w-44 lg:h-44 text-white/20 group-hover:text-white/60 transition-all duration-300 transform group-hover:translate-x-1.5 group-hover:translate-y-1.5"
              >
                <line
                  x1="16"
                  y1="16"
                  x2="124"
                  y2="124"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <polyline
                  points="64,124 124,124 124,64"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
export default HeroSection;
