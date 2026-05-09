"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

function linkClasses(isActive: boolean): string {
  return [
    "rounded-md px-3 py-2 text-sm font-medium transition-colors",
    isActive
      ? "bg-zinc-900 text-white"
      : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900",
  ].join(" ");
}

export default function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-10 border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <p className="text-sm font-semibold tracking-tight text-zinc-900">Developer Productivity MVP</p>
        <div className="flex items-center gap-2">
          <Link href="/" className={linkClasses(pathname === "/")}>
            IC Dashboard
          </Link>
          <Link href="/manager" className={linkClasses(pathname === "/manager")}>
            Manager Summary
          </Link>
        </div>
      </div>
    </nav>
  );
}
