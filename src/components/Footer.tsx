export default function Footer() {
  return (
    <footer className="border-t border-border px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted sm:flex-row">
        <p>
          Kortex <span className="text-accent">Recover</span>
        </p>
        <p>&copy; {new Date().getFullYear()} Kortex Recover. All rights reserved.</p>
      </div>
    </footer>
  );
}
