import Link from "next/link";
import { LogoMark } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="mx-auto max-w-[1400px] px-5 pb-8 pt-10 sm:px-8">
      <div className="flex flex-col gap-4 border-t border-line pt-6 text-xs text-mute sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2">
          <LogoMark variant="light" className="h-5 w-auto" />
          © 2026 HireRight Tech. Built on CallKaro AI.
        </p>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/candidates" className="transition-colors hover:text-ink">Candidates</Link>
          <Link href="/reports" className="transition-colors hover:text-ink">Reports</Link>
          <a href="#faq" className="transition-colors hover:text-ink">FAQ</a>
        </nav>
      </div>
    </footer>
  );
}
