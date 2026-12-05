import type { ReactNode } from "react";

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicIndic(num: number): string {
  return String(num)
    .split("")
    .map((ch) => {
      const d = Number(ch);
      return Number.isNaN(d) ? ch : ARABIC_DIGITS[d];
    })
    .join("");
}

/** Cute pink scalloped flower badge with Arabic-Indic number (١، ٢، ٣...) */
export function ArabicNumberBadge({
  number,
  size = "md",
}: {
  number: number;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "w-8 h-8 text-sm" : "w-9 h-9 sm:w-10 sm:h-10 text-base sm:text-lg";
  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${dim} font-arabic font-bold text-[#7A103C] select-none`}
    >
      <svg
        viewBox="0 0 44 44"
        className="absolute inset-0 w-full h-full drop-shadow-[0_2px_3px_rgba(190,24,93,0.28)]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="pinkFlowerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFB6D5" />
            <stop offset="100%" stopColor="#F466A1" />
          </linearGradient>
        </defs>
        <path
          d="M22 2 C25 2 27 5 30 5 C33 5 36 8 36 11 C39 13 41 16 40 19 C42 22 42 25 39 28 C40 31 38 35 35 36 C34 39 30 41 27 40 C24 42 20 42 17 40 C14 41 10 39 9 36 C6 35 4 31 5 28 C2 25 2 22 4 19 C3 16 5 13 8 11 C8 8 11 5 14 5 C17 5 19 2 22 2 Z"
          fill="url(#pinkFlowerGrad)"
          stroke="#C2185B"
          strokeWidth="1.6"
        />
        <circle cx="22" cy="22" r="13.5" fill="#FFE6F1" opacity="0.65" />
      </svg>
      <span className="relative z-10 leading-none pt-0.5">
        {toArabicIndic(number)}
      </span>
    </span>
  );
}

/** Cheerful 2D glossy storybook icons for Kaedah rules & Khulasah mind-map branches */
export function ConceptIcon2D({
  index,
  className = "w-11 h-11",
}: {
  index: number;
  className?: string;
}) {
  const variant = index % 4;
  if (variant === 0) {
    // Glossy 2D Open / Stacked Book (Ism / Noun)
    return (
      <svg viewBox="0 0 64 64" className={`${className} shrink-0 drop-shadow-[0_3px_4px_rgba(3,105,161,0.25)]`} aria-hidden="true">
        <path
          d="M8 22 L34 10 L56 20 L30 33 Z"
          fill="#38BDF8"
          stroke="#075985"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M8 22 V35 L30 47 V33 Z"
          fill="#0284C7"
          stroke="#075985"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M30 33 L56 20 V33 L30 47 Z"
          fill="#FEF3C7"
          stroke="#075985"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M11 38 L30 48 L54 36 V44 L30 56 L11 46 Z"
          fill="#F59E0B"
          stroke="#92400E"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (variant === 1) {
    // Cheerful 2D Action / Motion Spark (Fi'il / Verb)
    return (
      <svg viewBox="0 0 64 64" className={`${className} shrink-0 drop-shadow-[0_3px_4px_rgba(190,24,93,0.25)]`} aria-hidden="true">
        <circle cx="37" cy="14" r="7" fill="#FDE68A" stroke="#9A3412" strokeWidth="2.4" />
        <path
          d="M28 24 C32 22 39 22 42 26 L49 32 C51 34 49 38 46 37 L38 33 L35 42 L44 51 C46 53 43 57 40 55 L29 45 L21 53 C18 55 15 52 17 49 L25 40 L27 31 L18 33 C15 34 14 30 17 28 Z"
          fill="#FB923C"
          stroke="#9A3412"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="9" y1="22" x2="17" y2="22" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
        <line x1="6" y1="30" x2="13" y2="30" stroke="#F43F5E" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 2) {
    // Cheerful 2D Wooden Signpost (Harf / Particle / Direction)
    return (
      <svg viewBox="0 0 64 64" className={`${className} shrink-0 drop-shadow-[0_3px_4px_rgba(21,128,61,0.25)]`} aria-hidden="true">
        <rect x="29" y="10" width="6" height="46" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
        <path
          d="M12 16 H46 L54 22 L46 28 H12 Z"
          fill="#FBBF24"
          stroke="#78350F"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M52 33 H18 L10 39 L18 45 H52 Z"
          fill="#F59E0B"
          stroke="#78350F"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  // Cheerful 2D Glowing Star & Compass (General / 4th Concept)
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0 drop-shadow-[0_3px_4px_rgba(180,83,9,0.25)]`} aria-hidden="true">
      <polygon
        points="32,8 39,23 56,25 43,36 47,53 32,44 17,53 21,36 8,25 25,23"
        fill="#FCD34D"
        stroke="#B45309"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="6" fill="#FFFBEB" />
    </svg>
  );
}

/** Shared pastel palette cycling cleanly for Rule Cards, Tree Branches, and Exercise Columns */
export const PASTEL_THEMES = [
  {
    cardBg: "from-[#EEF8FF] via-[#E1F3FF] to-[#D4ECFF]",
    cardBorder: "border-[#74BCEE]",
    pillBg: "from-[#35A0FF] via-[#1777E8] to-[#0C4EB8]",
    pillBorder: "border-[#0B46A4]",
    numText: "text-[#0C4EB8]",
    accentText: "text-[#0B4A8A]",
    colHeader: "bg-[#8CD1FF] text-[#0B2D52]",
    colCell: "bg-[#F0F9FF]",
  },
  {
    cardBg: "from-[#FFF1F7] via-[#FDE4F0] to-[#FBD5E7]",
    cardBorder: "border-[#EA8AB7]",
    pillBg: "from-[#F04998] via-[#CF2475] to-[#9B1253]",
    pillBorder: "border-[#8A0E49]",
    numText: "text-[#9B1253]",
    accentText: "text-[#8D124B]",
    colHeader: "bg-[#F79FC6] text-[#5C0E34]",
    colCell: "bg-[#FFF5F9]",
  },
  {
    cardBg: "from-[#EEFCF2] via-[#DFF8E7] to-[#CCF3D9]",
    cardBorder: "border-[#72CA8D]",
    pillBg: "from-[#32C852] via-[#169C37] to-[#0B6D24]",
    pillBorder: "border-[#095E1E]",
    numText: "text-[#0B6D24]",
    accentText: "text-[#0A5A22]",
    colHeader: "bg-[#9DE68D] text-[#124518]",
    colCell: "bg-[#F2FCF1]",
  },
  {
    cardBg: "from-[#FFF8EB] via-[#FEF0D2] to-[#FCE3B4]",
    cardBorder: "border-[#E9B45A]",
    pillBg: "from-[#FF9424] via-[#EA5E0C] to-[#BA3E05]",
    pillBorder: "border-[#9E3404]",
    numText: "text-[#BA3E05]",
    accentText: "text-[#8C3206]",
    colHeader: "bg-[#FBD17B] text-[#5C2B05]",
    colCell: "bg-[#FFFBF0]",
  },
] as const;

interface OrnateParchmentFrameProps {
  variant: "qawaid" | "khulasah" | "tamrinat";
  children: ReactNode;
}

/**
 * Golden-bordered cream parchment frame with emerald-gold Islamic geometric
 * corner flourishes and floating top header plaque (matching the 4-panel design).
 */
export function OrnateParchmentFrame({
  variant,
  children,
}: OrnateParchmentFrameProps) {
  const isEmeraldBadge = variant === "qawaid";
  const badgeTitleAr =
    variant === "qawaid"
      ? "الْقَوَاعِدُ :"
      : variant === "khulasah"
        ? "الْخُلَاصَةُ"
        : "تَمْرِينَاتٌ";

  return (
    <div className="relative pt-7 sm:pt-8">
      {/* Floating Centered Header Plaque */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20">
        <div
          className={`relative inline-flex items-center gap-2.5 sm:gap-3 px-7 sm:px-10 py-2 sm:py-2.5 rounded-full border-[3px] shadow-[0_6px_16px_rgba(12,56,42,0.24),inset_0_2px_2px_rgba(255,255,255,0.45)] ${
            isEmeraldBadge
              ? "bg-gradient-to-b from-[#0E8845] via-[#086732] to-[#044922] border-[#F5B82E] text-white"
              : "bg-gradient-to-b from-[#FFF194] via-[#FCD036] to-[#F29C07] border-[#B46906] text-[#2F1A04]"
          }`}
        >
          {/* Icon per variant */}
          {variant === "qawaid" && (
            <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" aria-hidden="true">
              <path d="M6 18 L24 10 L40 17 L22 25 Z" fill="#A855F7" stroke="#4C1D95" strokeWidth="2" />
              <path d="M6 18 V26 L22 33 V25 Z" fill="#7E22CE" stroke="#4C1D95" strokeWidth="2" />
              <path d="M22 25 L40 17 V25 L22 33 Z" fill="#FEF3C7" stroke="#4C1D95" strokeWidth="2" />
              <path d="M8 29 L22 36 L38 29 V35 L22 42 L8 35 Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
            </svg>
          )}
          {variant === "khulasah" && (
            <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" aria-hidden="true">
              <circle cx="22" cy="18" r="11" fill="#FEF08A" stroke="#B45309" strokeWidth="2.4" />
              <path d="M17 28 H27 L25 35 H19 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
              <line x1="22" y1="3" x2="22" y2="6" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="7" y1="18" x2="4" y2="18" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="40" y1="18" x2="37" y2="18" stroke="#EA580C" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          )}
          {variant === "tamrinat" && (
            <svg viewBox="0 0 44 44" className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" aria-hidden="true">
              <path
                d="M12 32 L31 13 L37 19 L18 38 L9 40 Z"
                fill="#FBBF24"
                stroke="#92400E"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path d="M31 13 L35 9 L41 15 L37 19 Z" fill="#F43F5E" stroke="#881337" strokeWidth="2" />
              <polygon points="9,40 12,32 18,38" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.8" />
            </svg>
          )}

          <span
            dir="rtl"
            className="font-arabic-display text-2xl sm:text-3xl font-bold leading-none drop-shadow-[0_1px_0_rgba(0,0,0,0.22)]"
          >
            {badgeTitleAr}
          </span>
        </div>
      </div>

      {/* Main Golden-Bordered Cream Parchment Board */}
      <div className="relative rounded-[28px] bg-gradient-to-b from-[#FFFDF4] via-[#FFFBF0] to-[#FEF7E0] border-[4px] border-[#EAB308] shadow-[0_14px_34px_rgba(12,56,92,0.18),inset_0_0_0_2px_rgba(255,255,255,0.85)] overflow-hidden">
        {/* Top-Left Emerald-Gold Islamic Corner Flourish */}
        <svg
          viewBox="0 0 110 80"
          className="pointer-events-none absolute top-0 left-0 w-24 sm:w-32 h-auto opacity-95"
          aria-hidden="true"
        >
          <path
            d="M0 0 H102 C82 8 68 22 50 28 C30 34 14 52 0 74 Z"
            fill="#0A763B"
            stroke="#EAB308"
            strokeWidth="3"
          />
          <path
            d="M8 8 H74 C58 14 48 22 36 26 C22 31 14 42 8 54 Z"
            fill="none"
            stroke="#FDE047"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <circle cx="24" cy="18" r="4" fill="#FDE047" />
        </svg>

        {/* Top-Right Emerald-Gold Islamic Corner Flourish */}
        <svg
          viewBox="0 0 110 80"
          className="pointer-events-none absolute top-0 right-0 w-24 sm:w-32 h-auto opacity-95 scale-x-[-1]"
          aria-hidden="true"
        >
          <path
            d="M0 0 H102 C82 8 68 22 50 28 C30 34 14 52 0 74 Z"
            fill="#0A763B"
            stroke="#EAB308"
            strokeWidth="3"
          />
          <path
            d="M8 8 H74 C58 14 48 22 36 26 C22 31 14 42 8 54 Z"
            fill="none"
            stroke="#FDE047"
            strokeWidth="1.6"
            strokeDasharray="4 3"
          />
          <circle cx="24" cy="18" r="4" fill="#FDE047" />
        </svg>

        {/* Board Inner Content */}
        <div className="relative z-10 px-4 sm:px-7 md:px-9 pt-10 sm:pt-12 pb-6 sm:pb-8">
          {children}
        </div>
      </div>
    </div>
  );
}
