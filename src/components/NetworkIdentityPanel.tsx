import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import { PROFILE } from '../data/portfolioData';
import { useTheme } from '../context/ThemeContext';

interface NetworkIdentityPanelProps {
  isNear: boolean;
  shouldReduceMotion: boolean;
  fadeTransition: { duration: number; delay?: number; ease?: [number, number, number, number] };
  panelRef?: React.Ref<HTMLDivElement>;
}

const NAME_LINE_1 = 'SIGIT HASYIM';
const NAME_LINE_2 = 'NASUTION';

export const NetworkIdentityPanel: React.FC<NetworkIdentityPanelProps> = ({
  isNear,
  shouldReduceMotion,
  fadeTransition,
  panelRef,
}) => {
  const { networkTransitionId } = useTheme();
  const bodyRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const nameScanRef = useRef<HTMLDivElement>(null);
  const interferenceBarRef = useRef<HTMLDivElement>(null);
  const prevNearRef = useRef(false);

  // Initial Reveal + Idle State GSAP Glitch Timeline (zero React per-frame re-renders)
  useEffect(() => {
    // Wait until full-screen NetworkCinematicTransition clears so visitor sees the Initial Reveal
    if (networkTransitionId > 0) return;
    if (!bodyRef.current || !line1Ref.current || !line2Ref.current) return;

    const l1 = line1Ref.current;
    const l2 = line2Ref.current;
    const scanBeam = nameScanRef.current;
    const cutBar = interferenceBarRef.current;

    const resetStable = () => {
      gsap.set([l1, l2], {
        '--g-base-clip': 'inset(0 0 0 0)',
        '--g-base-x': '0px',
        '--g-clip-1': 'inset(0 0 100% 0)',
        '--g-x-1': '0px',
        '--g-o-1': 0,
        '--g-clip-2': 'inset(100% 0 0 0)',
        '--g-x-2': '0px',
        '--g-o-2': 0,
      });
      if (scanBeam) gsap.set(scanBeam, { opacity: 0, yPercent: -10 });
      if (cutBar) gsap.set(cutBar, { opacity: 0, scaleX: 0 });
    };

    if (shouldReduceMotion) {
      resetStable();
      return;
    }

    const ctx = gsap.context(() => {
      resetStable();

      const master = gsap.timeline();

      // =====================================================================
      // 1. INITIAL REVEAL (0.00s -> 1.18s):
      //    Fragmented start -> opposing horizontal slices -> scanline cross
      //    -> cyan/blue layer alignment -> sharp readable name
      // =====================================================================
      master
        .set(l1, {
          '--g-base-clip': 'polygon(0 0, 74% 0, 74% 46%, 100% 46%, 100% 100%, 16% 100%, 16% 62%, 0 62%)',
          '--g-base-x': '-3px',
          '--g-clip-1': 'inset(8% 0 52% 0)',
          '--g-x-1': '7px',
          '--g-o-1': 0.92,
          '--g-clip-2': 'inset(54% 0 6% 0)',
          '--g-x-2': '-6px',
          '--g-o-2': 0.88,
        }, 0)
        .set(l2, {
          '--g-base-clip': 'polygon(14% 0, 100% 0, 100% 60%, 80% 60%, 80% 100%, 0 100%, 0 38%, 14% 38%)',
          '--g-base-x': '3.5px',
          '--g-clip-1': 'inset(0% 0 58% 0)',
          '--g-x-1': '-6.5px',
          '--g-o-1': 0.9,
          '--g-clip-2': 'inset(48% 0 10% 0)',
          '--g-x-2': '5.5px',
          '--g-o-2': 0.85,
        }, 0);

      if (cutBar) {
        master.set(cutBar, { opacity: 0.78, scaleX: 0.9, y: 12 }, 0);
      }

      if (scanBeam) {
        master
          .set(scanBeam, { opacity: 0.9, yPercent: -15 }, 0.04)
          .to(scanBeam, { yPercent: 115, duration: 0.78, ease: 'power1.inOut' }, 0.06)
          .to(scanBeam, { opacity: 0, duration: 0.16 }, 0.76);
      }

      // Fragmentation burst step 2 (0.14s)
      master
        .set(l1, {
          '--g-base-clip': 'inset(0 8% 22% 0)',
          '--g-base-x': '2.5px',
          '--g-clip-1': 'inset(24% 0 38% 0)',
          '--g-x-1': '-5.5px',
          '--g-o-1': 0.88,
          '--g-clip-2': 'inset(64% 0 4% 0)',
          '--g-x-2': '5px',
          '--g-o-2': 0.82,
        }, 0.14)
        .set(l2, {
          '--g-base-clip': 'inset(16% 0 0 10%)',
          '--g-base-x': '-2.5px',
          '--g-clip-1': 'inset(10% 0 60% 0)',
          '--g-x-1': '5px',
          '--g-o-1': 0.86,
          '--g-clip-2': 'inset(52% 0 14% 0)',
          '--g-x-2': '-4.5px',
          '--g-o-2': 0.8,
        }, 0.14);

      if (cutBar) {
        master.set(cutBar, { opacity: 0.65, scaleX: 0.68, y: 34 }, 0.14);
      }

      // Fragmentation step 3: tighter slice convergence (0.30s)
      master
        .set(l1, {
          '--g-base-clip': 'polygon(0 0, 100% 0, 100% 34%, 86% 34%, 86% 56%, 100% 56%, 100% 100%, 0 100%)',
          '--g-base-x': '-1.5px',
          '--g-clip-1': 'inset(32% 0 40% 0)',
          '--g-x-1': '4px',
          '--g-o-1': 0.78,
          '--g-clip-2': 'inset(60% 0 18% 0)',
          '--g-x-2': '-3.5px',
          '--g-o-2': 0.72,
        }, 0.3)
        .set(l2, {
          '--g-base-clip': 'inset(0 0 12% 0)',
          '--g-base-x': '1.5px',
          '--g-clip-1': 'inset(44% 0 26% 0)',
          '--g-x-1': '-3.5px',
          '--g-o-1': 0.76,
          '--g-clip-2': 'inset(12% 0 66% 0)',
          '--g-x-2': '3px',
          '--g-o-2': 0.7,
        }, 0.3);

      // Brief clean snap + secondary echo glitch (0.48s -> 0.86s)
      master
        .set([l1, l2], {
          '--g-base-clip': 'inset(0 0 0 0)',
          '--g-base-x': '0px',
          '--g-o-1': 0.35,
          '--g-o-2': 0.25,
          '--g-x-1': '2px',
          '--g-x-2': '-2px',
        }, 0.48)
        .set(l1, {
          '--g-base-clip': 'inset(0 0 0 0)',
          '--g-base-x': '1.5px',
          '--g-clip-1': 'inset(18% 0 58% 0)',
          '--g-x-1': '-4px',
          '--g-o-1': 0.75,
          '--g-clip-2': 'inset(62% 0 14% 0)',
          '--g-x-2': '3px',
          '--g-o-2': 0.65,
        }, 0.64)
        .set(l2, {
          '--g-base-x': '-1px',
          '--g-clip-1': 'inset(50% 0 22% 0)',
          '--g-x-1': '3.5px',
          '--g-o-1': 0.7,
        }, 0.68);

      if (cutBar) {
        master
          .set(cutBar, { opacity: 0.5, scaleX: 0.55, y: 22 }, 0.64)
          .set(cutBar, { opacity: 0, scaleX: 0 }, 0.8);
      }

      // Final lock-in: crisp readable name at 0.86s
      master.set([l1, l2], {
        '--g-base-clip': 'inset(0 0 0 0)',
        '--g-base-x': '0px',
        '--g-clip-1': 'inset(0 0 100% 0)',
        '--g-x-1': '0px',
        '--g-o-1': 0,
        '--g-clip-2': 'inset(100% 0 0 0)',
        '--g-x-2': '0px',
        '--g-o-2': 0,
      }, 0.86);

      // =====================================================================
      // 2. IDLE STATE (starts at 1.25s, calm ~5.2s cycle):
      //    Mostly stable & readable, with occasional brief slice glitch
      //    and calm scanline travel across the typography
      // =====================================================================
      const idleTl = gsap.timeline({ repeat: -1, repeatDelay: 2.8 });

      if (scanBeam) {
        idleTl
          .set(scanBeam, { opacity: 0.55, yPercent: -15 }, 0.4)
          .to(scanBeam, { yPercent: 115, duration: 1.35, ease: 'power1.inOut' }, 0.42)
          .to(scanBeam, { opacity: 0, duration: 0.2 }, 1.6);
      }

      // Short subtle idle glitch burst #1 (line 1 slice + cyan echo, 190ms total)
      idleTl
        .set(l1, {
          '--g-base-clip': 'polygon(0 0, 100% 0, 100% 38%, 88% 38%, 88% 60%, 100% 60%, 100% 100%, 0 100%)',
          '--g-base-x': '-1.5px',
          '--g-clip-1': 'inset(24% 0 46% 0)',
          '--g-x-1': '4px',
          '--g-o-1': 0.82,
          '--g-clip-2': 'inset(56% 0 18% 0)',
          '--g-x-2': '-3px',
          '--g-o-2': 0.68,
        }, 1.95)
        .set(l1, {
          '--g-base-clip': 'inset(0 0 0 0)',
          '--g-base-x': '1px',
          '--g-clip-1': 'inset(48% 0 28% 0)',
          '--g-x-1': '-2.5px',
          '--g-o-1': 0.6,
          '--g-o-2': 0,
        }, 2.04)
        .set(l1, {
          '--g-base-clip': 'inset(0 0 0 0)',
          '--g-base-x': '0px',
          '--g-clip-1': 'inset(0 0 100% 0)',
          '--g-x-1': '0px',
          '--g-o-1': 0,
          '--g-clip-2': 'inset(100% 0 0 0)',
          '--g-x-2': '0px',
          '--g-o-2': 0,
        }, 2.13);

      // Tiny micro-echo on line 2 later in cycle (140ms total)
      idleTl
        .set(l2, {
          '--g-base-x': '1.5px',
          '--g-clip-1': 'inset(18% 0 54% 0)',
          '--g-x-1': '-3.5px',
          '--g-o-1': 0.78,
          '--g-clip-2': 'inset(58% 0 16% 0)',
          '--g-x-2': '2.5px',
          '--g-o-2': 0.62,
        }, 3.15)
        .set(l2, {
          '--g-base-x': '0px',
          '--g-clip-1': 'inset(0 0 100% 0)',
          '--g-x-1': '0px',
          '--g-o-1': 0,
          '--g-clip-2': 'inset(100% 0 0 0)',
          '--g-x-2': '0px',
          '--g-o-2': 0,
        }, 3.28);

      master.add(idleTl, 1.25);
    }, bodyRef);

    return () => {
      ctx.revert();
    };
  }, [networkTransitionId, shouldReduceMotion]);

  // Brief responsive micro-glitch pulse when cursor first enters proximity (no continuous shake)
  useEffect(() => {
    const wasNear = prevNearRef.current;
    prevNearRef.current = isNear;
    if (!isNear || wasNear || shouldReduceMotion || networkTransitionId > 0) return;
    if (!line1Ref.current || !line2Ref.current) return;

    const l1 = line1Ref.current;
    const l2 = line2Ref.current;

    const ctx = gsap.context(() => {
      const pulse = gsap.timeline();
      pulse
        .set(l1, {
          '--g-clip-1': 'inset(22% 0 52% 0)',
          '--g-x-1': '3.5px',
          '--g-o-1': 0.85,
          '--g-base-x': '-1px',
        }, 0)
        .set(l2, {
          '--g-clip-2': 'inset(42% 0 28% 0)',
          '--g-x-2': '-3px',
          '--g-o-2': 0.75,
        }, 0.04)
        .set([l1, l2], {
          '--g-base-x': '0px',
          '--g-o-1': 0,
          '--g-o-2': 0,
          '--g-x-1': '0px',
          '--g-x-2': '0px',
        }, 0.14);
    }, bodyRef);

    return () => {
      ctx.revert();
    };
  }, [isNear, networkTransitionId, shouldReduceMotion]);

  return (
    <motion.div
      ref={panelRef}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
      transition={fadeTransition}
      className="pointer-events-none absolute -bottom-5 left-0 z-20 w-[182px] sm:-left-2 sm:w-[214px]"
    >
      <motion.div
        ref={bodyRef}
        animate={shouldReduceMotion ? undefined : { y: [-2, 2] }}
        transition={
          shouldReduceMotion
            ? undefined
            : { duration: 4.8, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
        }
        className="relative overflow-hidden rounded-xl bg-[#07111F]/95 text-[#EAF4FF] transition-shadow duration-300"
        style={{
          boxShadow: isNear
            ? '0 10px 28px rgba(7, 17, 31, 0.76), 0 0 22px rgba(55, 223, 255, 0.26)'
            : '0 10px 24px rgba(7, 17, 31, 0.68), 0 0 12px rgba(55, 223, 255, 0.11)',
        }}
      >
        {/* Subtle micro scanline interference pattern */}
        <div
          aria-hidden="true"
          className="net-glitch-scanlines pointer-events-none absolute inset-0 z-10 opacity-30"
        />

        {/* Segmented SVG HUD border + geometric corner brackets */}
        <svg
          aria-hidden="true"
          viewBox="0 0 214 166"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          fill="none"
        >
          {/* Broken segmented perimeter */}
          <rect
            x="1"
            y="1"
            width="212"
            height="164"
            rx="10"
            stroke="#2685FF"
            strokeOpacity={isNear ? '0.72' : '0.45'}
            strokeWidth="1.2"
            strokeDasharray="24 8 8 8 34 10"
          />

          {/* Calmly illuminating cyan border segment */}
          <motion.rect
            x="1"
            y="1"
            width="212"
            height="164"
            rx="10"
            stroke="#37DFFF"
            strokeWidth="1.4"
            strokeDasharray="36 160"
            strokeLinecap="round"
            animate={
              shouldReduceMotion
                ? { opacity: isNear ? 0.85 : 0.45 }
                : {
                    opacity: isNear ? [0.45, 0.95, 0.45] : [0.2, 0.72, 0.2],
                    strokeDashoffset: [0, -196],
                  }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.2 }
                : { duration: 5.6, repeat: Infinity, ease: 'easeInOut' }
            }
          />

          {/* 4 geometric corner brackets */}
          <path
            d="M2 16 V6 Q2 2 6 2 H17"
            stroke="#37DFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M197 2 H208 Q212 2 212 6 V16"
            stroke="#37DFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M2 150 V160 Q2 164 6 164 H17"
            stroke="#37DFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M197 164 H208 Q212 164 212 160 V150"
            stroke="#37DFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* HUD Header */}
        <div className="relative z-10 border-b border-[#2685FF]/30 bg-[#0B1728]/90 px-3 py-2 sm:px-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                  isNear ? 'bg-[#EAF4FF] shadow-[0_0_6px_#37DFFF]' : 'bg-[#37DFFF]'
                }`}
              />
              <span className="font-mono text-[9.5px] font-semibold tracking-[0.14em] text-[#37DFFF] uppercase sm:text-[10px]">
                IDENTITY NODE / 01
              </span>
            </div>
            <svg aria-hidden="true" viewBox="0 0 18 8" className="h-2 w-4 shrink-0" fill="none">
              <line
                x1="1"
                y1="4"
                x2="12"
                y2="4"
                stroke="#2685FF"
                strokeOpacity="0.7"
                strokeWidth="1.2"
              />
              <circle cx="14.5" cy="4" r="1.8" fill="#37DFFF" />
            </svg>
          </div>
        </div>

        {/* Identity Content with Glitch Typography as Focal Feature */}
        <div className="relative z-10 px-3 pb-3 pt-2.5 sm:px-3.5 sm:pb-3.5">
          <p className="font-mono text-[9.5px] font-medium tracking-[0.11em] text-[#9BAFC4] uppercase sm:text-[10px]">
            {PROFILE.school}
          </p>

          {/* Focal Glitch Typography Name Block */}
          <div className="relative mt-1.5 overflow-hidden py-0.5">
            {/* Travelling cyan scanline across typography */}
            <div
              ref={nameScanRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px] opacity-0"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(38,133,255,0.6) 20%, #37DFFF 50%, rgba(38,133,255,0.6) 80%, transparent 100%)',
                boxShadow: '0 0 8px rgba(55, 223, 255, 0.7)',
              }}
            />

            {/* Brief horizontal slice interference bar */}
            <div
              ref={interferenceBarRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[1.5px] origin-left bg-[#37DFFF]/80 opacity-0"
            />

            <p
              aria-label={PROFILE.name}
              className="font-sans text-[15.5px] font-extrabold leading-[1.1] tracking-[0.03em] text-[#EAF4FF] uppercase sm:text-[17.5px]"
              style={{
                textShadow: isNear
                  ? '0 0 12px rgba(55, 223, 255, 0.32)'
                  : '0 0 6px rgba(55, 223, 255, 0.16)',
              }}
            >
              <span
                ref={line1Ref}
                aria-hidden="true"
                data-text={NAME_LINE_1}
                className="net-glitch-line"
              >
                {NAME_LINE_1}
              </span>
              <span
                ref={line2Ref}
                aria-hidden="true"
                data-text={NAME_LINE_2}
                className="net-glitch-line mt-0.5"
              >
                {NAME_LINE_2}
              </span>
            </p>
          </div>

          <p className="mt-1.5 font-mono text-[9.5px] font-medium leading-snug tracking-[0.05em] text-[#37DFFF]/90 uppercase sm:text-[10px]">
            Teknik Komputer &amp; Jaringan
          </p>

          {/* Minimal technical HUD separator */}
          <div aria-hidden="true" className="mt-2.5 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#37DFFF]" />
            <span className="h-px flex-1 bg-gradient-to-r from-[#37DFFF]/65 via-[#2685FF]/45 to-transparent" />
            <span className="h-1 w-1 rounded-full bg-[#2685FF]" />
            <span className="h-1 w-1 rounded-full bg-[#37DFFF]/70" />
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
