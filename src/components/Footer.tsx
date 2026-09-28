import BrandLockup from "./BrandLockup";
import { BOOKING_URL } from "@/lib/constants";

export default function Footer() {
  return (
    <footer className="border-t border-border px-6 py-16">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-10">
        <BrandLockup />
        <div className="flex items-center gap-6 text-sm text-muted">
          <a
            href={BOOKING_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-foreground"
          >
            Book a Call
          </a>
          <span className="h-1 w-1 rounded-full bg-border" />
          <p>&copy; {new Date().getFullYear()} Kortex Recover</p>
        </div>
      </div>
    </footer>
  );
}
