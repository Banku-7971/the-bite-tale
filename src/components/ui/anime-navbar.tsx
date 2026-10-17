"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Floating pill navbar with a bouncing mascot that hops to the active tab.
// Adapted for The Bite Tale: espresso-glass pill (theme token `cream` is the
// dark brown #2b2118), gold glow, chili badge, warm-white mascot face.

export interface NavItem {
  name: string;
  url: string;
  icon: LucideIcon;
  /** Extra path prefixes that should light up this tab (e.g. /dish → Menu). */
  match?: string[];
  /** Count bubble on the tab (e.g. cart items). */
  badge?: number;
  /** Side-effect on click instead of navigating (e.g. open the cart drawer). */
  action?: () => void;
}

interface NavBarProps {
  items: NavItem[];
  /** Top-offset classes — pass a larger offset when the announcement bar shows. */
  className?: string;
  /** Rendered inside the pill after the tabs (e.g. the account button). */
  trailing?: React.ReactNode;
}

export function AnimeNavBar({ items, className, trailing }: NavBarProps) {
  const pathname = usePathname();
  const [hoveredTab, setHoveredTab] = useState<string | null>(null);

  // The URL is the source of truth for the active tab (back/forward safe).
  const activeTab =
    items.find(
      (i) =>
        (i.url === "/" ? pathname === "/" : pathname.startsWith(i.url)) ||
        (i.match ?? []).some((p) => pathname.startsWith(p))
    )?.name ?? null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 z-[60] flex justify-center",
        className ?? "top-2 sm:top-3"
      )}
    >
      <div className="flex pt-8">
        <motion.div
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-cream/90 px-2 py-2 shadow-[0_18px_50px_-20px_rgba(43,33,24,0.7)] backdrop-blur-xl sm:gap-2"
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.name;
            const isHovered = hoveredTab === item.name;

            return (
              <Link
                key={item.name}
                href={item.url}
                onClick={(e) => {
                  if (item.action) {
                    e.preventDefault();
                    item.action();
                  }
                }}
                onMouseEnter={() => setHoveredTab(item.name)}
                onMouseLeave={() => setHoveredTab(null)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative cursor-pointer rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 sm:px-5",
                  "text-night/60 hover:text-night",
                  isActive && "text-night"
                )}
              >
                {/* active glow — layered gold blurs + a slow shine sweep */}
                {isActive && (
                  <motion.div
                    className="absolute inset-0 -z-10 overflow-hidden rounded-full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0.35, 0.55, 0.35], scale: [1, 1.03, 1] }}
                    transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                  >
                    <div className="absolute inset-0 rounded-full bg-gold/25 blur-md" />
                    <div className="absolute inset-[-4px] rounded-full bg-gold/20 blur-xl" />
                    <div className="absolute inset-[-8px] rounded-full bg-gold/10 blur-2xl" />
                    <div
                      className="absolute inset-0 bg-gradient-to-r from-gold/0 via-gold/25 to-gold/0"
                      style={{ animation: "shine 3s ease-in-out infinite" }}
                    />
                  </motion.div>
                )}

                {/* desktop: label (+ badge beside it) */}
                <span className="relative z-10 hidden items-center gap-1.5 md:inline-flex">
                  {item.name}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      key={item.badge}
                      className="badge-pop grid h-[18px] min-w-[18px] place-items-center rounded-full bg-chili px-1 text-[10px] font-bold text-[#faf3e6]"
                    >
                      {item.badge}
                    </span>
                  )}
                </span>

                {/* mobile: icon (+ badge dot) */}
                <span className="relative z-10 grid place-items-center md:hidden">
                  <Icon size={18} strokeWidth={2.5} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      key={item.badge}
                      className="badge-pop absolute -right-1.5 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-chili px-0.5 text-[10px] font-bold text-[#faf3e6]"
                    >
                      {item.badge}
                    </span>
                  )}
                </span>

                {/* hover sheen */}
                <AnimatePresence>
                  {isHovered && !isActive && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="absolute inset-0 -z-10 rounded-full bg-white/10"
                    />
                  )}
                </AnimatePresence>

                {/* the mascot — hops between tabs via shared layoutId */}
                {isActive && (
                  <motion.div
                    layoutId="bite-mascot"
                    className="pointer-events-none absolute -bottom-12 left-1/2 -translate-x-1/2"
                    initial={false}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <div className="relative h-12 w-12">
                      <motion.div
                        className="absolute bottom-0 left-1/2 h-10 w-10 -translate-x-1/2 rounded-full bg-[#faf6ec] shadow-[0_6px_16px_-6px_rgba(43,33,24,0.5)]"
                        animate={
                          hoveredTab
                            ? {
                                scale: [1, 1.1, 1],
                                rotate: [0, -5, 5, 0],
                                transition: { duration: 0.5, ease: "easeInOut" },
                              }
                            : {
                                y: [0, -3, 0],
                                transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                              }
                        }
                      >
                        {/* eyes */}
                        <motion.div
                          className="absolute h-2 w-2 rounded-full bg-cream"
                          style={{ left: "25%", top: "40%" }}
                          animate={
                            hoveredTab
                              ? { scaleY: [1, 0.2, 1], transition: { duration: 0.2, times: [0, 0.5, 1] } }
                              : {}
                          }
                        />
                        <motion.div
                          className="absolute h-2 w-2 rounded-full bg-cream"
                          style={{ right: "25%", top: "40%" }}
                          animate={
                            hoveredTab
                              ? { scaleY: [1, 0.2, 1], transition: { duration: 0.2, times: [0, 0.5, 1] } }
                              : {}
                          }
                        />
                        {/* blush */}
                        <div className="absolute left-[15%] top-[55%] h-1.5 w-2 rounded-full bg-chili/40" />
                        <div className="absolute right-[15%] top-[55%] h-1.5 w-2 rounded-full bg-chili/40" />
                        {/* smile */}
                        <div className="absolute left-[30%] top-[60%] h-2 w-4 rounded-full border-b-2 border-cream" />
                        {/* sparkles on hover */}
                        <AnimatePresence>
                          {hoveredTab && (
                            <>
                              <motion.span
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0 }}
                                className="absolute -right-1 -top-1 text-xs"
                              >
                                ✨
                              </motion.span>
                              <motion.span
                                initial={{ opacity: 0, scale: 0 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0 }}
                                transition={{ delay: 0.1 }}
                                className="absolute -top-2 left-0 text-xs"
                              >
                                ✨
                              </motion.span>
                            </>
                          )}
                        </AnimatePresence>
                      </motion.div>
                      {/* little gold diamond tail — points up at the pill */}
                      <motion.div
                        className="absolute -top-1 left-1/2 h-4 w-4 -translate-x-1/2"
                        animate={
                          hoveredTab
                            ? { y: [0, -4, 0], transition: { duration: 0.3, repeat: Infinity, repeatType: "reverse" } }
                            : { y: [0, 2, 0], transition: { duration: 1, repeat: Infinity, ease: "easeInOut", delay: 0.5 } }
                        }
                      >
                        <div className="h-full w-full origin-center rotate-45 bg-gold" />
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </Link>
            );
          })}

          {trailing && (
            <div className="ml-1 border-l border-white/10 pl-1 sm:ml-2 sm:pl-2">{trailing}</div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
