import Logo from "./Logo";
import { BOOKING_URL } from "@/lib/constants";

const LINKS = [
  { href: "#stats", label: "Results" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#industries", label: "Industries" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a href="#" aria-label="Kortex Recover home">
          <Logo />
        </a>

        <div className="hidden items-center gap-8 text-sm text-muted md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </div>

        <a
          href={BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 sm:px-5"
        >
          Book a Call
        </a>
      </nav>
    </header>
  );
}
