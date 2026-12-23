import { GrainGradient } from "@/components/grain-gradient";

/**
 * Hero ambient backdrop: WebGL GrainGradient (#09090B → #064E3B → #22C55E) kept to a soft emerald
 * aura, with the CSS --hero-fallback gradient underneath (shown when WebGL is unavailable or before
 * the first frame) and a bottom fade into the canvas so there is no seam.
 */
export function SiteBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] overflow-hidden md:h-[760px]">
      <div className="absolute inset-0 [background:var(--hero-fallback)]" />
      <GrainGradient
        className="absolute inset-0 opacity-50"
        style={{ background: "transparent" }}
        angle={-12}
        position={-0.2}
        curve={0.35}
        softness={0.4}
        scale={1.25}
        grain={0.22}
        speed={0.6}
      />
      <div className="absolute inset-0 [background:radial-gradient(900px_520px_at_85%_10%,rgba(9,9,11,0.55),transparent_70%)]" />
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-b from-transparent to-[var(--surface-canvas)]" />
    </div>
  );
}
