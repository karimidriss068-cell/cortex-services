// Radar-grid backdrop for the HUD page: repeating CSS gradients, no
// assets, cheap at any viewport (docs/design-research.md, "Futuristic
// HUD look"). Fixed so it doesn't repaint per chapter as the page scrolls.
export default function HudGrid() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 opacity-40"
      style={{
        backgroundImage:
          "linear-gradient(rgba(155,108,240,0.14) 1px, transparent 1px), " +
          "linear-gradient(90deg, rgba(155,108,240,0.14) 1px, transparent 1px), " +
          "radial-gradient(circle at 50% 0%, rgba(155,108,240,0.12), transparent 60%)",
        backgroundSize: "44px 44px, 44px 44px, 100% 100%",
      }}
    />
  );
}
