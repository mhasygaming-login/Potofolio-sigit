import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Cpu,
  Globe,
  Laptop,
  Network,
  Play,
  RotateCcw,
  Router,
  Server,
  Terminal,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import {
  NETWORK_DEVICES,
  NetworkDeviceId,
  NetworkDeviceSpec,
} from '../data/portfolioData';
import {
  ETHERNET_PORTS,
  EthernetPortId,
  EthernetPortRuntime,
  PortLinkStatus,
  createInitialPortStates,
  getPortForTopologyLink,
  getPortIdsForDevice,
} from '../data/ethernetPortsData';
import { useTheme } from '../context/ThemeContext';
import { ProtocolFlowLab } from './ProtocolFlowLab';
import { EthernetPortMonitor } from './EthernetPortMonitor';

const DEVICE_ICONS: Record<
  NetworkDeviceId,
  React.ComponentType<{ className?: string }>
> = {
  internet: Globe,
  router: Router,
  switch: Network,
  client: Laptop,
  server: Server,
  ap: Wifi,
};

type LinkId =
  | 'wan-router'
  | 'router-switch'
  | 'switch-client'
  | 'switch-server'
  | 'switch-ap';

interface NodeCoord {
  id: NetworkDeviceId;
  x: number;
  y: number;
  tag: string;
}

interface LinkSpec {
  id: LinkId;
  d: string;
  label?: { x: number; y: number; text: string };
}

interface PacketHop {
  linkId: LinkId;
  reverse?: boolean;
  duration: number;
}

interface PacketStreamSpec {
  id: string;
  color: string;
  delay: number;
  hops: PacketHop[];
}

const DESKTOP_W = 860;
const DESKTOP_H = 456;

const DESKTOP_NODES: NodeCoord[] = [
  { id: 'internet', x: 430, y: 44, tag: 'WAN Uplink' },
  { id: 'router', x: 430, y: 146, tag: '192.168.10.1' },
  { id: 'switch', x: 430, y: 244, tag: 'VLAN 10 · Access' },
  { id: 'client', x: 168, y: 374, tag: '192.168.10.24' },
  { id: 'server', x: 430, y: 374, tag: '10.20.30.10' },
  { id: 'ap', x: 692, y: 374, tag: 'WLAN · VLAN 10' },
];

const DESKTOP_LINKS: LinkSpec[] = [
  {
    id: 'wan-router',
    d: 'M 430 44 L 430 146',
    label: { x: 446, y: 92, text: 'WAN' },
  },
  {
    id: 'router-switch',
    d: 'M 430 146 L 430 244',
    label: { x: 446, y: 194, text: 'GW / L3' },
  },
  {
    id: 'switch-client',
    d: 'M 430 244 L 430 304 Q 430 314 420 314 L 178 314 Q 168 314 168 324 L 168 374',
  },
  {
    id: 'switch-server',
    d: 'M 430 244 L 430 374',
  },
  {
    id: 'switch-ap',
    d: 'M 430 244 L 430 304 Q 430 314 440 314 L 682 314 Q 692 314 692 324 L 692 374',
  },
];

const MOBILE_W = 360;
const MOBILE_H = 486;

const MOBILE_NODES: NodeCoord[] = [
  { id: 'internet', x: 180, y: 42, tag: 'WAN' },
  { id: 'router', x: 180, y: 134, tag: '192.168.10.1' },
  { id: 'switch', x: 180, y: 224, tag: 'VLAN 10' },
  { id: 'client', x: 70, y: 342, tag: '192.168.10.24' },
  { id: 'ap', x: 290, y: 342, tag: 'WLAN' },
  { id: 'server', x: 180, y: 416, tag: '10.20.30.10' },
];

const MOBILE_LINKS: LinkSpec[] = [
  {
    id: 'wan-router',
    d: 'M 180 42 L 180 134',
    label: { x: 194, y: 86, text: 'WAN' },
  },
  {
    id: 'router-switch',
    d: 'M 180 134 L 180 224',
    label: { x: 194, y: 178, text: 'L3 GW' },
  },
  {
    id: 'switch-client',
    d: 'M 180 224 L 180 278 Q 180 286 172 286 L 78 286 Q 70 286 70 294 L 70 342',
  },
  {
    id: 'switch-server',
    d: 'M 180 224 L 180 416',
  },
  {
    id: 'switch-ap',
    d: 'M 180 224 L 180 278 Q 180 286 188 286 L 282 286 Q 290 286 290 294 L 290 342',
  },
];

// 3 synchronized packet streams (Internet->Client, Client->Router->Server routed, AP->Internet)
const PACKET_STREAMS: PacketStreamSpec[] = [
  {
    id: 'stream-wan-client',
    color: '#37DFFF',
    delay: 0,
    hops: [
      { linkId: 'wan-router', duration: 0.72 },
      { linkId: 'router-switch', duration: 0.68 },
      { linkId: 'switch-client', duration: 1.15 },
    ],
  },
  {
    id: 'stream-client-server-routed',
    color: '#EAF4FF',
    delay: 1.4,
    hops: [
      { linkId: 'switch-client', reverse: true, duration: 1.05 },
      { linkId: 'router-switch', reverse: true, duration: 0.62 },
      { linkId: 'router-switch', duration: 0.62 },
      { linkId: 'switch-server', duration: 0.76 },
    ],
  },
  {
    id: 'stream-ap-wan',
    color: '#36D982',
    delay: 2.8,
    hops: [
      { linkId: 'switch-ap', reverse: true, duration: 1.05 },
      { linkId: 'router-switch', reverse: true, duration: 0.64 },
      { linkId: 'wan-router', reverse: true, duration: 0.68 },
    ],
  },
];

const CONNECTED_LINKS: Record<NetworkDeviceId, LinkId[]> = {
  internet: ['wan-router'],
  router: ['wan-router', 'router-switch'],
  switch: ['router-switch', 'switch-client', 'switch-server', 'switch-ap'],
  client: ['switch-client', 'router-switch'],
  server: ['switch-server', 'router-switch'],
  ap: ['switch-ap', 'router-switch'],
};

type SimulationStatus = 'idle' | 'running' | 'completed';

interface JourneyHop {
  from: NetworkDeviceId;
  to: NetworkDeviceId;
  linkId: LinkId;
  reverse?: boolean;
  duration: number;
  isRouterPause?: boolean;
  logTitle: string;
}

interface JourneyLogEntry {
  id: string;
  timestamp: string;
  message: string;
  tone: 'info' | 'active' | 'success';
}

function formatSimTimestamp(seconds: number): string {
  const sec = Math.max(0, Math.round(seconds));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return `[${mm}:${ss}]`;
}

// Compute technically consistent hops using available IP/VLAN/Gateway topology
function buildJourneyPlan(
  sourceId: NetworkDeviceId,
  destId: NetworkDeviceId
): JourneyHop[] {
  if (sourceId === destId) return [];

  type TreeEdge = { to: NetworkDeviceId; linkId: LinkId; reverse?: boolean };
  const adjacency: Record<NetworkDeviceId, TreeEdge[]> = {
    internet: [{ to: 'router', linkId: 'wan-router' }],
    router: [
      { to: 'internet', linkId: 'wan-router', reverse: true },
      { to: 'switch', linkId: 'router-switch' },
    ],
    switch: [
      { to: 'router', linkId: 'router-switch', reverse: true },
      { to: 'client', linkId: 'switch-client' },
      { to: 'server', linkId: 'switch-server' },
      { to: 'ap', linkId: 'switch-ap' },
    ],
    client: [{ to: 'switch', linkId: 'switch-client', reverse: true }],
    server: [{ to: 'switch', linkId: 'switch-server', reverse: true }],
    ap: [{ to: 'switch', linkId: 'switch-ap', reverse: true }],
  };

  const findShortestEdges = (
    start: NetworkDeviceId,
    end: NetworkDeviceId
  ): { from: NetworkDeviceId; to: NetworkDeviceId; linkId: LinkId; reverse?: boolean }[] => {
    const queue: {
      node: NetworkDeviceId;
      edges: { from: NetworkDeviceId; to: NetworkDeviceId; linkId: LinkId; reverse?: boolean }[];
    }[] = [{ node: start, edges: [] }];
    const visited = new Set<NetworkDeviceId>([start]);

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.node === end) return current.edges;
      for (const edge of adjacency[current.node]) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push({
            node: edge.to,
            edges: [
              ...current.edges,
              { from: current.node, to: edge.to, linkId: edge.linkId, reverse: edge.reverse },
            ],
          });
        }
      }
    }
    return [];
  };

  const isLanEndpoint = (id: NetworkDeviceId) => id === 'client' || id === 'ap';
  const needsRouterL3Hop =
    (isLanEndpoint(sourceId) && destId === 'server') ||
    (sourceId === 'server' && isLanEndpoint(destId));

  // Cross-subnet traffic (192.168.10.24 <-> 10.20.30.10) routes through MikroTik Gateway (192.168.10.1)
  const rawEdges = needsRouterL3Hop
    ? [...findShortestEdges(sourceId, 'router'), ...findShortestEdges('router', destId)]
    : findShortestEdges(sourceId, destId);

  return rawEdges.map((edge, idx) => {
    const isFinal = idx === rawEdges.length - 1;
    let logTitle = `FORWARDING → ${edge.to.toUpperCase()}`;

    if (edge.to === 'switch') {
      logTitle = 'SWITCH FORWARDING — Frame VLAN 10';
    } else if (edge.to === 'router') {
      logTitle = needsRouterL3Hop
        ? 'ROUTER PROCESSING — L3 Routing 192.168.10.x ↔ 10.20.30.10'
        : edge.from === 'internet' || destId === 'internet'
          ? 'ROUTER PROCESSING — NAT & WAN Gateway (192.168.10.1)'
          : 'ROUTER PROCESSING — Gateway L3';
    } else if (isFinal) {
      logTitle = 'DESTINATION REACHED';
    }

    return {
      from: edge.from,
      to: edge.to,
      linkId: edge.linkId,
      reverse: edge.reverse,
      duration: edge.linkId === 'switch-client' || edge.linkId === 'switch-ap' ? 0.92 : 0.72,
      isRouterPause: edge.to === 'router' && !isFinal,
      logTitle,
    };
  });
}

interface TerminalEntry {
  id: number;
  command?: string;
  lines: string[];
  tone?: 'normal' | 'accent' | 'error';
}

const INITIAL_TERMINAL: TerminalEntry[] = [
  {
    id: 1,
    lines: [
      'Simulasi CLI Edukatif TKJ — SMK Madinatul Quran',
      'Ketik "help" untuk melihat daftar perintah yang tersedia.',
    ],
    tone: 'accent',
  },
];

function evaluateAllowedCommand(rawInput: string): {
  clear?: boolean;
  lines: string[];
  tone: 'normal' | 'accent' | 'error';
} {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) {
    return { lines: [], tone: 'normal' };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0];
  const arg = parts[1] ?? '';

  switch (cmd) {
    case 'help':
      return {
        tone: 'accent',
        lines: [
          'Perintah simulasi yang didukung:',
          '  ping [router|server|ip]  — Uji koneksi ke perangkat tujuan',
          '  ipconfig                 — Tampilkan konfigurasi IP client lokal',
          '  tracert [tujuan]         — Lacak jalur hop Client -> Server',
          '  hostname                 — Tampilkan nama host perangkat aktif',
          '  clear                    — Bersihkan riwayat layar terminal',
        ],
      };

    case 'hostname':
      return {
        tone: 'normal',
        lines: ['tkj-lab-sigit-debian12'],
      };

    case 'ipconfig':
      return {
        tone: 'normal',
        lines: [
          'Adapter Ethernet Lab-TKJ (Simulasi):',
          '  IPv4 Address    : 192.168.10.24',
          '  Subnet Mask     : 255.255.255.0',
          '  Default Gateway : 192.168.10.1 (MikroTik Router)',
          '  DNS Server      : 10.20.30.10 (Debian 12 Server)',
        ],
      };

    case 'ping': {
      const target =
        arg === 'router' || arg === '192.168.10.1'
          ? '192.168.10.1 (Router MikroTik)'
          : arg === 'switch'
            ? '192.168.10.2 (Switch VLAN 10)'
            : '10.20.30.10 (Server Debian 12)';
      return {
        tone: 'accent',
        lines: [
          `Pinging ${target} dengan 32 bytes data:`,
          '  Reply from host: bytes=32 time=1ms TTL=64',
          '  Reply from host: bytes=32 time=1ms TTL=64',
          '  Reply from host: bytes=32 time=2ms TTL=64',
          'Statistik: Sent = 3, Received = 3, Lost = 0 (0% loss)',
        ],
      };
    }

    case 'tracert':
      return {
        tone: 'normal',
        lines: [
          'Tracing route ke Server Layanan [10.20.30.10] (maks 4 hop):',
          '  1    <1 ms   Switch-Access-VLAN10 [192.168.10.2]',
          '  2     1 ms   Router-MikroTik-GW   [192.168.10.1]',
          '  3     2 ms   Server-Debian12      [10.20.30.10]',
          'Trace selesai.',
        ],
      };

    case 'clear':
      return { clear: true, lines: [], tone: 'normal' };

    default:
      return {
        tone: 'error',
        lines: [
          `Perintah "${cmd.slice(0, 24)}" tidak dikenali dalam simulasi allowlist.`,
          'Gunakan: ping, ipconfig, tracert, hostname, help, atau clear.',
        ],
      };
  }
}

export const NetworkTopologyPanel: React.FC = () => {
  const { soundEnabled, setSoundEnabled, playTone } = useTheme();
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [labTab, setLabTab] = useState<'topology' | 'protocols' | 'ports'>('topology');
  const [selectedDevice, setSelectedDevice] = useState<NetworkDeviceSpec | null>(null);
  const [hoveredId, setHoveredId] = useState<NetworkDeviceId | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );
  const [showTerminal, setShowTerminal] = useState(false);
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<TerminalEntry[]>(INITIAL_TERMINAL);

  // Single source of truth for Ethernet Port Activity Monitor (shared with Topology & Packet Journey)
  const [portStates, setPortStates] = useState<Record<EthernetPortId, EthernetPortRuntime>>(
    createInitialPortStates
  );
  const [selectedPortId, setSelectedPortId] = useState<EthernetPortId>('ether3');
  const [trafficRunning, setTrafficRunning] = useState(false);

  // Packet Journey Simulator state (updates only at discrete hop milestones, never per-frame)
  const [sourceId, setSourceId] = useState<NetworkDeviceId>('client');
  const [destId, setDestId] = useState<NetworkDeviceId>('server');
  const [simStatus, setSimStatus] = useState<SimulationStatus>('idle');
  const [simRunId, setSimRunId] = useState(0);
  const [activeJourneyNode, setActiveJourneyNode] = useState<NetworkDeviceId | null>(null);
  const [visitedJourneyNodes, setVisitedJourneyNodes] = useState<NetworkDeviceId[]>([]);
  const [activeJourneyLinks, setActiveJourneyLinks] = useState<LinkId[]>([]);
  const [journeyLogs, setJourneyLogs] = useState<JourneyLogEntry[]>([]);
  const [routerProcessing, setRouterProcessing] = useState(false);

  const terminalInputRef = useRef<HTMLInputElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRefs = useRef<Partial<Record<LinkId, SVGPathElement | null>>>({});
  const pulsePathRefs = useRef<Partial<Record<LinkId, SVGPathElement | null>>>({});
  const packetRefs = useRef<(SVGCircleElement | null)[]>([]);
  const journeyPacketRef = useRef<SVGGElement>(null);
  const journeyPacketInnerRef = useRef<SVGGElement>(null);
  const destPulseRef = useRef<SVGCircleElement>(null);
  const sourceIdRef = useRef<NetworkDeviceId>(sourceId);
  const destIdRef = useRef<NetworkDeviceId>(destId);
  const playToneRef = useRef(playTone);
  sourceIdRef.current = sourceId;
  destIdRef.current = destId;
  playToneRef.current = playTone;

  // Single simulated traffic sampler interval (cleaned up on stop or unmount)
  useEffect(() => {
    if (!trafficRunning) return;
    const intervalId = window.setInterval(() => {
      setPortStates((prev) => {
        const next = { ...prev };
        for (const spec of ETHERNET_PORTS) {
          const cur = prev[spec.id];
          if (cur.status !== 'up') {
            next[spec.id] = {
              ...cur,
              rxKbps: 0,
              txKbps: 0,
              rxHistory: [...cur.rxHistory.slice(1), 0],
              txHistory: [...cur.txHistory.slice(1), 0],
            };
          } else {
            const rxFactor = 0.72 + Math.random() * 0.56;
            const txFactor = 0.7 + Math.random() * 0.6;
            const rxSample = Math.round(spec.baseRxKbps * rxFactor);
            const txSample = Math.round(spec.baseTxKbps * txFactor);
            const rxPktDelta = Math.max(2, Math.round(rxSample / 45));
            const txPktDelta = Math.max(1, Math.round(txSample / 48));
            next[spec.id] = {
              ...cur,
              rxKbps: rxSample,
              txKbps: txSample,
              rxPackets: cur.rxPackets + rxPktDelta,
              txPackets: cur.txPackets + txPktDelta,
              rxHistory: [...cur.rxHistory.slice(1), rxSample],
              txHistory: [...cur.txHistory.slice(1), txSample],
            };
          }
        }
        return next;
      });
    }, 1100);

    return () => window.clearInterval(intervalId);
  }, [trafficRunning]);

  // Single matchMedia listener so only active responsive topology map & GSAP timeline run
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => {
      setIsDesktop(e.matches);
      setSimStatus((prev) => (prev === 'running' ? 'idle' : prev));
      setSimRunId(0);
    };
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const deviceMap = useMemo(() => {
    const map = {} as Record<NetworkDeviceId, NetworkDeviceSpec>;
    for (const d of NETWORK_DEVICES) {
      map[d.id] = d;
    }
    return map;
  }, []);

  const activeFocusId = hoveredId ?? selectedDevice?.id ?? null;
  const highlightedPortIds = useMemo(
    () => getPortIdsForDevice(activeFocusId),
    [activeFocusId]
  );
  const journeyActivePortIds = useMemo(() => {
    if (simStatus === 'idle') return [];
    const mapped = activeJourneyLinks.map((linkId) => getPortForTopologyLink(linkId));
    return Array.from(new Set(mapped)).filter((pid) => portStates[pid].status === 'up');
  }, [activeJourneyLinks, portStates, simStatus]);

  const activeConnectedLinks = useMemo(() => {
    if (simStatus !== 'idle') {
      return new Set<LinkId>(activeJourneyLinks);
    }
    return new Set<LinkId>(activeFocusId ? CONNECTED_LINKS[activeFocusId] : []);
  }, [activeFocusId, activeJourneyLinks, simStatus]);

  // Unified GSAP SVG timeline: runs ambient streams when idle, or Packet Journey when active
  useEffect(() => {
    if (labTab !== 'topology') return;
    const svg = svgRef.current;
    if (!svg) return;

    const ctx = gsap.context(() => {
      packetRefs.current.forEach((dot) => {
        if (dot) gsap.set(dot, { opacity: 0 });
      });
      Object.values(pulsePathRefs.current).forEach((p) => {
        if (p) gsap.set(p, { opacity: 0 });
      });
      if (journeyPacketRef.current) {
        journeyPacketRef.current.setAttribute('transform', 'translate(0, 0)');
        gsap.set(journeyPacketRef.current, { opacity: 0 });
      }
      if (journeyPacketInnerRef.current) {
        gsap.set(journeyPacketInnerRef.current, { opacity: 1, scale: 1 });
      }
      if (destPulseRef.current) {
        gsap.set(destPulseRef.current, { opacity: 0, attr: { r: isDesktop ? 22 : 18 } });
      }

      // 1. User-triggered Packet Journey Simulator timeline
      if (simRunId > 0) {
        const activeSourceId = sourceIdRef.current;
        const activeDestId = destIdRef.current;
        const plan = buildJourneyPlan(activeSourceId, activeDestId);
        if (plan.length === 0) return;

        const activeNodes = isDesktop ? DESKTOP_NODES : MOBILE_NODES;
        const coordById = Object.fromEntries(activeNodes.map((n) => [n.id, n])) as Record<
          NetworkDeviceId,
          NodeCoord
        >;
        const srcSpec = deviceMap[activeSourceId];
        const dstSpec = deviceMap[activeDestId];
        const srcCoord = coordById[activeSourceId];
        const dstCoord = coordById[activeDestId];

        const journeyDot = journeyPacketRef.current;
        const journeyInner = journeyPacketInnerRef.current;
        const destPulse = destPulseRef.current;

        if (shouldReduceMotion) {
          const allLinks = Array.from(new Set(plan.map((h) => h.linkId)));
          const allNodes = Array.from(new Set([activeSourceId, ...plan.map((h) => h.to)]));
          setActiveJourneyLinks(allLinks);
          setVisitedJourneyNodes(allNodes);
          setActiveJourneyNode(activeDestId);
          setRouterProcessing(false);
          setJourneyLogs([
            {
              id: 'rm-0',
              timestamp: '[00:00]',
              message: `SOURCE INITIALIZED — ${srcSpec.label} (${srcSpec.ipAddress})`,
              tone: 'info',
            },
            {
              id: 'rm-1',
              timestamp: '[00:01]',
              message: `PACKET CREATED — ${srcSpec.label} → ${dstSpec.label}`,
              tone: 'active',
            },
            ...plan.slice(0, -1).map((hop, idx) => ({
              id: `rm-hop-${idx}`,
              timestamp: formatSimTimestamp(idx + 2),
              message: hop.logTitle,
              tone: 'info' as const,
            })),
            {
              id: 'rm-done',
              timestamp: formatSimTimestamp(plan.length + 1),
              message: `DESTINATION REACHED — ${dstSpec.label} (${dstSpec.ipAddress})`,
              tone: 'success',
            },
            {
              id: 'rm-ok',
              timestamp: formatSimTimestamp(plan.length + 1),
              message: 'TRANSMISSION SUCCESSFUL',
              tone: 'success',
            },
          ]);
          setSimStatus('completed');
          if (destPulse && dstCoord) {
            destPulse.setAttribute('cx', String(dstCoord.x));
            destPulse.setAttribute('cy', String(dstCoord.y));
            gsap.set(destPulse, { opacity: 0.72, attr: { r: isDesktop ? 32 : 26 } });
          }
          return;
        }

        const jTl = gsap.timeline({
          onComplete: () => {
            setRouterProcessing(false);
            setSimStatus('completed');
          },
        });

        let cursorTime = 0;

        // [00:00] Source initialized
        jTl.call(() => {
          setActiveJourneyNode(activeSourceId);
          setVisitedJourneyNodes([activeSourceId]);
          setActiveJourneyLinks([]);
          setRouterProcessing(false);
          setJourneyLogs([
            {
              id: `log-init-${simRunId}`,
              timestamp: '[00:00]',
              message: `SOURCE INITIALIZED — ${srcSpec.label} (${srcSpec.ipAddress})`,
              tone: 'active',
            },
          ]);
          playToneRef.current('node');
        }, [], cursorTime);

        if (journeyDot && srcCoord) {
          jTl.call(() => {
            journeyDot.setAttribute('transform', `translate(${srcCoord.x}, ${srcCoord.y})`);
          }, [], cursorTime);
          jTl.set(journeyDot, { opacity: 0 }, cursorTime);
        }
        if (journeyInner) {
          jTl.set(journeyInner, { scale: 0.65, transformOrigin: 'center center' }, cursorTime);
        }

        cursorTime += 0.45;

        // [00:01] Packet created
        jTl.call(() => {
          setJourneyLogs((prev) => [
            ...prev,
            {
              id: `log-pkt-${simRunId}`,
              timestamp: '[00:01]',
              message: `PACKET CREATED — ${srcSpec.label} → ${dstSpec.label}`,
              tone: 'info',
            },
          ]);
        }, [], cursorTime);

        if (journeyDot) {
          jTl.to(journeyDot, { opacity: 1, duration: 0.24, ease: 'power2.out' }, cursorTime);
        }
        if (journeyInner) {
          jTl.to(journeyInner, { scale: 1, duration: 0.28, ease: 'back.out(1.7)' }, cursorTime);
        }

        cursorTime += 0.35;

        // Hop-by-hop SVG path traversal
        plan.forEach((hop, hopIdx) => {
          const pathEl = pathRefs.current[hop.linkId];
          const pulseEl = pulsePathRefs.current[hop.linkId];
          if (!pathEl) return;

          const state = { progress: 0 };
          let cachedLen = 0;
          const isFinalHop = hopIdx === plan.length - 1;

          jTl.to(
            state,
            {
              progress: 1,
              duration: hop.duration,
              ease: 'power1.inOut',
              onStart: () => {
                cachedLen =
                  typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : 0;
                setActiveJourneyLinks((prev) =>
                  prev.includes(hop.linkId) ? prev : [...prev, hop.linkId]
                );
                const mappedPortId = getPortForTopologyLink(hop.linkId);
                setPortStates((prev) => {
                  const cur = prev[mappedPortId];
                  if (cur.status !== 'up') return prev;
                  const spec = ETHERNET_PORTS.find((p) => p.id === mappedPortId);
                  const rxBurst = Math.round((spec?.baseRxKbps ?? 600) * (hop.reverse ? 0.45 : 0.85));
                  const txBurst = Math.round((spec?.baseTxKbps ?? 500) * (hop.reverse ? 0.9 : 0.5));
                  return {
                    ...prev,
                    [mappedPortId]: {
                      ...cur,
                      rxKbps: rxBurst,
                      txKbps: txBurst,
                      rxPackets: cur.rxPackets + 14,
                      txPackets: cur.txPackets + 12,
                      rxHistory: [...cur.rxHistory.slice(1), rxBurst],
                      txHistory: [...cur.txHistory.slice(1), txBurst],
                    },
                  };
                });
                if (pulseEl) gsap.set(pulseEl, { opacity: 0.92 });
              },
              onUpdate: () => {
                if (!journeyDot || !cachedLen || typeof pathEl.getPointAtLength !== 'function') {
                  return;
                }
                const dist = hop.reverse
                  ? (1 - state.progress) * cachedLen
                  : state.progress * cachedLen;
                const pt = pathEl.getPointAtLength(dist);
                journeyDot.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
              },
              onComplete: () => {
                if (pulseEl) gsap.set(pulseEl, { opacity: 0.4 });
              },
            },
            cursorTime
          );

          cursorTime += hop.duration;

          const arrivalSec = Math.max(2, Math.round(cursorTime) + 1);
          jTl.call(() => {
            setActiveJourneyNode(hop.to);
            setVisitedJourneyNodes((prev) =>
              prev.includes(hop.to) ? prev : [...prev, hop.to]
            );
            setRouterProcessing(Boolean(hop.isRouterPause));
            playToneRef.current(hop.to === 'router' ? 'terminal' : 'node');
            setJourneyLogs((prev) => [
              ...prev,
              {
                id: `log-hop-${simRunId}-${hopIdx}`,
                timestamp: formatSimTimestamp(arrivalSec),
                message: isFinalHop
                  ? `${hop.logTitle} — ${dstSpec.label} (${dstSpec.ipAddress})`
                  : hop.logTitle,
                tone: isFinalHop ? 'success' : 'active',
              },
            ]);
          }, [], cursorTime);

          if (hop.isRouterPause) {
            cursorTime += 0.5;
            jTl.call(() => {
              setRouterProcessing(false);
            }, [], cursorTime);
          } else if (!isFinalHop) {
            cursorTime += 0.16;
          }
        });

        // Destination pulse & TRANSMISSION SUCCESSFUL
        if (destPulse && dstCoord) {
          const baseRadius = isDesktop ? 20 : 17;
          const maxRadius = isDesktop ? 50 : 42;
          destPulse.setAttribute('cx', String(dstCoord.x));
          destPulse.setAttribute('cy', String(dstCoord.y));
          jTl.fromTo(
            destPulse,
            { opacity: 0.92, attr: { r: baseRadius } },
            { opacity: 0, attr: { r: maxRadius }, duration: 0.82, ease: 'power2.out', repeat: 1 },
            cursorTime
          );
        }
        if (journeyDot) {
          jTl.to(journeyDot, { opacity: 0, duration: 0.35, ease: 'power2.out' }, cursorTime + 0.15);
        }

        const endSec = Math.max(3, Math.round(cursorTime) + 1);
        jTl.call(() => {
          setJourneyLogs((prev) => [
            ...prev,
            {
              id: `log-success-${simRunId}`,
              timestamp: formatSimTimestamp(endSec),
              message: 'TRANSMISSION SUCCESSFUL',
              tone: 'success',
            },
          ]);
        }, [], cursorTime + 0.2);

        return;
      }

      // 2. Ambient path-following streams when simulator is idle
      if (shouldReduceMotion || simRunId !== 0) return;

      PACKET_STREAMS.forEach((stream, idx) => {
        const dot = packetRefs.current[idx];
        if (!dot) return;

        const streamTl = gsap.timeline({
          repeat: -1,
          repeatDelay: 1.25,
          delay: stream.delay,
        });

        stream.hops.forEach((hop) => {
          const pathEl = pathRefs.current[hop.linkId];
          const pulseEl = pulsePathRefs.current[hop.linkId];
          if (!pathEl) return;

          const state = { progress: 0 };
          let cachedLen = 0;

          streamTl.to(state, {
            progress: 1,
            duration: hop.duration,
            ease: 'none',
            onStart: () => {
              cachedLen =
                typeof pathEl.getTotalLength === 'function' ? pathEl.getTotalLength() : 0;
              gsap.set(dot, { opacity: 0.95 });
              if (pulseEl) gsap.set(pulseEl, { opacity: 0.72 });
            },
            onUpdate: () => {
              if (!cachedLen || typeof pathEl.getPointAtLength !== 'function') return;
              const dist = hop.reverse
                ? (1 - state.progress) * cachedLen
                : state.progress * cachedLen;
              const pt = pathEl.getPointAtLength(dist);
              dot.setAttribute('cx', pt.x.toFixed(2));
              dot.setAttribute('cy', pt.y.toFixed(2));
            },
            onComplete: () => {
              if (pulseEl) gsap.set(pulseEl, { opacity: 0 });
            },
          });
        });

        streamTl.set(dot, { opacity: 0 });
      });
    }, svgRef);

    return () => {
      ctx.revert();
    };
  }, [deviceMap, isDesktop, labTab, shouldReduceMotion, simRunId]);

  const handleStartSimulation = () => {
    if (simStatus === 'running' || sourceId === destId) return;
    setSelectedDevice(null);
    setSimStatus('running');
    setActiveJourneyNode(null);
    setVisitedJourneyNodes([]);
    setActiveJourneyLinks([]);
    setJourneyLogs([]);
    setRouterProcessing(false);
    setSimRunId((id) => id + 1);
  };

  const handleResetSimulation = () => {
    setSimStatus('idle');
    setSimRunId(0);
    setActiveJourneyNode(null);
    setVisitedJourneyNodes([]);
    setActiveJourneyLinks([]);
    setJourneyLogs([]);
    setRouterProcessing(false);
  };

  const handleSwitchLabTab = (nextTab: 'topology' | 'protocols' | 'ports') => {
    if (nextTab === labTab) return;
    if (labTab === 'topology' && nextTab !== 'topology') {
      handleResetSimulation();
    }
    setLabTab(nextTab);
    playTone('switch');
  };

  const handleChangePortStatus = (portId: EthernetPortId, nextStatus: PortLinkStatus) => {
    playTone('node');
    setPortStates((prev) => {
      const cur = prev[portId];
      return {
        ...prev,
        [portId]: {
          ...cur,
          status: nextStatus,
          rxKbps: nextStatus === 'up' ? cur.rxKbps : 0,
          txKbps: nextStatus === 'up' ? cur.txKbps : 0,
          rxHistory: nextStatus === 'up' ? cur.rxHistory : [...cur.rxHistory.slice(1), 0],
          txHistory: nextStatus === 'up' ? cur.txHistory : [...cur.txHistory.slice(1), 0],
        },
      };
    });
  };

  const handleToggleTraffic = () => {
    playTone('switch');
    setTrafficRunning((prev) => {
      const next = !prev;
      if (!next) {
        setPortStates((curStates) => {
          const stopped = { ...curStates };
          for (const spec of ETHERNET_PORTS) {
            stopped[spec.id] = {
              ...curStates[spec.id],
              rxKbps: 0,
              txKbps: 0,
            };
          }
          return stopped;
        });
      }
      return next;
    });
  };

  const handleResetMonitor = () => {
    playTone('switch');
    setTrafficRunning(false);
    setPortStates(createInitialPortStates());
  };

  const handleDeviceClick = (
    device: NetworkDeviceSpec,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent('network-signal-ripple', {
        detail: {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          color: device.accentHex,
        },
      })
    );
    playTone('node');
    setSelectedDevice((prev) => (prev?.id === device.id ? null : device));
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next && typeof window !== 'undefined') {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        try {
          const ctx = new AudioCtor();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(580, ctx.currentTime);
          osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.06);
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.085);
          window.setTimeout(() => void ctx.close().catch(() => {}), 140);
        } catch {
          // Ignore audio context restriction
        }
      }
    }
  };

  const handleTerminalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = terminalInput.trim();
    if (!raw) return;

    playTone('terminal');
    const result = evaluateAllowedCommand(raw);
    setTerminalInput('');

    if (result.clear) {
      setTerminalHistory(INITIAL_TERMINAL);
      return;
    }

    setTerminalHistory((prev) => [
      ...prev.slice(-8),
      {
        id: Date.now(),
        command: raw,
        lines: result.lines,
        tone: result.tone,
      },
    ]);
  };

  const runQuickCommand = (cmd: string) => {
    playTone('terminal');
    const result = evaluateAllowedCommand(cmd);
    if (result.clear) {
      setTerminalHistory(INITIAL_TERMINAL);
      return;
    }
    setTerminalHistory((prev) => [
      ...prev.slice(-8),
      {
        id: Date.now(),
        command: cmd,
        lines: result.lines,
        tone: result.tone,
      },
    ]);
  };

  const viewW = isDesktop ? DESKTOP_W : MOBILE_W;
  const viewH = isDesktop ? DESKTOP_H : MOBILE_H;
  const nodes = isDesktop ? DESKTOP_NODES : MOBILE_NODES;
  const links = isDesktop ? DESKTOP_LINKS : MOBILE_LINKS;

  return (
    <motion.div
      id="network-lab"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? undefined : { opacity: 0, y: 12 }}
      transition={
        shouldReduceMotion ? { duration: 0 } : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }
      }
      className="theme-surface-transition mt-12 rounded-3xl border border-[var(--line)] bg-[var(--surface)]/85 p-4 backdrop-blur-sm sm:p-6"
      aria-label="Peta topologi infrastruktur jaringan interaktif"
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div>
          <p className="text-xs font-bold text-[var(--action)]">
            {labTab === 'topology'
              ? 'Topologi Jaringan Interaktif'
              : labTab === 'protocols'
                ? 'Network Lab · Protocol Flow'
                : 'Network Lab · Ethernet Port Monitor'}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            {labTab === 'topology'
              ? 'Pilih node pada peta infrastruktur untuk melihat fungsi, subnet, dan jalur routing.'
              : labTab === 'protocols'
                ? 'Pelajari cara kerja DHCP, DNS, TCP Three-Way Handshake, dan NAT Translation secara interaktif.'
                : 'Pantau status link port ether1–ether5, LED aktivitas, dan grafik simulasi trafik RX/TX.'}
          </p>
          <p role="note" className="mt-1 text-[11px] leading-relaxed text-[var(--muted)] sm:text-xs">
            Simulasi edukatif: alamat IP dan konfigurasi di sini adalah skenario contoh, bukan
            dokumentasi jaringan fisik atau hasil pengujian lapangan.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => {
              const next = !showTerminal;
              setShowTerminal(next);
              playTone('terminal');
              if (next) {
                window.setTimeout(() => terminalInputRef.current?.focus(), 60);
              }
            }}
            aria-expanded={showTerminal}
            className={`m3-btn inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors sm:min-h-[36px] sm:flex-none ${
              showTerminal
                ? 'border-[var(--action)] bg-[var(--surface-tonal)] text-[var(--surface-tonal-text)]'
                : 'border-[var(--line)] bg-[var(--surface-elevated)] text-[var(--text)] hover:border-[var(--action)]/60'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Terminal Simulasi</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Matikan suara interaksi' : 'Aktifkan suara interaksi'}
            className="m3-btn inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--action)]/60 sm:min-h-[36px] sm:flex-none"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5 text-[var(--green)]" aria-hidden="true" />
                <span>Suara Aktif</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5 text-[var(--muted)]" aria-hidden="true" />
                <span>Suara Mati</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Network Lab Module Switcher */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Mode simulasi Network Lab"
          className="grid w-full grid-cols-1 gap-1.5 rounded-xl border border-[#2685FF]/30 bg-[#07111F] p-1 sm:inline-flex sm:w-auto sm:flex-wrap sm:gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={labTab === 'topology'}
            onClick={() => handleSwitchLabTab('topology')}
            className={`inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[36px] sm:w-auto ${
              labTab === 'topology'
                ? 'bg-[#37DFFF] text-[#07111F] shadow-sm'
                : 'text-[#9BAFC4] hover:bg-[#102238] hover:text-[#EAF4FF]'
            }`}
          >
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Topologi &amp; Packet Journey</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={labTab === 'protocols'}
            onClick={() => handleSwitchLabTab('protocols')}
            className={`inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[36px] sm:w-auto ${
              labTab === 'protocols'
                ? 'bg-[#37DFFF] text-[#07111F] shadow-sm'
                : 'text-[#9BAFC4] hover:bg-[#102238] hover:text-[#EAF4FF]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Protocol Flow Lab</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={labTab === 'ports'}
            onClick={() => handleSwitchLabTab('ports')}
            className={`inline-flex min-h-[40px] w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors sm:min-h-[36px] sm:w-auto ${
              labTab === 'ports'
                ? 'bg-[#37DFFF] text-[#07111F] shadow-sm'
                : 'text-[#9BAFC4] hover:bg-[#102238] hover:text-[#EAF4FF]'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Port Activity Monitor</span>
          </button>
        </div>
      </div>

      {labTab === 'protocols' ? (
        <ProtocolFlowLab isDesktop={isDesktop} playTone={playTone} />
      ) : labTab === 'ports' ? (
        <EthernetPortMonitor
          portStates={portStates}
          selectedPortId={selectedPortId}
          onSelectPort={(portId) => {
            setSelectedPortId(portId);
            playTone('node');
          }}
          onChangePortStatus={handleChangePortStatus}
          trafficRunning={trafficRunning}
          onToggleTraffic={handleToggleTraffic}
          onResetMonitor={handleResetMonitor}
          highlightedPortIds={highlightedPortIds}
          journeyActivePortIds={journeyActivePortIds}
          topologyFocusLabel={activeFocusId ? deviceMap[activeFocusId]?.label ?? null : null}
        />
      ) : (
        <>

      {/* Packet Journey Simulator Controls */}
      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#2685FF]/30 bg-[#0B1728]/85 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#37DFFF] uppercase">
            Packet Journey Simulator
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
              simStatus === 'running'
                ? 'border-[#37DFFF]/60 bg-[#37DFFF]/10 text-[#37DFFF]'
                : simStatus === 'completed'
                  ? 'border-[#36D982]/60 bg-[#36D982]/12 text-[#36D982]'
                  : 'border-[#2685FF]/35 bg-[#07111F] text-[#9BAFC4]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-1.5 w-1.5 rounded-full ${
                simStatus === 'running'
                  ? 'animate-pulse bg-[#37DFFF]'
                  : simStatus === 'completed'
                    ? 'bg-[#36D982]'
                    : 'bg-[#9BAFC4]'
              }`}
            />
            <span>
              {simStatus === 'running'
                ? 'TRANSMITTING'
                : simStatus === 'completed'
                  ? 'TRANSMISSION SUCCESSFUL'
                  : 'READY'}
            </span>
          </span>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <div className="flex items-center gap-2">
            <label className="flex min-w-0 flex-1 items-center gap-1.5 font-mono text-[11px] text-[#9BAFC4] sm:flex-none">
              <span className="shrink-0">Src</span>
              <select
                aria-label="Source Device"
                value={sourceId}
                disabled={simStatus === 'running'}
                onChange={(e) => {
                  const nextSrc = e.target.value as NetworkDeviceId;
                  setSourceId(nextSrc);
                  if (nextSrc === destId) {
                    const fallback = NETWORK_DEVICES.find((d) => d.id !== nextSrc)?.id ?? 'server';
                    setDestId(fallback);
                  }
                  if (simStatus === 'completed') handleResetSimulation();
                }}
                className="min-h-[38px] w-full min-w-0 rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-2 py-1 font-mono text-[11px] text-[#EAF4FF] focus:border-[#37DFFF] focus:outline-none disabled:opacity-50 sm:min-h-[32px] sm:w-auto"
              >
                {NETWORK_DEVICES.map((d) => (
                  <option key={`src-${d.id}`} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>

            <span aria-hidden="true" className="shrink-0 font-mono text-xs text-[#37DFFF]">
              →
            </span>

            <label className="flex min-w-0 flex-1 items-center gap-1.5 font-mono text-[11px] text-[#9BAFC4] sm:flex-none">
              <span className="shrink-0">Dst</span>
              <select
                aria-label="Destination Device"
                value={destId}
                disabled={simStatus === 'running'}
                onChange={(e) => {
                  const nextDst = e.target.value as NetworkDeviceId;
                  setDestId(nextDst);
                  if (simStatus === 'completed') handleResetSimulation();
                }}
                className="min-h-[38px] w-full min-w-0 rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-2 py-1 font-mono text-[11px] text-[#EAF4FF] focus:border-[#37DFFF] focus:outline-none disabled:opacity-50 sm:min-h-[32px] sm:w-auto"
              >
                {NETWORK_DEVICES.filter((d) => d.id !== sourceId).map((d) => (
                  <option key={`dst-${d.id}`} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartSimulation}
              disabled={simStatus === 'running' || sourceId === destId}
              className="m3-btn inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#37DFFF] px-3 py-1 font-mono text-[11px] font-bold text-[#07111F] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-[32px] sm:flex-none"
            >
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>START TRANSMISSION</span>
            </button>

            <button
              type="button"
              onClick={handleResetSimulation}
              disabled={simStatus === 'idle' && journeyLogs.length === 0}
              className="m3-btn inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1 rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3 py-1 font-mono text-[11px] font-semibold text-[#EAF4FF] hover:border-[#37DFFF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[32px] sm:px-2.5"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>RESET</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hierarchical Network Infrastructure Map */}
      <div className="relative mt-4 overflow-hidden rounded-2xl border border-[#2685FF]/25 bg-[#07111F]/95 px-2 py-4 sm:px-4 sm:py-5">
        {/* Subtle technical dotted grid */}
        <div
          aria-hidden="true"
          className="dot-grid-canvas pointer-events-none absolute inset-0 opacity-65"
        />

        {/* Minimal corner HUD legend */}
        <div className="relative z-10 mb-2 flex flex-wrap items-center justify-between gap-2 px-2 font-mono text-[10px] tracking-wider text-[#9BAFC4] uppercase">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#37DFFF]" />
            <span>INFRASTRUCTURE MAP · WAN → L3 → LAN</span>
          </span>
          <span className="text-[#37DFFF]/80">VLAN 10 &amp; ROUTED SERVER</span>
        </div>

        {/* Aspect-locked SVG + Interactive Node Canvas */}
        <div
          className={`relative mx-auto w-full ${
            isDesktop
              ? 'aspect-[860/456] max-w-[860px]'
              : 'aspect-[360/486] max-w-[380px]'
          }`}
        >
          {/* SVG Cable Paths, Zones & Data Packets */}
          <svg
            ref={svgRef}
            aria-hidden="true"
            viewBox={`0 0 ${viewW} ${viewH}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
            fill="none"
          >
            <defs>
              <filter id="net-packet-glow" x="-80%" y="-80%" width="260%" height="260%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Subtle dashed LAN endpoint boundary */}
            {isDesktop ? (
              <rect
                x="74"
                y="328"
                width="712"
                height="118"
                rx="16"
                stroke="#2685FF"
                strokeOpacity="0.22"
                strokeWidth="1.2"
                strokeDasharray="6 6"
              />
            ) : (
              <rect
                x="14"
                y="296"
                width="332"
                height="180"
                rx="14"
                stroke="#2685FF"
                strokeOpacity="0.22"
                strokeWidth="1.2"
                strokeDasharray="5 5"
              />
            )}

            {/* Minimal Zone Labels */}
            <text
              x={isDesktop ? 90 : 24}
              y={isDesktop ? 346 : 312}
              fill="#9BAFC4"
              fillOpacity="0.7"
              className="font-mono text-[9px] uppercase tracking-[0.12em]"
            >
              LAN DISTRIBUTION
            </text>

            {/* Base SVG Connection Paths */}
            {links.map((link) => {
              const isHighlighted = activeConnectedLinks.has(link.id);
              const mappedPortId = getPortForTopologyLink(link.id);
              const isPortUp = portStates[mappedPortId]?.status === 'up';
              return (
                <g key={link.id}>
                  <path
                    ref={(el) => {
                      pathRefs.current[link.id] = el;
                    }}
                    d={link.d}
                    stroke={!isPortUp ? '#64748B' : isHighlighted ? '#37DFFF' : '#2685FF'}
                    strokeOpacity={!isPortUp ? 0.35 : isHighlighted ? 0.92 : 0.36}
                    strokeWidth={!isPortUp ? 1.4 : isHighlighted ? 2.3 : 1.5}
                    strokeDasharray={!isPortUp ? '5 5' : undefined}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ transition: 'stroke 200ms ease, stroke-opacity 200ms ease, stroke-width 200ms ease' }}
                  />
                  {/* Dynamic GSAP packet-transit illumination overlay */}
                  <path
                    ref={(el) => {
                      pulsePathRefs.current[link.id] = el;
                    }}
                    d={link.d}
                    stroke="#37DFFF"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0"
                  />
                  {link.label && (
                    <text
                      x={link.label.x}
                      y={link.label.y}
                      fill="#37DFFF"
                      fillOpacity="0.72"
                      className="font-mono text-[9px] uppercase tracking-wider"
                    >
                      {link.label.text}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Junction & port anchor nodes */}
            <circle
              cx={isDesktop ? 430 : 180}
              cy={isDesktop ? 314 : 286}
              r="3.2"
              fill="#07111F"
              stroke="#37DFFF"
              strokeWidth="1.5"
            />
            {nodes.map((node) => (
              <circle
                key={`anchor-${node.id}`}
                cx={node.x}
                cy={node.y}
                r="3"
                fill={activeFocusId === node.id ? '#37DFFF' : '#2685FF'}
                opacity="0.75"
              />
            ))}

            {/* Destination arrival SVG signal pulse */}
            <circle
              ref={destPulseRef}
              cx={isDesktop ? 430 : 180}
              cy={isDesktop ? 374 : 416}
              r={isDesktop ? '24' : '20'}
              stroke="#36D982"
              strokeWidth="2"
              opacity="0"
            />

            {/* Ambient Data Packets (visible when simulator is idle) */}
            {PACKET_STREAMS.map((stream, idx) => (
              <circle
                key={stream.id}
                ref={(el) => {
                  packetRefs.current[idx] = el;
                }}
                cx={isDesktop ? 430 : 180}
                cy={isDesktop ? 44 : 42}
                r={isDesktop ? '3.8' : '3.2'}
                fill={stream.color}
                filter="url(#net-packet-glow)"
                opacity="0"
              />
            ))}

            {/* Dedicated Packet Journey Simulator glowing cyan packet */}
            <g ref={journeyPacketRef} opacity="0">
              <g ref={journeyPacketInnerRef}>
                <circle
                  cx="0"
                  cy="0"
                  r={isDesktop ? '8' : '7'}
                  fill="#37DFFF"
                  opacity="0.28"
                />
                <circle
                  cx="0"
                  cy="0"
                  r={isDesktop ? '4.5' : '4'}
                  fill="#37DFFF"
                  filter="url(#net-packet-glow)"
                />
                <circle cx="0" cy="0" r="1.8" fill="#EAF4FF" />
              </g>
            </g>
          </svg>

          {/* Interactive Compact Device Nodes (icon center locked exactly on SVG coordinate) */}
          {nodes.map((nodePos) => {
            const device = deviceMap[nodePos.id];
            if (!device) return null;
            const Icon = DEVICE_ICONS[device.id];
            const isSelected = selectedDevice?.id === device.id;
            const isHovered = hoveredId === device.id;
            const isGateway = device.id === 'router';
            const isCircular = device.id === 'internet' || device.id === 'ap';
            const isJourneyCurrent = simStatus !== 'idle' && activeJourneyNode === device.id;
            const isJourneyVisited =
              simStatus !== 'idle' && visitedJourneyNodes.includes(device.id);
            const isRouterBusy = isGateway && routerProcessing;

            return (
              <div
                key={device.id}
                style={{
                  left: `${(nodePos.x / viewW) * 100}%`,
                  top: `${(nodePos.y / viewH) * 100}%`,
                }}
                className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              >
                {/* Hover tooltip or Router L3 processing indicator */}
                <AnimatePresence>
                  {isRouterBusy ? (
                    <motion.div
                      key="router-busy"
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#37DFFF] bg-[#07111F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#37DFFF] shadow-[0_0_12px_rgba(55,223,255,0.35)]"
                    >
                      ROUTING L3...
                    </motion.div>
                  ) : (
                    isHovered &&
                    !isSelected && (
                      <motion.div
                        key="hover-tip"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0, y: 2 }}
                        transition={{ duration: 0.14 }}
                        className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#37DFFF]/45 bg-[#07111F]/95 px-2 py-0.5 font-mono text-[10px] font-medium text-[#EAF4FF] shadow-md"
                      >
                        {device.role}
                      </motion.div>
                    )
                  )}
                </AnimatePresence>

                <button
                  type="button"
                  onClick={(e) => handleDeviceClick(device, e)}
                  onMouseEnter={() => setHoveredId(device.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(device.id)}
                  onBlur={() => setHoveredId(null)}
                  aria-expanded={isSelected}
                  aria-label={`${device.label} (${device.ipAddress}) — ${device.role}`}
                  className="group relative flex items-center justify-center focus:outline-none"
                >
                  {/* Node Icon Housing */}
                  <span
                    className={`relative grid place-items-center border transition-all duration-200 ${
                      isCircular ? 'rounded-full' : 'rounded-2xl'
                    } ${
                      isGateway
                        ? 'h-12 w-12 sm:h-14 sm:w-14'
                        : 'h-10 w-10 sm:h-12 sm:w-12'
                    } ${
                      isJourneyCurrent
                        ? 'scale-110 border-[#37DFFF] bg-[#0D253F] text-[#EAF4FF] shadow-[0_0_26px_rgba(55,223,255,0.62)]'
                        : isSelected
                          ? 'scale-110 border-[#37DFFF] bg-[#0B1E34] text-[#EAF4FF] shadow-[0_0_24px_rgba(55,223,255,0.48)]'
                          : isJourneyVisited
                            ? 'scale-105 border-[#36D982]/85 bg-[#091E2C] text-[#EAF4FF] shadow-[0_0_16px_rgba(54,217,130,0.34)]'
                            : isHovered
                              ? 'scale-105 border-[#37DFFF]/85 bg-[#0B1B2E] text-[#EAF4FF] shadow-[0_0_16px_rgba(55,223,255,0.3)]'
                              : isGateway
                                ? 'border-[#37DFFF]/55 bg-[#09182B] text-[#37DFFF] shadow-[0_0_14px_rgba(38,133,255,0.22)]'
                                : 'border-[#2685FF]/45 bg-[#07111F] text-[#EAF4FF] hover:border-[#37DFFF]/75'
                    }`}
                  >
                    <Icon
                      className={isGateway ? 'h-5 w-5 sm:h-6 sm:w-6' : 'h-4 w-4 sm:h-5 sm:w-5'}
                      aria-hidden="true"
                    />
                    {/* Small live status dot */}
                    <span
                      aria-hidden="true"
                      className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-[#07111F] ${
                        isJourneyCurrent || isSelected ? 'bg-[#37DFFF]' : 'bg-[#36D982]'
                      }`}
                    />
                  </span>

                  {/* Compact label + technical tag positioned cleanly below icon */}
                  <span className="pointer-events-none absolute top-full left-1/2 mt-1.5 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-md bg-[#07111F]/90 px-1.5 py-0.5 text-center">
                    <span
                      className={`text-[11px] font-bold leading-tight sm:text-xs ${
                        isJourneyCurrent || isSelected || isHovered
                          ? 'text-[#37DFFF]'
                          : 'text-[#EAF4FF]'
                      }`}
                    >
                      {device.label}
                    </span>
                    <span className="font-mono text-[9px] font-medium leading-tight text-[#9BAFC4] tabular-nums sm:text-[10px]">
                      {nodePos.tag}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Synced Ethernet Port LED Strip (Single Source of Truth with Port Monitor) */}
        <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#2685FF]/20 pt-3">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#9BAFC4] uppercase">
            Switch / Router Ports
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {ETHERNET_PORTS.map((spec) => {
              const pState = portStates[spec.id];
              const isUp = pState.status === 'up';
              const isHighlighted = highlightedPortIds.includes(spec.id);
              const isJourneyActive = journeyActivePortIds.includes(spec.id);
              const isTrafficLive =
                isUp && (isJourneyActive || (trafficRunning && (pState.rxKbps > 0 || pState.txKbps > 0)));
              return (
                <button
                  key={`strip-${spec.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedPortId(spec.id);
                    handleSwitchLabTab('ports');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] transition-colors ${
                    isHighlighted || isJourneyActive
                      ? 'border-[#37DFFF] bg-[#0D253F] text-[#37DFFF]'
                      : 'border-[#2685FF]/25 bg-[#0B1728] text-[#9BAFC4] hover:border-[#37DFFF]/60 hover:text-[#EAF4FF]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      isTrafficLive
                        ? `bg-[#37DFFF] ${shouldReduceMotion ? '' : 'animate-pulse'}`
                        : isUp
                          ? 'bg-[#36D982]'
                          : 'bg-[#64748B]'
                    }`}
                  />
                  <span className="font-bold">{spec.id}</span>
                  <span className="text-[9px] opacity-80">{spec.shortRole}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Packet Journey Activity Log Panel (progressive simulation status) */}
      <AnimatePresence>
        {journeyLogs.length > 0 && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }
            }
            role="log"
            aria-live="polite"
            aria-label="Log aktivitas Packet Journey Simulator"
            className="mt-4 rounded-2xl border border-[#2685FF]/30 bg-[#07111F]/95 p-3.5 text-[#EAF4FF]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2685FF]/20 pb-2">
              <span className="font-mono text-[10px] font-bold tracking-[0.14em] text-[#37DFFF] uppercase">
                Transmission Activity Log
              </span>
              <span className="font-mono text-[10px] text-[#9BAFC4]">
                {deviceMap[sourceId]?.label} → {deviceMap[destId]?.label}
              </span>
            </div>

            <div className="mt-2.5 space-y-1 font-mono text-[11px] leading-relaxed">
              {journeyLogs.map((log) => (
                <p
                  key={log.id}
                  className={
                    log.tone === 'success'
                      ? 'font-semibold text-[#36D982]'
                      : log.tone === 'active'
                        ? 'text-[#37DFFF]'
                        : 'text-[#EAF4FF]/85'
                  }
                >
                  <span className="mr-2 text-[#9BAFC4] tabular-nums">{log.timestamp}</span>
                  <span>{log.message}</span>
                </p>
              ))}
            </div>

            <p className="mt-2.5 border-t border-[#2685FF]/15 pt-2 text-[11px] text-[#9BAFC4]">
              Catatan: Jalur ini merupakan simulasi edukatif berbasis data portofolio (Client
              192.168.10.24 ↔ Server 10.20.30.10 melalui Router 192.168.10.1), bukan pengujian
              konektivitas jaringan sebenarnya.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Separate Device Information Panel (never covers the topology canvas) */}
      <AnimatePresence mode="wait">
        {selectedDevice && (
          <motion.div
            key={selectedDevice.id}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            role="region"
            aria-label={`Informasi perangkat ${selectedDevice.label}`}
            className="mt-4 rounded-2xl border border-[#37DFFF]/40 bg-[#07111F]/90 p-4 text-[#EAF4FF]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-sm font-extrabold tracking-tight"
                    style={{ color: selectedDevice.accentHex }}
                  >
                    {selectedDevice.label}
                  </span>
                  <span className="rounded-md border border-[#2685FF]/35 bg-[#0B1728] px-2 py-0.5 font-mono text-[11px] text-[#9BAFC4]">
                    {selectedDevice.role}
                  </span>
                </div>

                <p className="mt-2 text-sm leading-relaxed text-[#EAF4FF]/90">
                  {selectedDevice.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[#2685FF]/20 pt-2.5 font-mono text-[11px]">
                  <div>
                    <span className="text-[#9BAFC4]">IP / Alamat: </span>
                    <span className="text-[#37DFFF]">{selectedDevice.ipAddress}</span>
                  </div>
                  {selectedDevice.vlanInfo && (
                    <div>
                      <span className="text-[#9BAFC4]">VLAN: </span>
                      <span className="text-[#EAF4FF]">{selectedDevice.vlanInfo}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-[#9BAFC4]">Protokol: </span>
                    <span className="text-[#EAF4FF]">{selectedDevice.protocolNote}</span>
                  </div>
                  {selectedDevice.routingInfo && (
                    <div className="w-full sm:w-auto">
                      <span className="text-[#9BAFC4]">Jalur: </span>
                      <span className="text-[#36D982]">{selectedDevice.routingInfo}</span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#9BAFC4]">Port Terkait: </span>
                    {getPortIdsForDevice(selectedDevice.id).map((pid) => {
                      const pst = portStates[pid];
                      return (
                        <button
                          key={`dev-port-${pid}`}
                          type="button"
                          onClick={() => {
                            setSelectedPortId(pid);
                            handleSwitchLabTab('ports');
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#2685FF]/40 bg-[#0B1728] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#37DFFF] hover:border-[#37DFFF]"
                        >
                          <span>{pid}</span>
                          <span className="text-[#9BAFC4]">
                            ({pst.status === 'up' ? 'UP' : pst.status === 'down' ? 'DOWN' : 'OFF'})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDevice(null)}
                aria-label="Tutup panel informasi perangkat"
                className="m3-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[#0B1728] text-[#EAF4FF] hover:border-[#37DFFF]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
        </>
      )}

      {/* Educational Allowlisted Terminal Simulation (Preserved) */}
      <AnimatePresence>
        {showTerminal && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={
              shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
            }
            className="mt-4 overflow-hidden rounded-2xl border border-[var(--line)] bg-[#07111F]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[#0B1728] px-4 py-2.5">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#EAF4FF]">
                <Terminal className="h-3.5 w-3.5 text-[#37DFFF]" aria-hidden="true" />
                <span>Simulasi CLI Jaringan (Read-Only Allowlist)</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['ping router', 'ipconfig', 'tracert', 'help'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => runQuickCommand(cmd)}
                    className="rounded-md border border-[var(--line)] bg-[#102238] px-2 py-0.5 font-mono text-[11px] font-medium text-[#9BAFC4] transition-colors hover:border-[#37DFFF]/60 hover:text-[#37DFFF]"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-56 space-y-2.5 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
              {terminalHistory.map((entry) => (
                <div key={entry.id}>
                  {entry.command && (
                    <p className="text-[#9BAFC4]">
                      <span className="text-[#36D982]">sigit@tkj-lab</span>
                      <span className="text-[#9BAFC4]">:~$ </span>
                      <span className="text-[#EAF4FF]">{entry.command}</span>
                    </p>
                  )}
                  {entry.lines.map((line, idx) => (
                    <p
                      key={`${entry.id}-${idx}`}
                      className={
                        entry.tone === 'error'
                          ? 'text-[#f87171]'
                          : entry.tone === 'accent'
                            ? 'text-[#37DFFF]'
                            : 'text-[#EAF4FF]/90'
                      }
                    >
                      {line}
                    </p>
                  ))}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleTerminalSubmit}
              className="flex items-center gap-2 border-t border-[var(--line)] bg-[#0B1728] px-4 py-2.5"
            >
              <span className="font-mono text-xs font-bold text-[#36D982]" aria-hidden="true">
                $
              </span>
              <input
                ref={terminalInputRef}
                type="text"
                value={terminalInput}
                onChange={(e) => setTerminalInput(e.target.value)}
                placeholder="Ketik: ping, ipconfig, tracert, help"
                aria-label="Input perintah terminal simulasi TKJ"
                className="min-w-0 w-full bg-transparent font-mono text-xs text-[#EAF4FF] placeholder:text-[#9BAFC4]/70 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[36px] shrink-0 rounded-lg bg-[var(--action)] px-3 py-1 text-xs font-bold text-[var(--on-action)] hover:brightness-110"
              >
                Jalankan
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
