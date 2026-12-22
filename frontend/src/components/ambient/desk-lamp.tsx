export function DeskLamp() {
  return (
    <div aria-hidden="true" className="motion-loop pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0 bg-[radial-gradient(ellipse_38%_55%_at_90%_4%,rgb(255_210_140/0.2),transparent_100%)]"
        style={{ animation: "lamp-flicker 11s infinite" }}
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
