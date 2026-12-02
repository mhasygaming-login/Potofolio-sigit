import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Globe,
  Laptop,
  Network,
  Pause,
  Play,
  RotateCcw,
  Router,
  Server,
  SkipForward,
} from 'lucide-react';
import {
  PacketTone,
  PROTOCOL_SCENARIOS,
  ProtocolId,
  ProtocolNodeSpec,
  ProtocolStepSpec,
} from '../data/protocolFlowData';

type PlaybackState = 'idle' | 'playing' | 'paused' | 'completed';

interface ProtocolFlowLabProps {
  isDesktop: boolean;
  playTone: (kind?: 'switch' | 'node' | 'terminal') => void;
}

const NODE_ICONS: Record<
  ProtocolNodeSpec['icon'],
  React.ComponentType<{ className?: string }>
> = {
  client: Laptop,
  router: Router,
  server: Server,
  resolver: Network,
  'dns-tree': Globe,
  globe: Globe,
};

function getToneHex(tone?: PacketTone): string {
  switch (tone) {
    case 'ack':
      return '#36D982';
    case 'response':
    case 'nat':
      return '#2685FF';
    case 'query':
    default:
      return '#37DFFF';
  }
}

function getStatusText(state: PlaybackState): string {
  switch (state) {
    case 'playing':
      return 'Sedang berjalan';
    case 'paused':
      return 'Dijeda';
    case 'completed':
      return 'Simulasi selesai';
    case 'idle':
    default:
      return 'Siap dijalankan';
  }
}

export const ProtocolFlowLab: React.FC<ProtocolFlowLabProps> = ({ isDesktop, playTone }) => {
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [protocolId, setProtocolId] = useState<ProtocolId>('dhcp');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(-1);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [stepRunId, setStepRunId] = useState<number>(0);

  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const pulsePathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const packetRef = useRef<SVGGElement>(null);
  const packetInnerRef = useRef<SVGGElement>(null);
  const nodePulseRef = useRef<SVGCircleElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const autoTimerRef = useRef<number | null>(null);
  const flightDoneRef = useRef<boolean>(false);

  // Refs prevent pausing or toggling sound from reverting/restarting the active GSAP timeline
  const playbackStateRef = useRef<PlaybackState>(playbackState);
  const playToneRef = useRef(playTone);
  playbackStateRef.current = playbackState;
  playToneRef.current = playTone;

  const activeProtocol = useMemo(
    () => PROTOCOL_SCENARIOS.find((p) => p.id === protocolId) ?? PROTOCOL_SCENARIOS[0],
    [protocolId]
  );

  const activeStep: ProtocolStepSpec | null =
    activeStepIndex >= 0 ? activeProtocol.steps[activeStepIndex] ?? null : null;

  const clearAutoTimer = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  }, []);

  const stopAndResetAnimation = useCallback(() => {
    clearAutoTimer();
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    flightDoneRef.current = false;
  }, [clearAutoTimer]);

  const handleSelectProtocol = (nextId: ProtocolId) => {
    if (nextId === protocolId) return;
    stopAndResetAnimation();
    setProtocolId(nextId);
    setActiveStepIndex(-1);
    setPlaybackState('idle');
    setStepRunId(0);
    playToneRef.current('switch');
  };

  const handleReset = () => {
    stopAndResetAnimation();
    setActiveStepIndex(-1);
    setPlaybackState('idle');
    setStepRunId(0);
  };

  const handlePlay = () => {
    if (playbackState === 'playing') return;

    if (playbackState === 'paused' && activeStepIndex >= 0) {
      setPlaybackState('playing');
      if (flightDoneRef.current) {
        if (activeStepIndex < activeProtocol.steps.length - 1) {
          setActiveStepIndex((prev) => prev + 1);
          setStepRunId((id) => id + 1);
        } else {
          setPlaybackState('completed');
        }
      } else {
        timelineRef.current?.play();
      }
      return;
    }

    // Start fresh from step 0 when idle or completed
    stopAndResetAnimation();
    setActiveStepIndex(0);
    setPlaybackState('playing');
    setStepRunId((id) => id + 1);
  };

  const handlePause = () => {
    if (playbackState !== 'playing') return;
    clearAutoTimer();
    timelineRef.current?.pause();
    setPlaybackState('paused');
  };

  const handleNextStep = () => {
    const maxIndex = activeProtocol.steps.length - 1;
    if (activeStepIndex >= maxIndex) return;

    clearAutoTimer();
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    flightDoneRef.current = false;

    const nextIdx = activeStepIndex + 1;
    setActiveStepIndex(nextIdx);
    setPlaybackState(nextIdx === maxIndex ? 'completed' : 'paused');
    setStepRunId((id) => id + 1);
  };

  const handleInspectStep = (idx: number) => {
    clearAutoTimer();
    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }
    flightDoneRef.current = false;
    setActiveStepIndex(idx);
    setPlaybackState(idx === activeProtocol.steps.length - 1 ? 'completed' : 'paused');
    setStepRunId((id) => id + 1);
  };

  // GSAP timeline for the currently active protocol step (zero per-frame React state updates)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    clearAutoTimer();
    flightDoneRef.current = false;

    const ctx = gsap.context(() => {
      const pkt = packetRef.current;
      const pktInner = packetInnerRef.current;
      const pulseCircle = nodePulseRef.current;

      Object.values(pulsePathRefs.current).forEach((el) => {
        if (el) gsap.set(el, { opacity: 0 });
      });

      if (pkt) {
        pkt.setAttribute('transform', 'translate(0, 0)');
        gsap.set(pkt, { opacity: 0 });
      }
      if (pktInner) {
        gsap.set(pktInner, { scale: 1 });
      }
      if (pulseCircle) {
        gsap.set(pulseCircle, { opacity: 0, attr: { r: isDesktop ? 22 : 18 } });
      }

      if (stepRunId === 0 || activeStepIndex < 0) {
        return;
      }

      const step = activeProtocol.steps[activeStepIndex];
      if (!step) return;

      const pathEl = pathRefs.current[step.linkId];
      const pulseEl = pulsePathRefs.current[step.linkId];

      const coordFor = (nodeId: string) => {
        const node = activeProtocol.nodes.find((n) => n.id === nodeId);
        if (!node) return null;
        return isDesktop ? node.desktop : node.mobile;
      };

      const targetCoord = coordFor(step.toNodeId);
      const isLastStep = activeStepIndex >= activeProtocol.steps.length - 1;

      if (shouldReduceMotion) {
        if (pulseEl) gsap.set(pulseEl, { opacity: 0.85 });
        if (pkt && pathEl && typeof pathEl.getTotalLength === 'function') {
          const len = pathEl.getTotalLength();
          const pt = pathEl.getPointAtLength(step.reverseLink ? 0 : len);
          pkt.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
          gsap.set(pkt, { opacity: 1 });
        }
        if (pulseCircle && targetCoord && activeProtocol.diagramMode === 'topology') {
          pulseCircle.setAttribute('cx', String(targetCoord.x));
          pulseCircle.setAttribute('cy', String(targetCoord.y));
          gsap.set(pulseCircle, { opacity: 0.72, attr: { r: isDesktop ? 32 : 26 } });
        }
        flightDoneRef.current = true;
        playToneRef.current(isLastStep ? 'terminal' : 'node');

        if (playbackStateRef.current === 'playing') {
          if (!isLastStep) {
            autoTimerRef.current = window.setTimeout(() => {
              setActiveStepIndex((prev) => prev + 1);
              setStepRunId((id) => id + 1);
            }, 950);
          } else {
            setPlaybackState('completed');
          }
        }
        return;
      }

      if (!pathEl) return;

      const tl = gsap.timeline({
        onComplete: () => {
          flightDoneRef.current = true;
          playToneRef.current(isLastStep ? 'terminal' : 'node');

          if (playbackStateRef.current === 'playing') {
            if (!isLastStep) {
              autoTimerRef.current = window.setTimeout(() => {
                setActiveStepIndex((prev) => prev + 1);
                setStepRunId((id) => id + 1);
              }, 950);
            } else {
              setPlaybackState('completed');
            }
          }
        },
      });

      timelineRef.current = tl;

      const totalLen =
        typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : 0;
      const startDist = step.reverseLink ? totalLen : 0;
      const endDist = step.reverseLink ? 0 : totalLen;

      if (pkt && totalLen > 0 && typeof pathEl.getPointAtLength === 'function') {
        const startPt = pathEl.getPointAtLength(startDist);
        pkt.setAttribute('transform', `translate(${startPt.x.toFixed(2)}, ${startPt.y.toFixed(2)})`);
        tl.set(pkt, { opacity: 0 }, 0);
        if (pktInner) {
          tl.set(pktInner, { scale: 0.7, transformOrigin: 'center center' }, 0);
        }
        tl.to(pkt, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0.05);
        if (pktInner) {
          tl.to(pktInner, { scale: 1, duration: 0.25, ease: 'back.out(1.7)' }, 0.05);
        }
      }

      if (pulseEl) {
        tl.to(pulseEl, { opacity: 0.9, duration: 0.2 }, 0.05);
      }

      const travel = { progress: 0 };
      tl.to(
        travel,
        {
          progress: 1,
          duration: 1.05,
          ease: 'power1.inOut',
          onUpdate: () => {
            if (!pkt || !totalLen || typeof pathEl.getPointAtLength !== 'function') return;
            const dist = startDist + (endDist - startDist) * travel.progress;
            const pt = pathEl.getPointAtLength(dist);
            pkt.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
          },
        },
        0.18
      );

      // Subtle cyan/emerald pulse at receiving device upon arrival
      if (pulseCircle && targetCoord && activeProtocol.diagramMode === 'topology') {
        const baseR = isDesktop ? 22 : 18;
        const maxR = isDesktop ? 46 : 38;
        tl.call(
          () => {
            pulseCircle.setAttribute('cx', String(targetCoord.x));
            pulseCircle.setAttribute('cy', String(targetCoord.y));
          },
          [],
          1.22
        );
        tl.fromTo(
          pulseCircle,
          { opacity: 0.9, attr: { r: baseR } },
          { opacity: 0, attr: { r: maxR }, duration: 0.72, ease: 'power2.out' },
          1.22
        );
      }

      if (pulseEl) {
        tl.to(pulseEl, { opacity: 0.48, duration: 0.35 }, 1.25);
      }
    }, svgRef);

    return () => {
      clearAutoTimer();
      ctx.revert();
      timelineRef.current = null;
    };
  }, [activeProtocol, activeStepIndex, clearAutoTimer, isDesktop, shouldReduceMotion, stepRunId]);

  const viewW = isDesktop ? 760 : 340;
  const viewH =
    activeProtocol.diagramMode === 'sequence'
      ? isDesktop
        ? 330
        : 360
      : isDesktop
        ? 310
        : 396;

  const activeToneHex = getToneHex(activeStep?.packetTone);
  const canNextStep = activeStepIndex < activeProtocol.steps.length - 1;
  const canReset = playbackState !== 'idle' || activeStepIndex >= 0;

  // Build path string for both topology and sequence modes
  const computeLinkPath = (linkId: string): string => {
    if (activeProtocol.diagramMode === 'sequence') {
      const leftX = isDesktop ? 185 : 82;
      const rightX = isDesktop ? 575 : 258;
      const rowYs = isDesktop ? [142, 206, 270] : [152, 214, 276];
      if (linkId === 'tcp-seq-1') return `M ${leftX} ${rowYs[0]} L ${rightX} ${rowYs[0]}`;
      if (linkId === 'tcp-seq-2') return `M ${rightX} ${rowYs[1]} L ${leftX} ${rowYs[1]}`;
      return `M ${leftX} ${rowYs[2]} L ${rightX} ${rowYs[2]}`;
    }

    const link = activeProtocol.links.find((l) => l.id === linkId);
    if (!link) return '';
    const fromNode = activeProtocol.nodes.find((n) => n.id === link.from);
    const toNode = activeProtocol.nodes.find((n) => n.id === link.to);
    if (!fromNode || !toNode) return '';
    const a = isDesktop ? fromNode.desktop : fromNode.mobile;
    const b = isDesktop ? toNode.desktop : toNode.mobile;
    return `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
  };

  return (
    <div className="mt-4 space-y-4" aria-label="Protocol Flow Lab">
      {/* Lab Intro + Protocol Selector */}
      <div className="flex flex-col gap-3.5 rounded-2xl border border-[#2685FF]/30 bg-[#0B1728]/85 p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
          <div>
            <h3 className="text-base font-extrabold tracking-tight text-[#EAF4FF] sm:text-lg">
              Protocol Flow Lab
            </h3>
            <p className="mt-0.5 text-xs text-[#9BAFC4] sm:text-sm">
              Explore how network protocols communicate and transfer data.
            </p>
          </div>

          {/* 4 Protocol Tabs */}
          <div
            role="tablist"
            aria-label="Pilih simulasi protokol jaringan"
            className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-[#2685FF]/25 bg-[#07111F] p-1 sm:flex sm:w-auto sm:flex-wrap"
          >
            {PROTOCOL_SCENARIOS.map((proto) => {
              const isSelected = proto.id === protocolId;
              return (
                <button
                  key={proto.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectProtocol(proto.id)}
                  className={`flex min-h-[40px] items-center justify-center rounded-lg px-2.5 py-2 text-center text-xs font-bold leading-tight transition-colors sm:min-h-[36px] sm:whitespace-nowrap sm:px-3 ${
                    isSelected
                      ? 'bg-[#37DFFF] text-[#07111F] shadow-sm'
                      : 'text-[#9BAFC4] hover:bg-[#102238] hover:text-[#EAF4FF]'
                  }`}
                >
                  {proto.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback Controls + Step Indicator Strip */}
        <div className="flex flex-col justify-between gap-3 border-t border-[#2685FF]/20 pt-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={handlePlay}
              disabled={playbackState === 'playing'}
              className="m3-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#37DFFF] px-4 py-2 font-mono text-xs font-bold text-[#07111F] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px]"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{playbackState === 'paused' ? 'Resume' : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={handlePause}
              disabled={playbackState !== 'playing'}
              className="m3-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3.5 py-2 font-mono text-xs font-semibold text-[#EAF4FF] hover:border-[#37DFFF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px]"
            >
              <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>

            <button
              type="button"
              onClick={handleNextStep}
              disabled={!canNextStep}
              className="m3-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3.5 py-2 font-mono text-xs font-semibold text-[#EAF4FF] hover:border-[#37DFFF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px]"
            >
              <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Next Step</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={!canReset}
              className="m3-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3.5 py-2 font-mono text-xs font-semibold text-[#EAF4FF] hover:border-[#37DFFF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Step progress selector strip */}
          <div
            aria-label="Tahapan protokol"
            className="grid w-full grid-cols-2 gap-1.5 font-mono text-[11px] sm:flex sm:w-auto sm:flex-wrap sm:items-center"
          >
            {activeProtocol.steps.map((step, idx) => {
              const isCurrent = idx === activeStepIndex;
              const isVisited = idx < activeStepIndex;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleInspectStep(idx)}
                  className={`flex min-h-[36px] items-center justify-center whitespace-nowrap rounded-md border px-2.5 py-1.5 font-semibold transition-colors sm:min-h-0 ${
                    isCurrent
                      ? 'border-[#37DFFF] bg-[#37DFFF]/15 text-[#37DFFF]'
                      : isVisited
                        ? 'border-[#36D982]/45 bg-[#36D982]/10 text-[#36D982]'
                        : 'border-[#2685FF]/25 bg-[#07111F] text-[#9BAFC4] hover:border-[#37DFFF]/60 hover:text-[#EAF4FF]'
                  }`}
                >
                  {step.stepNumber}. {step.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Two-Zone Lab Sandbox: Interactive Communication Stage + Protocol Information Panel */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Left/Top Zone: Interactive Visual Communication Diagram */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2685FF]/25 bg-[#07111F]/95 p-4 lg:col-span-7">
          <div
            aria-hidden="true"
            className="dot-grid-canvas pointer-events-none absolute inset-0 opacity-55"
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#EAF4FF]">{activeProtocol.name}</span>
            <span className="font-mono text-[11px] text-[#9BAFC4] tabular-nums">
              {activeStep
                ? `Tahap ${activeStep.stepNumber} / ${activeProtocol.steps.length} · ${activeStep.packetBadge}`
                : `Siap · ${activeProtocol.steps.length} Tahap`}
            </span>
          </div>

          {/* Aspect-locked SVG + Node Stage */}
          <div
            className={`relative z-10 mx-auto my-3 w-full ${
              activeProtocol.diagramMode === 'sequence'
                ? isDesktop
                  ? 'aspect-[760/330] max-w-[760px]'
                  : 'aspect-[340/360] max-w-[340px]'
                : isDesktop
                  ? 'aspect-[760/310] max-w-[760px]'
                  : 'aspect-[340/396] max-w-[340px]'
            }`}
          >
            <svg
              ref={svgRef}
              aria-hidden="true"
              viewBox={`0 0 ${viewW} ${viewH}`}
              className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              fill="none"
            >
              <defs>
                <filter id="proto-packet-glow" x="-80%" y="-80%" width="260%" height="260%">
                  <feGaussianBlur stdDeviation="2.6" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <marker
                  id="proto-arrow-cyan"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#37DFFF" />
                </marker>

                <marker
                  id="proto-arrow-blue"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#2685FF" />
                </marker>

                <marker
                  id="proto-arrow-green"
                  viewBox="0 0 10 10"
                  refX="7.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="#36D982" />
                </marker>
              </defs>

              {/* Sequence Diagram Lifelines (TCP 3-Way Handshake) */}
              {activeProtocol.diagramMode === 'sequence' && (
                <>
                  <line
                    x1={isDesktop ? 185 : 82}
                    y1={isDesktop ? 104 : 108}
                    x2={isDesktop ? 185 : 82}
                    y2={isDesktop ? 296 : 312}
                    stroke="#37DFFF"
                    strokeOpacity="0.4"
                    strokeWidth="1.6"
                    strokeDasharray="5 5"
                  />
                  <line
                    x1={isDesktop ? 575 : 258}
                    y1={isDesktop ? 104 : 108}
                    x2={isDesktop ? 575 : 258}
                    y2={isDesktop ? 296 : 312}
                    stroke="#2685FF"
                    strokeOpacity="0.45"
                    strokeWidth="1.6"
                    strokeDasharray="5 5"
                  />
                </>
              )}

              {/* Connection / Sequence Paths */}
              {activeProtocol.links.map((link, linkIdx) => {
                const d = computeLinkPath(link.id);
                const stepForSeq =
                  activeProtocol.diagramMode === 'sequence'
                    ? activeProtocol.steps[linkIdx]
                    : null;

                const isSeqRevealed =
                  activeProtocol.diagramMode === 'sequence' && activeStepIndex >= linkIdx;
                const isTopologyActive =
                  activeProtocol.diagramMode === 'topology' && activeStep?.linkId === link.id;
                const isHighlighted = isSeqRevealed || isTopologyActive;

                const markerTone = stepForSeq?.packetTone ?? activeStep?.packetTone ?? 'query';
                const markerId =
                  markerTone === 'ack'
                    ? 'url(#proto-arrow-green)'
                    : markerTone === 'response' || markerTone === 'nat'
                      ? 'url(#proto-arrow-blue)'
                      : 'url(#proto-arrow-cyan)';

                // Compute midpoint for label placement
                let midX = isDesktop ? 380 : 170;
                let midY = isDesktop ? 160 : 196;
                if (activeProtocol.diagramMode === 'sequence') {
                  const rowYs = isDesktop ? [142, 206, 270] : [152, 214, 276];
                  midY = rowYs[linkIdx] ?? 214;
                } else {
                  const fromN = activeProtocol.nodes.find((n) => n.id === link.from);
                  const toN = activeProtocol.nodes.find((n) => n.id === link.to);
                  if (fromN && toN) {
                    const a = isDesktop ? fromN.desktop : fromN.mobile;
                    const b = isDesktop ? toN.desktop : toN.mobile;
                    midX = (a.x + b.x) / 2;
                    midY = (a.y + b.y) / 2;
                  }
                }

                return (
                  <g key={link.id}>
                    <path
                      ref={(el) => {
                        pathRefs.current[link.id] = el;
                      }}
                      d={d}
                      stroke={isHighlighted ? getToneHex(markerTone) : '#2685FF'}
                      strokeOpacity={isHighlighted ? 0.85 : 0.28}
                      strokeWidth={isHighlighted ? 2.2 : 1.4}
                      strokeDasharray={
                        activeProtocol.diagramMode === 'sequence' && !isSeqRevealed
                          ? '4 5'
                          : undefined
                      }
                      markerEnd={
                        activeProtocol.diagramMode === 'sequence' && isSeqRevealed
                          ? markerId
                          : undefined
                      }
                    />
                    <path
                      ref={(el) => {
                        pulsePathRefs.current[link.id] = el;
                      }}
                      d={d}
                      stroke={activeToneHex}
                      strokeWidth="2.4"
                      opacity="0"
                      markerEnd={
                        isTopologyActive && !activeStep?.reverseLink ? markerId : undefined
                      }
                      markerStart={
                        isTopologyActive && activeStep?.reverseLink ? markerId : undefined
                      }
                    />

                    {/* Sequence row caption */}
                    {stepForSeq?.sequenceRow && (
                      <text
                        x={midX}
                        y={midY - 10}
                        textAnchor="middle"
                        fill={
                          activeStepIndex === linkIdx
                            ? '#37DFFF'
                            : isSeqRevealed
                              ? '#EAF4FF'
                              : '#9BAFC4'
                        }
                        fillOpacity={isSeqRevealed ? 0.95 : 0.45}
                        className="font-mono text-[10px] font-semibold"
                      >
                        {stepForSeq.sequenceRow.arrowLabel}
                      </text>
                    )}

                    {/* Topology link caption */}
                    {link.label && activeProtocol.diagramMode === 'topology' && (
                      <text
                        x={isDesktop ? midX : midX + 12}
                        y={isDesktop ? midY + 22 : midY + 8}
                        textAnchor={isDesktop ? 'middle' : 'start'}
                        fill={isTopologyActive ? '#37DFFF' : '#9BAFC4'}
                        fillOpacity={isTopologyActive ? 0.95 : 0.72}
                        className="font-mono text-[8.5px] font-medium sm:text-[9px]"
                      >
                        {link.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Established badge on TCP Sequence Diagram */}
              {activeProtocol.diagramMode === 'sequence' && activeStepIndex === 2 && (
                <text
                  x={isDesktop ? 380 : 170}
                  y={isDesktop ? 318 : 340}
                  textAnchor="middle"
                  fill="#36D982"
                  className="font-mono text-[9.5px] font-bold tracking-wider sm:text-[10px]"
                >
                  CONNECTION ESTABLISHED · DATA TRANSFER READY
                </text>
              )}

              {/* Subtle pulse on destination node */}
              <circle
                ref={nodePulseRef}
                cx={isDesktop ? 380 : 170}
                cy={isDesktop ? 160 : 196}
                r={isDesktop ? 22 : 18}
                stroke={activeToneHex}
                strokeWidth="2"
                opacity="0"
              />

              {/* Moving Glowing Data Packet */}
              <g ref={packetRef} opacity="0">
                <g ref={packetInnerRef}>
                  <circle cx="0" cy="0" r={isDesktop ? 10 : 8} fill={activeToneHex} opacity="0.26" />
                  <circle
                    cx="0"
                    cy="0"
                    r={isDesktop ? 5 : 4.2}
                    fill={activeToneHex}
                    filter="url(#proto-packet-glow)"
                  />
                  <circle cx="0" cy="0" r="1.9" fill="#EAF4FF" />
                </g>
              </g>
            </svg>

            {/* Device Nodes Positioned Over Exact SVG Coordinates */}
            {activeProtocol.nodes.map((node) => {
              const Icon = NODE_ICONS[node.icon];
              const pos = isDesktop ? node.desktop : node.mobile;
              const isSender = activeStep?.fromNodeId === node.id;
              const isReceiver = activeStep?.toNodeId === node.id;
              const isActive = isSender || isReceiver;

              return (
                <div
                  key={node.id}
                  style={{
                    left: `${(pos.x / viewW) * 100}%`,
                    top: `${(pos.y / viewH) * 100}%`,
                  }}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                >
                  <div className="relative flex flex-col items-center">
                    <div
                      className={`grid place-items-center rounded-2xl border transition-all duration-200 ${
                        isDesktop ? 'h-12 w-12 sm:h-14 sm:w-14' : 'h-11 w-11'
                      } ${
                        isSender
                          ? 'scale-105 border-[#37DFFF] bg-[#0D253F] text-[#37DFFF] shadow-[0_0_22px_rgba(55,223,255,0.45)]'
                          : isReceiver
                            ? 'scale-105 border-[#36D982] bg-[#09222F] text-[#36D982] shadow-[0_0_22px_rgba(54,217,130,0.38)]'
                            : 'border-[#2685FF]/45 bg-[#0B1728] text-[#EAF4FF]'
                      }`}
                    >
                      <Icon className={isDesktop ? 'h-6 w-6' : 'h-5 w-5'} aria-hidden="true" />
                    </div>

                    {/* Node role indicator when active */}
                    {isActive && (
                      <span
                        className={`pointer-events-none absolute -top-6 whitespace-nowrap rounded bg-[#07111F] px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                          isSender
                            ? 'border border-[#37DFFF]/50 text-[#37DFFF]'
                            : 'border border-[#36D982]/50 text-[#36D982]'
                        }`}
                      >
                        {isSender ? 'Pengirim' : 'Penerima'}
                      </span>
                    )}

                    {/* Label positioned cleanly below (bounded width on mobile sequence mode) */}
                    <div
                      className={`pointer-events-none absolute top-full left-1/2 mt-1.5 -translate-x-1/2 whitespace-nowrap rounded bg-[#07111F]/90 px-1.5 py-0.5 text-center ${
                        activeProtocol.diagramMode === 'sequence' && !isDesktop ? 'max-w-[144px]' : ''
                      }`}
                    >
                      <p
                        className={`truncate text-[11px] font-bold leading-tight sm:text-xs ${
                          isActive ? 'text-[#37DFFF]' : 'text-[#EAF4FF]'
                        }`}
                      >
                        {node.label}
                      </p>
                      <p className="truncate font-mono text-[9px] leading-tight text-[#9BAFC4] tabular-nums sm:text-[10px]">
                        {node.sublabel}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Protocol-specific live micro-visualizations below diagram */}
          {protocolId === 'nat' && (
            <div className="relative z-10 mt-2 rounded-xl border border-[#2685FF]/25 bg-[#0B1728]/90 p-3 font-mono text-[11px]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2685FF]/15 pb-1.5 text-[#9BAFC4]">
                <span className="font-semibold text-[#37DFFF]">NAT Translation Table (PAT)</span>
                <span>
                  {activeStep?.natSnapshot?.stateNote ??
                    'Tekan Play untuk melihat perubahan Private IP ↔ Public IP'}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div>
                  <span className="block text-[10px] text-[#9BAFC4]">Private Source (Inside Local)</span>
                  <span className="font-semibold text-[#EAF4FF] tabular-nums">
                    {activeStep?.natSnapshot?.insideLocal ?? '192.168.10.24:51420'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#9BAFC4]">Public Translated (Inside Global)</span>
                  <span className="font-semibold text-[#37DFFF] tabular-nums">
                    {activeStep?.natSnapshot?.insideGlobal ?? '203.0.113.10:40128 (Simulasi)'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#9BAFC4]">Public Server (Outside)</span>
                  <span className="font-semibold text-[#36D982] tabular-nums">
                    {activeStep?.natSnapshot?.outsideTarget ?? '198.51.100.20:443'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {protocolId === 'dns' && (
            <div className="relative z-10 mt-2 grid grid-cols-1 gap-2 rounded-xl border border-[#2685FF]/25 bg-[#0B1728]/90 p-3 font-mono text-[11px] sm:grid-cols-2">
              <div>
                <span className="block text-[10px] text-[#37DFFF]">DNS Query (QR=0 · Permintaan)</span>
                <span className="text-[#EAF4FF]">
                  Menanyakan A Record untuk <strong className="text-[#37DFFF]">example.com</strong>
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#36D982]">DNS Response (QR=1 · Jawaban)</span>
                <span className="text-[#EAF4FF] tabular-nums">
                  {activeStepIndex >= 2
                    ? 'A Record simulasi: 93.184.216.34'
                    : 'Menunggu jawaban dari Authoritative / Resolver'}
                </span>
              </div>
            </div>
          )}

          {protocolId === 'dhcp' && (
            <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2685FF]/25 bg-[#0B1728]/90 px-3 py-2.5 font-mono text-[11px]">
              <span className="text-[#9BAFC4]">
                IP Client:{' '}
                <strong className="text-[#EAF4FF] tabular-nums">
                  {activeStepIndex >= 3
                    ? '192.168.10.24 /24 (Aktif)'
                    : activeStepIndex >= 1
                      ? '192.168.10.24 (Ditawarkan)'
                      : '0.0.0.0 (Belum ada IP)'}
                </strong>
              </span>
              <span className="text-[#9BAFC4]">
                Mode:{' '}
                <strong className="text-[#37DFFF]">
                  {activeStep ? activeStep.transmissionMode : 'Siap DORA'}
                </strong>
              </span>
            </div>
          )}

          {protocolId === 'tcp' && (
            <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2685FF]/25 bg-[#0B1728]/90 px-3 py-2.5 font-mono text-[11px]">
              <span className="text-[#9BAFC4]">
                Flag Aktif:{' '}
                <strong className="text-[#37DFFF]">
                  {activeStep?.sequenceRow?.flags ?? 'Belum dimulai'}
                </strong>
              </span>
              <span className="text-[#9BAFC4] tabular-nums">
                {activeStep?.sequenceRow?.seqAck ?? 'Seq / Ack akan sinkron saat handshake berjalan'}
              </span>
            </div>
          )}
        </div>

        {/* Right/Bottom Zone: Educational Information & Packet Inspector Panel */}
        <aside
          aria-label="Panel informasi protokol"
          className="flex flex-col justify-between rounded-2xl border border-[#2685FF]/25 bg-[#0B1728]/90 p-4 text-[#EAF4FF] lg:col-span-5"
        >
          <div className="space-y-4">
            {/* Protocol Name & Simulation Status */}
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#2685FF]/20 pb-3">
              <div>
                <p className="text-xs font-medium text-[#9BAFC4]">Protokol Dipilih</p>
                <h4 className="mt-0.5 text-base font-extrabold text-[#EAF4FF]">
                  {activeProtocol.name}
                </h4>
              </div>

              <div className="text-right font-mono text-xs">
                <span className="block text-[10px] text-[#9BAFC4]">Status Simulasi</span>
                <span
                  className={
                    playbackState === 'completed'
                      ? 'font-bold text-[#36D982]'
                      : playbackState === 'playing'
                        ? 'font-bold text-[#37DFFF]'
                        : 'font-semibold text-[#EAF4FF]'
                  }
                >
                  {getStatusText(playbackState)}
                </span>
              </div>
            </div>

            {/* Active Step Title & Explanation */}
            <div>
              <p className="font-mono text-xs font-bold text-[#37DFFF]">
                {activeStep ? activeStep.title : 'Ringkasan Protokol'}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#EAF4FF]/90">
                {activeStep ? activeStep.explanation : activeProtocol.summary}
              </p>
            </div>

            {/* Source -> Destination Flow */}
            <div className="space-y-2 border-t border-[#2685FF]/20 pt-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-[#9BAFC4]">Sumber Pengirim</span>
                <span className="text-right font-mono font-medium text-[#EAF4FF]">
                  {activeStep ? activeStep.senderLabel : 'Pilih Play atau Next Step'}
                </span>
              </div>

              <div className="flex items-center justify-end gap-1 font-mono text-[10px] text-[#37DFFF]">
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                <span>{activeStep ? activeStep.transmissionMode : 'Alur dua arah'}</span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-[#9BAFC4]">Tujuan Penerima</span>
                <span className="text-right font-mono font-medium text-[#EAF4FF]">
                  {activeStep ? activeStep.receiverLabel : 'Menunggu simulasi dimulai'}
                </span>
              </div>
            </div>

            {/* Packet / Message Details */}
            <div className="border-t border-[#2685FF]/20 pt-3">
              <p className="text-xs font-semibold text-[#9BAFC4]">Informasi Paket / Pesan</p>
              {activeStep ? (
                <dl className="mt-2 space-y-2 text-xs">
                  {activeStep.packetFields.map((field) => (
                    <div key={field.label} className="flex flex-col gap-0.5 sm:flex-row sm:justify-between sm:gap-3">
                      <dt className="shrink-0 text-[#9BAFC4]">{field.label}</dt>
                      <dd className="font-mono font-semibold text-[#37DFFF] sm:text-right tabular-nums">
                        {field.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-1.5 text-xs text-[#9BAFC4]">
                  Tekan tombol <strong className="text-[#EAF4FF]">Play</strong> untuk menjalankan
                  simulasi otomatis atau <strong className="text-[#EAF4FF]">Next Step</strong> untuk
                  mengamati setiap tahap secara manual.
                </p>
              )}
            </div>
          </div>

          {/* Accurate Simulation Disclaimer */}
          <p className="mt-4 border-t border-[#2685FF]/20 pt-3 text-[11px] leading-relaxed text-[#9BAFC4]">
            Simulasi visual edukatif — alamat IP, domain example.com, dan pertukaran pesan
            merupakan skenario latihan TKJ, bukan trafik jaringan nyata atau konfigurasi perangkat
            asli pengunjung.
          </p>
        </aside>
      </div>
    </div>
  );
};
