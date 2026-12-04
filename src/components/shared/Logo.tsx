import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showBadge?: boolean;
  collapsed?: boolean;
  className?: string;
}

export function Logo({
  href = "/",
  size = "md",
  showBadge = false,
  collapsed = false,
  className,
}: LogoProps) {
  const iconSizes = {
    sm: "h-8 w-8 rounded-xl",
    md: "h-9 w-9 rounded-xl",
    lg: "h-10 w-10 rounded-2xl",
  };

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-xl",
  };

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#7966E8] via-[#8E7BF0] to-[#397BC4] text-white shadow-[0_6px_18px_rgba(121,102,232,0.32)] ring-2 ring-[#F0EDFF]",
          iconSizes[size]
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="h-4.5 w-4.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
        >
          <path d="M5 10v4" />
          <path d="M9 6v12" />
          <path d="M13 8v8" />
          <path d="M17 5v14" />
          <path d="M21 10v4" />
        </svg>
      </span>
      {!collapsed && (
        <>
          <span
            className={cn(
              "font-bold tracking-tight text-[#26334A]",
              textSizes[size]
            )}
          >
            Evocs
          </span>
          {showBadge && (
            <span className="rounded-full border border-[#C9BEFF] bg-[#F0EDFF] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#7966E8]">
              AI
            </span>
          )}
        </>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
