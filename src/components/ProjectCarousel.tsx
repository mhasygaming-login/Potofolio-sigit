import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type PanInfo,
} from 'motion/react';
import { ArrowRight, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import {
  ACCENT_HEX_MAP,
  AccentColor,
  ProjectItem,
  ProjectScreenshot,
  tokenizeTechLabel,
} from '../data/portfolioData';
import { useTheme } from '../context/ThemeContext';

const NETWORK_ACCENT_HEX_MAP: Record<AccentColor, string> = {
  blue: '#2685FF',
  red: '#37DFFF',
  yellow: '#36D982',
  green: '#36D982',
};

interface ProjectCarouselProps {
  projects: ProjectItem[];
  activeTechFilter?: string | null;
  onOpenDetail: (slug: string) => void;
  onPreviewScreenshot?: (shot: ProjectScreenshot & { projectTitle: string }) => void;
}

interface SlideScreenshotsProps {
  project: ProjectItem;
  slideIndex: number;
  slideStep: number;
  trackX: MotionValue<number>;
  parallaxY: MotionValue<number>;
  shouldReduceMotion: boolean;
  onPreviewScreenshot?: (shot: ProjectScreenshot & { projectTitle: string }) => void;
}

const SlideScreenshots: React.FC<SlideScreenshotsProps> = ({
  project,
  slideIndex,
  slideStep,
  trackX,
  parallaxY,
  shouldReduceMotion,
  onPreviewScreenshot,
}) => {
  const parallaxX = useTransform(trackX, (latestX) => {
    if (shouldReduceMotion || slideStep <= 0) return 0;
    const targetX = -slideIndex * slideStep;
    const normalized = Math.max(-1, Math.min(1, (latestX - targetX) / slideStep));
    return normalized * 12;
  });

  return (
    <div className="mt-5 border-t border-[var(--line)] pt-5">
      <div
        className={`grid gap-3 sm:gap-3.5 ${
          project.screenshots.length > 2
            ? 'grid-cols-2 sm:grid-cols-4'
            : 'max-w-[500px] grid-cols-2'
        }`}
      >
        {project.screenshots.map((shot) => (
          <motion.button
            key={shot.src}
            type="button"
            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={() =>
              onPreviewScreenshot?.({
                ...shot,
                projectTitle: project.title,
              })
            }
            className="group text-left"
          >
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--line)] bg-[#0b1120] transition-colors group-hover:border-[var(--action)]">
              <motion.div
                style={shouldReduceMotion ? undefined : { x: parallaxX, y: parallaxY }}
                className={`absolute will-change-transform ${
                  shouldReduceMotion ? 'inset-0' : '-inset-x-3.5 -inset-y-3'
                }`}
              >
                <img
                  src={shot.src}
                  alt={shot.alt}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </motion.div>
            </div>
            <p className="mt-1.5 truncate text-[11px] font-semibold text-[var(--muted)] transition-colors group-hover:text-[var(--text)] sm:text-xs">
              {shot.label}
            </p>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

const SLIDE_GAP = 20;

export const ProjectCarousel: React.FC<ProjectCarouselProps> = ({
  projects,
  activeTechFilter,
  onOpenDetail,
  onPreviewScreenshot,
}) => {
  const { isNetworkMode } = useTheme();
  const accentMap = isNetworkMode ? NETWORK_ACCENT_HEX_MAP : ACCENT_HEX_MAP;
  const regionRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const shouldReduceMotion = Boolean(useReducedMotion());
  const dragControls = useDragControls();
  const x = useMotionValue(0);
  const zeroMotion = useMotionValue(0);

  const { scrollYProgress } = useScroll({
    target: regionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScrollY = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });
  const rawParallaxY = useTransform(smoothScrollY, [0, 1], [-10, 10]);
  const parallaxY = shouldReduceMotion ? zeroMotion : rawParallaxY;

  const slideStep = viewportWidth > 0 ? viewportWidth + SLIDE_GAP : 0;
  const maxOffset = Math.max(0, (projects.length - 1) * slideStep);

  // Measure carousel viewport width responsively for desktop & mobile
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateWidth = () => {
      setViewportWidth(el.clientWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const snapToIndex = useCallback(
    (index: number, instant = false) => {
      const clamped = Math.max(0, Math.min(projects.length - 1, index));
      setActiveIndex(clamped);

      if (slideStep <= 0) return;
      const targetX = -clamped * slideStep;

      if (instant || shouldReduceMotion) {
        x.set(targetX);
      } else {
        animate(x, targetX, {
          type: 'spring',
          stiffness: 320,
          damping: 34,
          mass: 0.9,
        });
      }
    },
    [projects.length, shouldReduceMotion, slideStep, x]
  );

  // Keep slide position aligned when viewport resizes
  useEffect(() => {
    if (slideStep > 0) {
      x.set(-activeIndex * slideStep);
    }
  }, [activeIndex, slideStep, x]);

  const projectSlugsKey = projects.map((p) => p.slug).join(',');

  // Reset to first slide smoothly when filter changes
  useEffect(() => {
    setActiveIndex(0);
    x.set(0);
  }, [projectSlugsKey, x]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (projects.length <= 1) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target as HTMLElement;
    if (target.closest('a, button, input, select, textarea, label, pre')) {
      return;
    }

    dragControls.start(e);
  };

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false);

    const swipeThreshold = Math.min(80, Math.max(40, viewportWidth * 0.12));
    const velocityThreshold = 300;

    let nextIndex = activeIndex;
    if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
      nextIndex = activeIndex + 1;
    } else if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
      nextIndex = activeIndex - 1;
    }

    snapToIndex(nextIndex);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      snapToIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      snapToIndex(activeIndex - 1);
    }
  };

  return (
    <motion.div
      ref={regionRef}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 48, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
      }
      aria-label="Galeri geser project"
      aria-roledescription="carousel"
      role="region"
      className="mt-8"
    >
      {/* Horizontal Clipping Viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        className="overflow-hidden rounded-3xl focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[var(--action)]"
      >
        <motion.div
          style={{ x, gap: SLIDE_GAP }}
          drag={projects.length > 1 ? 'x' : false}
          dragControls={dragControls}
          dragListener={false}
          dragDirectionLock
          dragConstraints={{ left: -maxOffset, right: 0 }}
          dragElastic={0.16}
          dragMomentum={false}
          onPointerDown={handleTrackPointerDown}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          className={`flex touch-pan-y will-change-transform ${
            projects.length > 1
              ? isDragging
                ? 'cursor-grabbing select-none'
                : 'cursor-grab'
              : ''
          }`}
        >
          {projects.map((project, idx) => (
            <motion.article
              key={project.slug}
              aria-label={`${idx + 1} dari ${projects.length}: ${project.title}`}
              aria-roledescription="slide"
              role="group"
              aria-hidden={idx !== activeIndex}
              animate={
                shouldReduceMotion
                  ? undefined
                  : {
                      opacity: idx === activeIndex ? 1 : 0.72,
                      scale: idx === activeIndex ? 1 : 0.985,
                    }
              }
              whileHover={
                shouldReduceMotion || idx !== activeIndex
                  ? undefined
                  : { y: -3, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }
              }
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
              style={{ width: viewportWidth > 0 ? viewportWidth : '100%' }}
              className="theme-surface-transition shrink-0 rounded-3xl border border-[var(--line)] bg-[var(--surface)]/95 p-5 transition-[border-color,box-shadow] duration-200 hover:border-[var(--action)]/45 hover:shadow-md sm:p-7"
            >
              {/* Ringkasan Singkat & Aksi */}
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                <div className="max-w-[58ch]">
                  <div
                    className="mb-3 h-1 w-12 rounded-full transition-colors duration-300"
                    style={{ backgroundColor: accentMap[project.accent] }}
                  />

                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--muted)]">
                    <span className="font-bold text-[var(--text)]">
                      {project.tier === 'utama' ? 'Proyek Utama' : 'Eksperimen'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{project.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{project.year}</span>
                  </div>

                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text)] sm:text-[1.75rem]">
                    {project.title}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] sm:text-base">
                    {project.summary}
                  </p>

                  <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-xs text-[var(--muted)]">
                    {project.stack.map((tech, techIdx) => {
                      const activeTokens = activeTechFilter ? tokenizeTechLabel(activeTechFilter) : [];
                      const isMatched =
                        activeTokens.length > 0 &&
                        tokenizeTechLabel(tech).some((t) => activeTokens.includes(t));

                      return (
                        <React.Fragment key={tech}>
                          {techIdx > 0 && <span aria-hidden="true">·</span>}
                          <span
                            className={
                              isMatched
                                ? 'rounded bg-[var(--action)]/12 px-1.5 py-0.5 font-bold text-[var(--action)]'
                                : undefined
                            }
                          >
                            {tech}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </p>
                </div>

                <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:shrink-0 sm:flex-wrap lg:flex-col lg:items-stretch">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(project.slug)}
                    className="m3-btn inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--action)] px-4 text-xs font-bold text-[var(--on-action)] hover:brightness-110 sm:min-h-[42px] sm:px-5 sm:text-sm"
                  >
                    <span>Studi Kasus</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>

                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="m3-btn inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--text)] no-underline hover:border-[var(--text)] hover:bg-[var(--surface-elevated)] sm:min-h-[42px] sm:px-5 sm:text-sm"
                  >
                    <span>Live Demo</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* Gambar Project dengan Parallax Vertikal & Geser Slide */}
              <SlideScreenshots
                project={project}
                slideIndex={idx}
                slideStep={slideStep}
                trackX={x}
                parallaxY={parallaxY}
                shouldReduceMotion={shouldReduceMotion}
                onPreviewScreenshot={onPreviewScreenshot}
              />
            </motion.article>
          ))}
        </motion.div>
      </div>

      {/* Controls: Prev/Next arrows + Slide indicator + Segmented color bars */}
      {projects.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => snapToIndex(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Project sebelumnya"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--bg)] text-[var(--text)] transition-colors hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => snapToIndex(activeIndex + 1)}
              disabled={activeIndex === projects.length - 1}
              aria-label="Project berikutnya"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--bg)] text-[var(--text)] transition-colors hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <span className="ml-0.5 font-mono text-[11px] font-semibold tabular-nums text-[var(--muted)] sm:text-xs">
              0{activeIndex + 1} / 0{projects.length}{' '}
              <span className="hidden min-[380px]:inline">· Geser ke samping</span>
            </span>
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            {projects.map((p, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => snapToIndex(idx)}
                  aria-label={`Lihat ${p.title}`}
                  aria-current={active ? 'true' : undefined}
                  className="grid h-9 w-8 place-items-center rounded-md sm:w-12"
                >
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-[var(--line)]">
                    <motion.span
                      initial={false}
                      animate={{ scaleX: active ? 1 : 0 }}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { duration: 0.3, ease: [0.05, 0.7, 0.1, 1] }
                      }
                      className="absolute inset-0 origin-left transition-colors duration-300"
                      style={{ backgroundColor: accentMap[p.accent] }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
};
