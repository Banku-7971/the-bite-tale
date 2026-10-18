"use client";

import { useCallback } from "react";
import { HeroScrub } from "@/components/ui/hero-scrub";

/**
 * Cinematic scroll-scrubbed hero.
 *
 * Instead of a 300-frame car spin, this pushes IN to a single hero burger as
 * you scroll — a real frame sequence generated via Unsplash/imgix focal-point
 * zoom (`fp-z`), so every frame is a slightly tighter crop of the same shot.
 * That reads as one continuous camera move rather than a slideshow.
 *
 * Frames are kept to a consistent 1.6 aspect (800×500) so the canvas never
 * jumps, and to ~26 frames / ~100KB each to keep the homepage light.
 */

const HERO_BURGER = "photo-1607013251379-e6eecfffe234";
const FRAME_COUNT = 26;
const FRAME_W = 800;
const FRAME_H = 500;

// Zoom range: 1 = full shot, 2.2 = tight on the patty. Tuned to land on the
// sauciest part of the burger for the "immerse" beat.
const ZOOM_START = 1;
const ZOOM_END = 2.2;

export default function HeroScrubSection() {
  // Stable identity: HeroScrub's loader effect depends on frameUrl, so an
  // inline arrow would retrigger a full reload on every internal re-render.
  const frameUrl = useCallback((i: number) => {
    const t = FRAME_COUNT <= 1 ? 0 : i / (FRAME_COUNT - 1);
    const z = (ZOOM_START + t * (ZOOM_END - ZOOM_START)).toFixed(3);
    const params = new URLSearchParams({
      fit: "crop",
      crop: "focalpoint",
      "fp-x": "0.5",
      "fp-y": "0.5",
      "fp-z": z,
      w: String(FRAME_W),
      h: String(FRAME_H),
      q: "58",
      fm: "webp",
    });
    return `https://images.unsplash.com/${HERO_BURGER}?${params.toString()}`;
  }, []);

  return (
    <HeroScrub
      frameCount={FRAME_COUNT}
      frameUrl={frameUrl}
      titleTop="The Bite"
      titleBottom="Tale"
      bgClassName="bg-[#1c130a]"
      accentHex="#b87a08"
      defaultAspect={FRAME_W / FRAME_H}
      pinMultiple={2.6}
      titleClassName="font-display italic"
    />
  );
}
