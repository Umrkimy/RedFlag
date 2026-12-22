const rows = [
  "................",
  "..OOOOOOOOOOOO..",
  ".OKKKKKKKKKKKKO.",
  ".OKKWRRRRRRKKKO.",
  ".OKKWRRRWRRRKKO.",
  ".OKKWRRRWRRRRKO.",
  ".OKKWRRRRRRRKKO.",
  ".OKKWRRRWRRKKKO.",
  ".OKKWKKKKKKKKKO.",
  ".OKKWKKKKKKKKKO.",
  "..OKWKKKKKKKKO..",
  "..OKKKKKKKKKKO..",
  "...OKKKKKKKKO...",
  "....OKKKKKKO....",
  ".....OOKKOO.....",
  ".......OO.......",
];

const colours: Record<string, string> = { O: "#0a0706", K: "#2d2620", R: "#d8312b", W: "#f3ead8" };

export function PixelLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" className={className}>
      {rows.flatMap((row, y) => [...row].map((cell, x) => (cell === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colours[cell]} />)))}
    </svg>
  );
}
