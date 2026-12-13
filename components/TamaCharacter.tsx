'use client';
import { motion, type TargetAndTransition, type Transition } from 'framer-motion';

interface Props {
  size?: number;
  bounce?: boolean;
  className?: string;
  /** Singapore school uniform: white collar + red tie, for the P1 School hub. */
  uniform?: boolean;
  /** Raises a paw and waves. Loop it on greeting screens. */
  wave?: boolean;
  /** Teacher Tama: round glasses and a pointer stick. */
  teacher?: boolean;
  /**
   * talking — mouth moves while Tama speaks a lesson line
   * cheer    — jumps for a right answer
   * thinking — gentle head tilt after a miss, "let us think again"
   */
  mood?: TamaMood;
}

export type TamaMood = 'idle' | 'talking' | 'cheer' | 'thinking';

const BODY_MOTION: Record<TamaMood, { animate: TargetAndTransition; transition: Transition }> = {
  idle: { animate: {}, transition: {} },
  talking: { animate: { rotate: [0, -2, 2, 0] }, transition: { repeat: Infinity, duration: 1.6, ease: 'easeInOut' } },
  cheer: { animate: { y: [0, -22, 0, -12, 0], scale: [1, 1.06, 1, 1.03, 1] }, transition: { duration: 0.9 } },
  thinking: { animate: { rotate: [0, -6, -6, 0] }, transition: { duration: 1.4 } },
};

export function TamaCharacter({
  size = 200,
  bounce = false,
  className = '',
  uniform = false,
  wave = false,
  teacher = false,
  mood = 'idle',
}: Props) {
  const body = BODY_MOTION[mood];
  return (
    <motion.div
      className={className}
      style={{ width: `calc(${size}px * var(--ui-scale, 1))`, height: `calc(${size}px * var(--ui-scale, 1))` }}
      animate={bounce && mood === 'idle' ? { y: [0, -14, 0] } : body.animate}
      transition={bounce && mood === 'idle' ? { repeat: Infinity, duration: 2.2, ease: 'easeInOut' } : body.transition}
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
        {/* Sky background with squircle shape */}
        <rect width="512" height="512" rx="120" fill="#7DD3FC" />

        {/* Purple sparkles */}
        <g fill="#A855F7">
          <path d="M 120 150 Q 140 150 140 130 Q 140 150 160 150 Q 140 150 140 170 Q 140 150 120 150 Z" />
          <path d="M 380 120 Q 395 120 395 105 Q 395 120 410 120 Q 395 120 395 135 Q 395 120 380 120 Z" />
          <path d="M 340 200 Q 350 200 350 190 Q 350 200 360 200 Q 350 200 350 210 Q 350 200 340 200 Z" />
        </g>

        {/* Pink pet body */}
        <circle cx="256" cy="270" r="140" fill="#FF8EAF" stroke="#A855F7" strokeWidth="12" />

        {/* Eyes */}
        <circle cx="206" cy="240" r="14" fill="#334155" />
        <circle cx="306" cy="240" r="14" fill="#334155" />
        {/* Eye shine */}
        <circle cx="212" cy="234" r="5" fill="white" />
        <circle cx="312" cy="234" r="5" fill="white" />

        {/* Blush */}
        <ellipse cx="180" cy="258" rx="14" ry="9" fill="#F43F5E" opacity="0.35" />
        <ellipse cx="332" cy="258" rx="14" ry="9" fill="#F43F5E" opacity="0.35" />

        {/* Mouth: smile, talking, big cheer, or a small thinking "o" */}
        {mood === 'talking' ? (
          <motion.ellipse
            cx="256" cy="249" rx="13" ry="7" fill="#334155"
            animate={{ ry: [3, 9, 4, 8, 3] }}
            transition={{ repeat: Infinity, duration: 0.7, ease: 'easeInOut' }}
          />
        ) : mood === 'cheer' ? (
          <path d="M 236 244 Q 256 274 276 244 Z" fill="#334155" stroke="#334155" strokeWidth="6" strokeLinejoin="round" />
        ) : mood === 'thinking' ? (
          <circle cx="260" cy="250" r="7" fill="none" stroke="#334155" strokeWidth="6" />
        ) : (
          <path d="M 238 258 Q 256 278 274 258" fill="none" stroke="#334155" strokeWidth="8" strokeLinecap="round" />
        )}

        {/* Teacher glasses */}
        {teacher && (
          <g fill="none" stroke="#334155" strokeWidth="6">
            <circle cx="206" cy="240" r="30" />
            <circle cx="306" cy="240" r="30" />
            <path d="M 236 238 Q 256 228 276 238" />
          </g>
        )}

        {/* Thinking bubble */}
        {mood === 'thinking' && (
          <motion.text
            x="380" y="150" fontSize="90" fontWeight="900" fill="#A855F7"
            animate={{ y: [150, 135, 150] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
          >
            ?
          </motion.text>
        )}

        {/* Cheer sparkles */}
        {mood === 'cheer' && (
          <motion.g
            fill="#FBBF24"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.3, 1], opacity: [0, 1, 0] }}
            transition={{ duration: 1.1 }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <path d="M 90 120 L 100 145 L 125 150 L 100 158 L 90 185 L 80 158 L 55 150 L 80 145 Z" />
            <path d="M 420 170 L 428 190 L 448 194 L 428 200 L 420 220 L 412 200 L 392 194 L 412 190 Z" />
          </motion.g>
        )}

        {/* White eggshell at bottom */}
        <path
          d="M 90 320 L 140 270 L 190 330 L 256 260 L 322 330 L 372 270 L 422 320 L 410 400 Q 256 460 102 400 Z"
          fill="#FAFAFA"
          stroke="#A855F7"
          strokeWidth="12"
          strokeLinejoin="round"
        />

        {/* Pointer stick, held out to the side while teaching */}
        {teacher && !wave && (
          <motion.g
            style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
            animate={mood === 'talking' ? { rotate: [0, -10, 0] } : {}}
            transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
          >
            <line x1="388" y1="292" x2="470" y2="170" stroke="#92400E" strokeWidth="10" strokeLinecap="round" />
            <circle cx="470" cy="170" r="10" fill="#EF4444" />
            <path d="M 372 300 Q 384 292 396 282" fill="none" stroke="#A855F7" strokeWidth="30" strokeLinecap="round" />
            <path d="M 372 300 Q 384 292 396 282" fill="none" stroke="#FF8EAF" strokeWidth="20" strokeLinecap="round" />
          </motion.g>
        )}

        {/* Waving paw, pivoting at the shoulder */}
        {wave && (
          <motion.g
            style={{ transformBox: 'fill-box', transformOrigin: '0% 100%' }}
            animate={{ rotate: [0, -18, 6, -18, 0] }}
            transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut', delay: 0.4 }}
          >
            <path d="M 372 300 Q 400 268 416 240" fill="none" stroke="#A855F7" strokeWidth="30" strokeLinecap="round" />
            <path d="M 372 300 Q 400 268 416 240" fill="none" stroke="#FF8EAF" strokeWidth="20" strokeLinecap="round" />
          </motion.g>
        )}

        {/* School uniform: white collar and red tie */}
        {uniform && (
          <g>
            <path d="M 216 336 L 256 366 L 296 336 L 296 318 L 216 318 Z" fill="#FFFFFF" stroke="#334155" strokeWidth="6" strokeLinejoin="round" />
            <path d="M 256 348 L 244 366 L 256 412 L 268 366 Z" fill="#EF4444" stroke="#334155" strokeWidth="5" strokeLinejoin="round" />
            <path d="M 246 342 L 266 342 L 262 352 L 250 352 Z" fill="#B91C1C" />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
