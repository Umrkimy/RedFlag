"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/cn";

type Drop = { x: number; y: number; speed: number; length: number };
type Mote = { x: number; y: number; vx: number; vy: number; phase: number; size: number };

export function Weather({ rain = 0, dust = 0, className }: { rain?: number; dust?: number; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || reduceMotion) return;
    const scale = 3;
    let width = 0;
    let height = 0;
    let drops: Drop[] = [];
    let motes: Mote[] = [];
    let frame = 0;

    function resize() {
      if (!element) return;
      width = Math.ceil(element.clientWidth / scale);
      height = Math.ceil(element.clientHeight / scale);
      element.width = width;
      element.height = height;
      drops = Array.from({ length: rain }, () => ({ x: Math.random() * width, y: Math.random() * height, speed: 2 + Math.random() * 2, length: 2 + Math.floor(Math.random() * 3) }));
      motes = Array.from({ length: dust }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.06,
        vy: -0.02 - Math.random() * 0.05,
        phase: Math.random() * Math.PI * 2,
        size: Math.random() < 0.2 ? 2 : 1,
      }));
    }

    function draw(time: number) {
      if (!context) return;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "rgb(180 205 255 / 0.55)";
      for (const drop of drops) {
        drop.y += drop.speed;
        drop.x -= drop.speed * 0.25;
        if (drop.y > height) {
          drop.y = -drop.length;
          drop.x = Math.random() * (width + 20);
        }
        context.fillRect(Math.round(drop.x), Math.round(drop.y), 1, drop.length);
      }
      for (const mote of motes) {
        mote.x += mote.vx;
        mote.y += mote.vy;
        if (mote.y < -2) mote.y = height + 2;
        if (mote.x < -2) mote.x = width + 2;
        if (mote.x > width + 2) mote.x = -2;
        const alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(time / 900 + mote.phase));
        context.fillStyle = `rgb(255 220 160 / ${alpha.toFixed(2)})`;
        context.fillRect(Math.round(mote.x), Math.round(mote.y), mote.size, mote.size);
      }
      frame = requestAnimationFrame(draw);
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [dust, rain, reduceMotion]);

  return <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none [image-rendering:pixelated]", className)} />;
}
