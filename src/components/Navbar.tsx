import Link from "next/link";
import Logo from "./Logo";
import { BOOKING_URL } from "@/lib/constants";

const LINKS = [
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#recovery", label: "Results" },
  { href: "/industries", label: "Industries" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/90">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" aria-label="Kortex Recover home">
          <Logo />
        </Link>

        <div className="hidden items-center gap-8 text-sm text-muted md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <Link
          href={BOOKING_URL}
          className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-background transition-opacity hover:opacity-90 sm:px-5"
        >
          Book a Call
        </Link>
      </nav>
    </header>
  );
}
