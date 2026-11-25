interface BrandMarkProps {
  showSubtitle?: boolean;
  size?: "sm" | "md";
}

export function BrandMark({
  showSubtitle = false,
  size = "md",
}: BrandMarkProps) {
  const boxSize = size === "sm" ? "h-7 w-7 rounded-lg" : "h-8 w-8 rounded-lg";
  const svgSize = size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`flex shrink-0 items-center justify-center bg-indigo-600 text-white ${boxSize}`}
        aria-hidden="true"
      >
        <svg
          className={svgSize}
          viewBox="0 0 20 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="2.75"
            y="2.75"
            width="6"
            height="6"
            rx="1.5"
            fill="currentColor"
          />
          <rect
            x="11.25"
            y="2.75"
            width="6"
            height="6"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <rect
            x="2.75"
            y="11.25"
            width="6"
            height="6"
            rx="1.5"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <circle cx="14.25" cy="14.25" r="2.75" fill="currentColor" />
        </svg>
      </span>
      <span className="flex flex-col text-left leading-tight">
        <span className="text-[15px] font-semibold tracking-tight text-zinc-900">
          SpaceKarsa
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-normal text-zinc-500">
            Study Canvas
          </span>
        )}
      </span>
    </span>
  );
}
