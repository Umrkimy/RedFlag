export function DeskLamp() {
  return (
    <div aria-hidden="true" className="motion-loop pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute -top-10 right-[6%] h-[75%] w-[55%] origin-top-right bg-[radial-gradient(ellipse_60%_70%_at_85%_10%,rgb(255_210_140/0.22),transparent_70%)]"
        style={{ animation: "lamp-flicker 11s infinite" }}
      />
      <div
        className="absolute top-[8%] right-[18%] h-[70%] w-[34%] -skew-x-12 bg-[repeating-linear-gradient(180deg,rgb(150_180_255/0.05)_0_14px,transparent_14px_40px),linear-gradient(rgb(120_150_230/0.07),rgb(120_150_230/0.02))] bg-[length:6px_40px,100%_100%]"
        style={{ animation: "rain-shadow 1.6s linear infinite", maskImage: "linear-gradient(transparent, black 20%, black 70%, transparent)" }}
      />
      <svg viewBox="0 0 40 30" shapeRendering="crispEdges" className="absolute -top-1 right-[4%] w-40 drop-shadow-[0_6px_10px_rgb(0_0_0/0.5)] [image-rendering:pixelated]">
        <rect x="30" y="0" width="3" height="10" fill="#3a3129" />
        <rect x="14" y="8" width="19" height="3" fill="#3a3129" />
        <rect x="6" y="10" width="14" height="3" fill="#7a2620" />
        <rect x="4" y="13" width="18" height="3" fill="#9b3027" />
        <rect x="2" y="16" width="22" height="3" fill="#b8382d" />
        <rect x="6" y="19" width="14" height="2" fill="#ffe2a8" style={{ animation: "lamp-flicker 11s infinite" }} />
      </svg>
    </div>
  );
}
