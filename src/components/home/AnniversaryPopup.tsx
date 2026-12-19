"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { X } from "lucide-react";
import { PillArrow, PillLink, pillClassName } from "@/components/ui/PillLink";

type AnniversaryPage = "home" | "contact";

/** Each page remembers on its own when the pop-up was closed there, so closing it on the home
    page doesn't stop it reappearing on Contact Us. */
const storageKey = (page: AnniversaryPage) => `anniversary-3y-dismissed-${page}`;
/** The offer stops showing after this date, so the pop-up retires on its own. */
const OFFER_ENDS = new Date("2027-01-31T23:59:59");
/** Let the page settle before the pop-up arrives. */
const OPEN_DELAY_MS = 2200;
/** Where the Contact Us pop-up's button scrolls to: the booking calendar panel. */
const BOOKING_ID = "booking";

const EASE = [0.16, 1, 0.3, 1] as const;

const dismissedBefore = (page: AnniversaryPage) => {
  try {
    return localStorage.getItem(storageKey(page)) === "1";
  } catch {
    return false;
  }
};

const remember = (...pages: AnniversaryPage[]) => {
  try {
    pages.forEach((page) => localStorage.setItem(storageKey(page), "1"));
  } catch {
    /* private mode: it will just show again next visit */
  }
};

/**
 * The 3rd-anniversary pop-up, on the home page and on Contact Us: three years of 21 Spheres, and a
 * free first consultation to celebrate. Built on the site's card recipe (grey frame, white-to-lilac sheet).
 */
export function AnniversaryPopup({ page }: { page: AnniversaryPage }) {
  const [open, setOpen] = useState(false);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (dismissedBefore(page) || Date.now() > OFFER_ENDS.getTime()) return;
    const timer = window.setTimeout(() => setOpen(true), OPEN_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [page]);

  const close = useCallback(() => {
    setOpen(false);
    remember(page);
  }, [page]);

  // Booking from the home page lands on Contact Us, so the pop-up doesn't greet them again there.
  const bookFromHome = () => {
    setOpen(false);
    remember("home", "contact");
  };

  // On Contact Us the booking calendar is already on the page: close and glide down to it.
  const bookOnContact = () => {
    close();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(BOOKING_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  // While open: Escape closes, the page behind doesn't scroll, and focus starts on the booking button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const focus = window.setTimeout(() => ctaRef.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true }), 350);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = previous;
      window.clearTimeout(focus);
    };
  }, [open, close]);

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

            {/* The card: grey frame around a white-to-lilac sheet */}
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="anniversary-title"
              aria-describedby="anniversary-body"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="relative w-full max-w-[540px] rounded-[26px] bg-gradient-to-b from-[#B4B3BB] via-[#A2A1AA] to-[#8C8B95] p-1 shadow-[0_40px_90px_-30px_rgba(20,16,40,.7),inset_0_1px_0_rgba(255,255,255,0.5),inset_0_-1px_0_rgba(255,255,255,0.3)]"
            >
              <div className="relative max-h-[calc(100dvh-2.5rem)] overflow-y-auto overscroll-contain rounded-[22px] bg-gradient-to-br from-white via-[#F3EFFE] to-[#DDD5FA] px-6 pb-6 pt-6 sm:px-9 sm:pb-9 sm:pt-8">
                {/* A soft brand glow behind the numeral */}
                <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-[#6D54F1]/15 blur-[70px]" />

                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full text-[#2A2A2E]/55 transition-colors hover:bg-[#2A2A2E]/[0.06] hover:text-[#19191C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8] sm:right-4 sm:top-4"
                >
                  <X aria-hidden="true" className="h-[18px] w-[18px]" />
                </button>

                <div className="relative">
                  <div className="flex items-center gap-2.5 pr-10">
                    <Image src="/logo-square.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#573EBF] sm:text-xs">
                      Our 3rd anniversary
                    </span>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
                    className="mt-5 flex items-center gap-3 sm:mt-6 sm:gap-6"
                  >
                    <span
                      aria-hidden="true"
                      className="shrink-0 bg-gradient-to-b from-[#6D54F1] to-[#392F6F] bg-clip-text px-[0.05em] pb-1 text-[76px] font-light leading-[0.85] tracking-normal text-transparent sm:text-[124px]"
                    >
                      3
                    </span>
                    <h2
                      id="anniversary-title"
                      className="border-l border-[#392F6F]/15 pl-4 text-[20px] font-light leading-[1.18] tracking-[-0.025em] text-[#19191C] sm:pl-7 sm:text-[28px]"
                    >
                      Three years of turning ideas into <span className="font-medium">real products.</span>
                    </h2>
                  </motion.div>

                  <motion.p
                    id="anniversary-body"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.25, ease: EASE }}
                    className="mt-6 text-[14px] leading-relaxed text-[#2A2A2E]/75 sm:mt-7 sm:text-[15px]"
                  >
                    To celebrate, your <span className="font-medium text-[#19191C]">first consultation is free</span>.
                    Bring an idea, a product or a problem, and we&rsquo;ll map out the next move with you.
                  </motion.p>

                  <motion.div
                    ref={ctaRef}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.35, ease: EASE }}
                    className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-5"
                  >
                    {page === "home" ? (
                      <PillLink href="/contact" onClick={bookFromHome} className="justify-between">
                        Book your free consultation
                      </PillLink>
                    ) : (
                      <button
                        type="button"
                        onClick={bookOnContact}
                        className={`group justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#8E79E8] ${pillClassName()}`}
                      >
                        Book your free consultation
                        <PillArrow />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={close}
                      className="h-10 rounded-full px-2 text-[13px] font-medium text-[#2A2A2E]/60 transition-colors hover:text-[#19191C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8E79E8]"
                    >
                      Maybe later
                    </button>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
