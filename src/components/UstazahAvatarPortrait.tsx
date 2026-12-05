import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { USTAZAH_BG_URL, USTAZAH_CUTOUT_URL } from "../data/ustazahScope";

interface UstazahAvatarPortraitProps {
  isSpeaking: boolean;
  voiceLevel?: number;
  className?: string;
  roundedClassName?: string;
  alt?: string;
}

/**
 * Layered Malay Ustazah head-and-shoulders portrait:
 * - Background layer stays 100% static at all times.
 * - Foreground head-and-shoulders cutout moves naturally ONLY when speaking.
 */
export function UstazahAvatarPortrait({
  isSpeaking,
  voiceLevel = 0,
  className = "w-full h-full",
  roundedClassName = "rounded-full",
  alt = "Ustazah Fatimah (Ustazah Digital)",
}: UstazahAvatarPortraitProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);

  const energy = isSpeaking ? Math.max(0.2, Math.min(1, voiceLevel)) : 0;
  const shouldMove = isSpeaking && !prefersReducedMotion;

  return (
    <div
      className={`relative overflow-hidden bg-[#D9E0CD] select-none ${roundedClassName} ${className}`}
    >
      {imgFailed ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#E3E9DA] to-[#C8D4B8] text-[#0B6E4F]">
          <span className="font-arabic-display text-2xl font-bold">أستاذة</span>
          <span className="text-[10px] font-semibold mt-0.5">Ustazah</span>
        </div>
      ) : (
        <>
          {/* Layer 1: Completely static botanical background (zero movement) */}
          <img
            src={USTAZAH_BG_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover scale-[1.09] pointer-events-none"
          />

          {/* Layer 2: Isolated head & shoulders cutout — moves ONLY while speaking */}
          <motion.div
            animate={
              shouldMove
                ? {
                    rotate: [0, -1.6 - energy * 1.1, 1.4 + energy * 0.9, -1.0, 0.7, 0],
                    y: [0, -2.2 - energy * 1.8, 0.4, -1.6 - energy * 1.2, 0],
                    scaleY: [1, 1.012 + energy * 0.012, 0.998, 1.01 + energy * 0.008, 1],
                  }
                : {
                    rotate: 0,
                    y: 0,
                    scaleY: 1,
                  }
            }
            transition={
              shouldMove
                ? {
                    duration: 1.7,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
                : {
                    duration: 0.25,
                    ease: "easeOut",
                  }
            }
            style={{ transformOrigin: "50% 92%" }}
            className="absolute inset-0 w-full h-full pointer-events-none will-change-transform"
          >
            <img
              src={USTAZAH_CUTOUT_URL}
              alt={alt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover scale-[1.09] translate-y-[2%]"
            />
          </motion.div>
        </>
      )}
    </div>
  );
}
