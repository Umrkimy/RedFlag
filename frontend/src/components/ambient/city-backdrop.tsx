import { NightCity } from "@/components/ambient/night-city";
import { Weather } from "@/components/ambient/weather";

export function CityBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080a1c]">
      <NightCity className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_45%,rgb(8_10_28/0.55),transparent_75%)]" />
      <Weather rain={160} className="absolute inset-0 size-full" />
    </div>
  );
}
