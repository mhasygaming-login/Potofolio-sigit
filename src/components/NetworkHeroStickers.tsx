import React from 'react';
import { motion } from 'motion/react';

interface NetworkCoreBadgeStickerProps {
  pointerOffset: { x: number; y: number };
  shouldReduceMotion: boolean;
}

interface SignalBeaconStickerProps {
  isNear: boolean;
  shouldReduceMotion: boolean;
}

const OUTER_NODES = [
  { id: 'top', cx: 50, cy: 21, tone: 'cyan' as const },
  { id: 'tr', cx: 76, cy: 36, tone: 'blue' as const },
  { id: 'br', cx: 68, cy: 73, tone: 'cyan' as const },
  { id: 'bl', cx: 32, cy: 73, tone: 'blue' as const },
  { id: 'tl', cx: 24, cy: 36, tone: 'cyan' as const },
];

export const NetworkCoreBadgeSticker: React.FC<NetworkCoreBadgeStickerProps> = ({
  pointerOffset,
  shouldReduceMotion,
}) => {
  const outerShiftX = shouldReduceMotion ? 0 : pointerOffset.x * 3.5;
  const outerShiftY = shouldReduceMotion ? 0 : pointerOffset.y * 3.5;
  const outerRotate = shouldReduceMotion ? 0 : pointerOffset.x * 4;
  const innerShiftX = shouldReduceMotion ? 0 : pointerOffset.x * 2.2;
  const innerShiftY = shouldReduceMotion ? 0 : pointerOffset.y * 2.2;

  return (
    <motion.div
      animate={shouldReduceMotion ? undefined : { y: [-2.5, 2.5] }}
      transition={
        shouldReduceMotion
          ? undefined
          : { duration: 4.4, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
      }
      className="h-full w-full"
    >
      <div
        className="h-full w-full transition-transform duration-200 ease-out will-change-transform"
        style={{
          transform: `translate3d(${outerShiftX.toFixed(2)}px, ${outerShiftY.toFixed(
            2
          )}px, 0) rotate(${outerRotate.toFixed(2)}deg)`,
          filter: 'drop-shadow(0 6px 14px rgba(7, 17, 31, 0.55))',
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none">
          {/* Deep Navy badge shell with futuristic Network Blue & Electric Cyan outline */}
          <polygon
            points="50,6 88,28 88,72 50,94 12,72 12,28"
            fill="#07111F"
            stroke="#2685FF"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <polygon
            points="50,11.5 83,30.5 83,69.5 50,88.5 17,69.5 17,30.5"
            stroke="#37DFFF"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="3 3"
            strokeLinejoin="round"
          />

          {/* Subtle inner constellation parallax responding to cursor */}
          <g
            style={{
              transform: `translate(${innerShiftX.toFixed(2)}px, ${innerShiftY.toFixed(2)}px)`,
              transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Subtle perimeter mesh lines */}
            <path
              d="M24 36 L50 21 L76 36 M32 73 L68 73"
              stroke="#2685FF"
              strokeOpacity="0.38"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Radial links from central node to peripheral nodes */}
            {OUTER_NODES.map((node) => (
              <line
                key={`link-${node.id}`}
                x1="50"
                y1="50"
                x2={node.cx}
                y2={node.cy}
                stroke={node.tone === 'cyan' ? '#37DFFF' : '#2685FF'}
                strokeOpacity="0.72"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            ))}

            {/* 5 peripheral small nodes */}
            {OUTER_NODES.map((node) => (
              <g key={node.id}>
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="4.3"
                  fill="#07111F"
                  stroke={node.tone === 'cyan' ? '#37DFFF' : '#2685FF'}
                  strokeWidth="1.9"
                />
                <circle cx={node.cx} cy={node.cy} r="1.4" fill="#37DFFF" />
              </g>
            ))}

            {/* Central Core Node */}
            <circle cx="50" cy="50" r="12" fill="#37DFFF" opacity="0.12" />
            <circle
              cx="50"
              cy="50"
              r="7.8"
              fill="#07111F"
              stroke="#37DFFF"
              strokeWidth="2.4"
            />
            <circle cx="50" cy="50" r="2.7" fill="#37DFFF" />
          </g>
        </svg>
      </div>
    </motion.div>
  );
};

export const SignalBeaconSticker: React.FC<SignalBeaconStickerProps> = ({
  isNear,
  shouldReduceMotion,
}) => {
  const pulseActive = isNear && !shouldReduceMotion;

  return (
    <motion.div
      animate={shouldReduceMotion ? undefined : { y: [2, -2] }}
      transition={
        shouldReduceMotion
          ? undefined
          : { duration: 5.1, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }
      }
      className="h-full w-full"
    >
      <div
        className="h-full w-full transition-transform duration-200 ease-out"
        style={{
          transform: isNear && !shouldReduceMotion ? 'scale(1.06)' : 'scale(1)',
          filter: isNear
            ? 'drop-shadow(0 0 12px rgba(55, 223, 255, 0.34))'
            : 'drop-shadow(0 6px 12px rgba(7, 17, 31, 0.52))',
        }}
      >
        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none">
          {/* Proximity-triggered expanding signal pulse rings */}
          {pulseActive && (
            <>
              <motion.circle
                cx="50"
                cy="34"
                r="14"
                stroke="#37DFFF"
                strokeWidth="1.8"
                initial={{ scale: 0.75, opacity: 0.85 }}
                animate={{ scale: 2.35, opacity: 0 }}
                transition={{ duration: 1.25, repeat: Infinity, ease: 'easeOut' }}
                style={{ transformOrigin: '50px 34px' }}
              />
              <motion.circle
                cx="50"
                cy="34"
                r="14"
                stroke="#2685FF"
                strokeWidth="1.6"
                initial={{ scale: 0.75, opacity: 0.75 }}
                animate={{ scale: 2.35, opacity: 0 }}
                transition={{
                  duration: 1.25,
                  delay: 0.55,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
                style={{ transformOrigin: '50px 34px' }}
              />
            </>
          )}

          {/* Deep Navy circular beacon frame */}
          <circle
            cx="50"
            cy="50"
            r="41"
            fill="#07111F"
            stroke={isNear ? '#37DFFF' : '#2685FF'}
            strokeWidth="2.5"
          />
          <circle
            cx="50"
            cy="50"
            r="35.5"
            stroke="#2685FF"
            strokeOpacity="0.32"
            strokeWidth="1"
            strokeDasharray="2.5 3.5"
          />

          {/* Outer signal wave arcs */}
          <path
            d="M31 24 A22 22 0 0 0 31 45"
            stroke={isNear ? '#37DFFF' : '#2685FF'}
            strokeOpacity={isNear ? '0.95' : '0.68'}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M69 24 A22 22 0 0 1 69 45"
            stroke={isNear ? '#37DFFF' : '#2685FF'}
            strokeOpacity={isNear ? '0.95' : '0.68'}
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Inner signal wave arcs */}
          <path
            d="M37 28.5 A13.5 13.5 0 0 0 37 40"
            stroke="#37DFFF"
            strokeOpacity={isNear ? '1' : '0.85'}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M63 28.5 A13.5 13.5 0 0 1 63 40"
            stroke="#37DFFF"
            strokeOpacity={isNear ? '1' : '0.85'}
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Clean Radio Tower Outline */}
          <path
            d="M41.5 73 L50 38.5 L58.5 73"
            stroke="#37DFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M44.5 60.5 H55.5 M46.8 51 H53.2 M37.5 73 H62.5"
            stroke="#2685FF"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Beacon emitter tip */}
          <circle
            cx="50"
            cy="34"
            r="3.8"
            fill="#07111F"
            stroke="#37DFFF"
            strokeWidth="2.2"
          />
          <circle
            cx="50"
            cy="34"
            r="1.6"
            fill="#37DFFF"
            opacity={isNear ? '1' : '0.85'}
          />
        </svg>
      </div>
    </motion.div>
  );
};
