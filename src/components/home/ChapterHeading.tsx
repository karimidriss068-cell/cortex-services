type Props = {
  index: string;
  eyebrow: string;
  title: string;
  lede?: string;
  align?: "center" | "left";
};

// Shared header for the homepage's scroll chapters: mono chapter index,
// serif title, one line of body copy at most (the brief wants a short page).
export default function ChapterHeading({ index, eyebrow, title, lede, align = "center" }: Props) {
  const centered = align === "center";
  return (
    <div className={centered ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-accent">
        <span className="text-muted">{index}</span> — {eyebrow}
      </p>
      <h2 className="mt-3 font-serif text-[1.75rem] leading-tight tracking-tight sm:text-4xl md:text-[2.75rem]">
        {title}
      </h2>
      {lede && <p className="mt-3 text-sm text-muted sm:text-base">{lede}</p>}
    </div>
  );
}
