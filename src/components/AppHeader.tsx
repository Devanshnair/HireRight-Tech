"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

const navItems = [
  { href: "/candidates", label: "Candidates" },
  { href: "/reports", label: "Reports" },
];

export function AppHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur-md">
      <nav
        aria-label="Workspace navigation"
        className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 sm:px-8"
      >
        <Link href="/" className="flex items-center" aria-label="HireRight Tech home">
          <BrandLogo variant="light" />
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {navItems.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex h-9 items-center rounded-full px-4 text-sm font-medium transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "text-mute hover:bg-fog hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
