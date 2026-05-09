"use client";

import type { ReactNode } from "react";

type InfoTooltipProps = {
  children: ReactNode;
  content: string;
  className?: string;
};

/**
 * Hover the wrapped trigger to show a compact dark tooltip (CSS only, `group-hover`).
 */
export default function InfoTooltip({ children, content, className = "" }: InfoTooltipProps) {
  return (
    <span className={`group/tooltip relative inline-flex max-w-full items-center ${className}`}>
      {children}
      <span
        role="tooltip"
        className={[
          "pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-[min(18rem,calc(100vw-2rem))]",
          "-translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-left text-xs font-normal leading-snug text-white shadow-lg",
          "opacity-0 transition-opacity duration-150 group-hover/tooltip:opacity-100",
          "invisible group-hover/tooltip:visible",
        ].join(" ")}
      >
        {content}
      </span>
    </span>
  );
}
