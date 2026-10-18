"use client";

import { useCallback } from "react";
import { HeroScrub} from "@/components/ui/hero-scrub";

/**
 * Cinematic scroll-scrubbed hero — a REEL of burgers.
 *
 * The car demo works because the frames visibly change as you scroll (the car
 * spins through angles). A subtle zoom on a single photo doesn't read as motion,
 * so instead this cuts through many different burgers — each scroll beat lands
 * on a new one, like flipping through the grill.
 *
 * All frames are served at a fixed 1200×750 (1.6 aspect) with a centered crop,
 * and every pick shares a dark, moody backdrop so the cuts feel like one
 * cohesive sequence rather than a strobing slideshow. `frameCount` equals the
 * image count: one scroll beat per burger, paced by the scrub itself.
 */

// Curated: dark/neutral backdrops, centered subject, no visible 3rd-party
// branding. Each verified to load (HTTP 200) before shipping.
const BURGERS = [
  "photo-1607013251379-e6eecfffe234", // hero double, dramatic dark
  "photo-1568901346375-23c9450c58cd", // double patty, slate bg
  "photo-1571091718767-18b5b1457add", // sesame bun, dark wood
  "photo-1586190848861-99aa4a171e90", // glossy bacon cheese, black
  "photo-1572802419224-296b0aeee0d9", // sesame double, cool backdrop
  "photo-1603064752734-4c48eff53d05", // clean dark bg
  "photo-1596662951482-0c4ba74a6df6", // dark, moody
  "photo-1615297928064-24977384d0da", // bokeh lights, fried chicken burger
  "photo-1551782450-a2132b4ba21d", // black bg + fries basket
  "photo-1561758033-d89a9ad46330", // dark bg + fries
];

const FRAME_W = 1200;
const FRAME_H = 750;

export default function HeroScrubSection() {
  // Stable identity: HeroScrub's loader effect depends on frameUrl, so an
  // inline arrow would retrigger a full reload on every internal re-render.
  const frameUrl = useCallback((i: number) => {
    const photo = BURGERS[i % BURGERS.length];
    const params = new URLSearchParams({
      fit: "crop",
      crop: "entropy", // centered subject crop, keeps every burger framed alike
      w: String(FRAME_W),
      h: String(FRAME_H),
      q: "60",
      fm: "webp",
    });
    return `https://images.unsplash.com/${photo}?${params.toString()}`;
  }, []);

  return (
    <HeroScrub
      frameCount={BURGERS.length}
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
