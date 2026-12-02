import React, { useMemo } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  Activity,
  Ban,
  CheckCircle2,
  Play,
  Power,
  RotateCcw,
  Square,
  WifiOff,
} from 'lucide-react';
import {
  ETHERNET_PORTS,
  EthernetPortId,
  EthernetPortRuntime,
  EthernetPortSpec,
  HISTORY_LENGTH,
  PortLinkStatus,
} from '../data/ethernetPortsData';

interface EthernetPortMonitorProps {
  portStates: Record<EthernetPortId, EthernetPortRuntime>;
  selectedPortId: EthernetPortId;
  onSelectPort: (portId: EthernetPortId) => void;
  onChangePortStatus: (portId: EthernetPortId, status: PortLinkStatus) => void;
  trafficRunning: boolean;
  onToggleTraffic: () => void;
  onResetMonitor: () => void;
  highlightedPortIds: EthernetPortId[];
  journeyActivePortIds: EthernetPortId[];
  topologyFocusLabel: string | null;
}

function formatKbps(kbps: number): string {
  if (kbps >= 1000) {
    return `${(kbps / 1000).toFixed(2)} Mbps`;
  }
  return `${Math.round(kbps)} Kbps`;
}

function formatStatusLabel(status: PortLinkStatus): string {
  if (status === 'up') return 'LINK UP';
  if (status === 'down') return 'LINK DOWN';
  return 'DISABLED';
}

function buildPolylinePoints(
  values: number[],
  maxVal: number,
  width: number,
  height: number,
  padTop: number,
  padBottom: number
): string {
  const usableH = Math.max(10, height - padTop - padBottom);
  const count = Math.max(2, values.length);
  return values
    .map((val, idx) => {
      const x = (idx / (count - 1)) * width;
      const ratio = maxVal > 0 ? Math.min(1, Math.max(0, val / maxVal)) : 0;
      const y = height - padBottom - ratio * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const EthernetPortMonitor: React.FC<EthernetPortMonitorProps> = ({
  portStates,
  selectedPortId,
  onSelectPort,
  onChangePortStatus,
  trafficRunning,
  onToggleTraffic,
  onResetMonitor,
  highlightedPortIds,
  journeyActivePortIds,
  topologyFocusLabel,
}) => {
  const shouldReduceMotion = Boolean(useReducedMotion());

  const selectedSpec: EthernetPortSpec = useMemo(
    () => ETHERNET_PORTS.find((p) => p.id === selectedPortId) ?? ETHERNET_PORTS[0],
    [selectedPortId]
  );

  const selectedRuntime: EthernetPortRuntime = portStates[selectedPortId];
  const isSelectedPortUp = selectedRuntime.status === 'up';
  const totalPackets = selectedRuntime.rxPackets + selectedRuntime.txPackets;

  const rxHistory = selectedRuntime.rxHistory;
  const txHistory = selectedRuntime.txHistory;

  const chartPeak = useMemo(() => {
    const maxSample = Math.max(...rxHistory, ...txHistory, 100);
    return Math.ceil(maxSample / 250) * 250;
  }, [rxHistory, txHistory]);

  const chartW = 420;
  const chartH = 128;
  const rxPoints = useMemo(
    () => buildPolylinePoints(rxHistory, chartPeak, chartW, chartH, 12, 14),
    [rxHistory, chartPeak]
  );
  const txPoints = useMemo(
    () => buildPolylinePoints(txHistory, chartPeak, chartW, chartH, 12, 14),
    [txHistory, chartPeak]
  );

  const rxAreaPoints = `0,${chartH - 14} ${rxPoints} ${chartW},${chartH - 14}`;

  const activeUpCount = useMemo(
    () => ETHERNET_PORTS.filter((p) => portStates[p.id].status === 'up').length,
    [portStates]
  );

  return (
    <div className="mt-4 space-y-4" aria-label="Ethernet Port Activity Monitor">
      {/* Control Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#2685FF]/30 bg-[#0B1728]/85 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-extrabold tracking-tight text-[#EAF4FF] sm:text-lg">
              Ethernet Port Activity Monitor
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#9BAFC4] sm:text-sm">
            Simulasi interface fisik switch/router ·{' '}
            <span className="font-mono font-semibold text-[#37DFFF]">SIMULATED TRAFFIC</span> ·{' '}
            <span className="font-mono tabular-nums">{activeUpCount}/5 Link Up</span>
            {topologyFocusLabel && (
              <>
                {' '}
                · Sorotan Topologi:{' '}
                <span className="font-semibold text-[#EAF4FF]">{topologyFocusLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={onToggleTraffic}
            disabled={!trafficRunning && activeUpCount === 0}
            className={`m3-btn inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 font-mono text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[40px] sm:flex-none ${
              trafficRunning
                ? 'border border-[#36D982]/60 bg-[#36D982]/15 text-[#36D982] hover:bg-[#36D982]/25'
                : 'bg-[#37DFFF] text-[#07111F] hover:brightness-110'
            }`}
          >
            {trafficRunning ? (
              <>
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop Traffic</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Traffic</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onResetMonitor}
            className="m3-btn inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3.5 py-2 font-mono text-xs font-semibold text-[#EAF4FF] hover:border-[#37DFFF] sm:min-h-[40px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Physical Switch / Router 5-Port Rack Chassis */}
      <div className="rounded-2xl border border-[#2685FF]/35 bg-[#07111F] p-3.5 sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#2685FF]/20 pb-2 font-mono text-[11px] text-[#9BAFC4]">
          <span>SWITCH / MIKROTIK LAB CHASSIS · ETHER1 – ETHER5</span>
          <span className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#36D982]" aria-hidden="true" />
              <span>LINK UP</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#9BAFC4]" aria-hidden="true" />
              <span>LINK DOWN</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full border border-[#475569] bg-[#0B1728]" aria-hidden="true" />
              <span>DISABLED</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#37DFFF]" aria-hidden="true" />
              <span>TRAFFIC ACTIVE</span>
            </span>
          </span>
        </div>

        {/* 5 Physical RJ45 Port Bays */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
          {ETHERNET_PORTS.map((spec) => {
            const runtime = portStates[spec.id];
            const isSelected = selectedPortId === spec.id;
            const isTopoLinked = highlightedPortIds.includes(spec.id);
            const isJourneyPulse = journeyActivePortIds.includes(spec.id);
            const isUp = runtime.status === 'up';
            const isDown = runtime.status === 'down';
            const isDisabled = runtime.status === 'disabled';
            const hasTraffic =
              isUp && (isJourneyPulse || (trafficRunning && (runtime.rxKbps > 0 || runtime.txKbps > 0)));

            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onSelectPort(spec.id)}
                aria-pressed={isSelected}
                aria-label={`${spec.id} ${spec.shortRole} (${formatStatusLabel(runtime.status)})`}
                className={`group relative flex min-w-0 flex-col items-center rounded-xl border p-2.5 text-left transition-all duration-150 sm:p-3 ${
                  isSelected
                    ? 'border-[#37DFFF] bg-[#0D223A] shadow-[0_0_20px_rgba(55,223,255,0.22)]'
                    : isTopoLinked || isJourneyPulse
                      ? 'border-[#37DFFF]/70 bg-[#0B1C30]'
                      : 'border-[#2685FF]/28 bg-[#0B1728] hover:border-[#37DFFF]/60'
                }`}
              >
                {/* Port Header + Dual Hardware LEDs */}
                <div className="flex w-full items-center justify-between gap-2">
                  <div>
                    <span className="block font-mono text-xs font-bold text-[#EAF4FF]">
                      {spec.id}
                    </span>
                    <span className="block font-mono text-[10px] font-semibold text-[#37DFFF]">
                      {spec.shortRole}
                    </span>
                  </div>

                  {/* Dual LEDs: LINK + ACT */}
                  <div className="flex items-center gap-1.5 rounded border border-[#2685FF]/25 bg-[#07111F] px-1.5 py-1">
                    <span
                      title={`Link: ${formatStatusLabel(runtime.status)}`}
                      className={`h-2 w-2 rounded-full ${
                        isUp
                          ? 'bg-[#36D982] shadow-[0_0_8px_#36D982]'
                          : isDown
                            ? 'bg-[#9BAFC4]'
                            : 'border border-[#475569] bg-[#0B1728]'
                      }`}
                    />
                    <span
                      title={hasTraffic ? 'Traffic Active' : 'No Traffic'}
                      className={`h-2 w-2 rounded-full ${
                        hasTraffic
                          ? `bg-[#37DFFF] shadow-[0_0_9px_#37DFFF] ${
                              shouldReduceMotion ? '' : 'animate-pulse'
                            }`
                          : 'bg-[#16263A]'
                      }`}
                    />
                  </div>
                </div>

                {/* Physical RJ45 Jack SVG */}
                <div className="my-2.5 flex w-full items-center justify-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 84 62"
                    className="h-14 w-20"
                    fill="none"
                  >
                    {/* Outer metallic RJ45 bezel */}
                    <rect
                      x="4"
                      y="4"
                      width="76"
                      height="54"
                      rx="6"
                      fill="#050C17"
                      stroke={isSelected ? '#37DFFF' : isUp ? '#2685FF' : '#334155'}
                      strokeOpacity={isSelected ? 0.95 : 0.6}
                      strokeWidth="1.8"
                    />
                    {/* Recessed RJ45 socket profile (clip notch at top) */}
                    <path
                      d="M 16 14 H 31 V 9 H 53 V 14 H 68 V 49 H 16 Z"
                      fill={isDisabled ? '#080F1B' : '#0B1728'}
                      stroke={isUp ? '#37DFFF' : '#475569'}
                      strokeOpacity={isUp ? 0.55 : 0.4}
                      strokeWidth="1.3"
                    />
                    {/* 8 Ethernet Contact Pins */}
                    {[22, 28, 34, 40, 46, 52, 58, 64].map((px) => (
                      <line
                        key={px}
                        x1={px}
                        y1="38"
                        x2={px}
                        y2="46"
                        stroke={isUp ? '#36D982' : isDown ? '#64748B' : '#1E293B'}
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    ))}
                    {/* Disabled slash / Link icon */}
                    {isDisabled && (
                      <line
                        x1="22"
                        y1="44"
                        x2="62"
                        y2="16"
                        stroke="#64748B"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    )}
                  </svg>
                </div>

                {/* Connected Device + Explicit Status */}
                <div className="w-full border-t border-[#2685FF]/15 pt-2 text-center">
                  <p className="truncate text-[11px] font-semibold text-[#EAF4FF]">
                    {spec.connectedDeviceLabel}
                  </p>
                  <p
                    className={`mt-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      isUp
                        ? 'text-[#36D982]'
                        : isDown
                          ? 'text-[#9BAFC4]'
                          : 'text-[#64748B]'
                    }`}
                  >
                    {formatStatusLabel(runtime.status)}
                    {isUp && (trafficRunning || isJourneyPulse)
                      ? ` · ${formatKbps(runtime.rxKbps + runtime.txKbps)}`
                      : ''}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Zone Bottom Section: Interactive Port Details + Live RX/TX Traffic Graph */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Interactive Port Details & Controls */}
        <div
          role="region"
          aria-label={`Detail interface ${selectedSpec.id}`}
          className="flex flex-col justify-between rounded-2xl border border-[#2685FF]/30 bg-[#0B1728]/90 p-4 text-[#EAF4FF] lg:col-span-6"
        >
          <div>
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#2685FF]/20 pb-3">
              <div>
                <p className="font-mono text-[11px] text-[#9BAFC4]">Interface Dipilih</p>
                <h4 className="mt-0.5 font-mono text-lg font-extrabold text-[#37DFFF]">
                  {selectedSpec.id}{' '}
                  <span className="text-sm font-bold text-[#EAF4FF]">
                    · {selectedSpec.shortRole}
                  </span>
                </h4>
              </div>

              <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold">
                {selectedRuntime.status === 'up' ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#36D982]" aria-hidden="true" />
                    <span className="text-[#36D982]">LINK UP</span>
                  </>
                ) : selectedRuntime.status === 'down' ? (
                  <>
                    <WifiOff className="h-4 w-4 text-[#9BAFC4]" aria-hidden="true" />
                    <span className="text-[#9BAFC4]">LINK DOWN</span>
                  </>
                ) : (
                  <>
                    <Ban className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    <span className="text-[#9BAFC4]">DISABLED</span>
                  </>
                )}
              </div>
            </div>

            <dl className="mt-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">Peran Port</dt>
                <dd className="font-semibold text-[#EAF4FF]">{selectedSpec.roleLabel}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">Perangkat Terhubung</dt>
                <dd className="font-semibold text-[#EAF4FF]">{selectedSpec.connectedDeviceLabel}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">IP / Segmen Topologi</dt>
                <dd className="font-mono font-semibold text-[#37DFFF] tabular-nums">
                  {selectedSpec.ipContext}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">Speed &amp; Duplex (Simulasi)</dt>
                <dd className="font-mono text-[#EAF4FF]">
                  {isSelectedPortUp
                    ? `${selectedSpec.simulatedSpeed} · ${selectedSpec.simulatedDuplex}`
                    : '— (No Link)'}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[#2685FF]/15 pt-2">
                <dt className="text-[#9BAFC4]">RX Traffic (Receive)</dt>
                <dd className="font-mono font-bold text-[#37DFFF] tabular-nums">
                  {formatKbps(selectedRuntime.rxKbps)}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">TX Traffic (Transmit)</dt>
                <dd className="font-mono font-bold text-[#2685FF] tabular-nums">
                  {formatKbps(selectedRuntime.txKbps)}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="text-[#9BAFC4]">Total Paket (Simulasi)</dt>
                <dd className="font-mono font-semibold text-[#EAF4FF] tabular-nums">
                  {totalPackets.toLocaleString('id-ID')} pkt (RX{' '}
                  {selectedRuntime.rxPackets.toLocaleString('id-ID')} / TX{' '}
                  {selectedRuntime.txPackets.toLocaleString('id-ID')})
                </dd>
              </div>
            </dl>
          </div>

          {/* Port State Controls */}
          <div className="mt-4 border-t border-[#2685FF]/20 pt-3">
            <p className="mb-2 font-mono text-[11px] text-[#9BAFC4]">
              Kontrol Status Port ({selectedSpec.id})
            </p>
            <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={() => onChangePortStatus(selectedSpec.id, 'up')}
                disabled={selectedRuntime.status === 'up'}
                className="m3-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#36D982]/50 bg-[#36D982]/12 px-3 py-1.5 font-mono text-xs font-semibold text-[#36D982] hover:bg-[#36D982]/20 disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[38px]"
              >
                <Power className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Aktifkan (Link Up)</span>
              </button>

              <button
                type="button"
                onClick={() => onChangePortStatus(selectedSpec.id, 'down')}
                disabled={selectedRuntime.status === 'down'}
                className="m3-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2685FF]/40 bg-[#07111F] px-3 py-1.5 font-mono text-xs font-semibold text-[#EAF4FF] hover:border-[#37DFFF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[38px]"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Link Down</span>
              </button>

              <button
                type="button"
                onClick={() => onChangePortStatus(selectedSpec.id, 'disabled')}
                disabled={selectedRuntime.status === 'disabled'}
                className="m3-btn inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#475569]/60 bg-[#07111F] px-3 py-1.5 font-mono text-xs font-semibold text-[#9BAFC4] hover:border-[#9BAFC4] hover:text-[#EAF4FF] disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-[38px]"
              >
                <Ban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Disable Port</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live RX/TX Traffic Graph + Quick Interface Summary */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#2685FF]/30 bg-[#07111F]/95 p-4 text-[#EAF4FF] lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#37DFFF]" aria-hidden="true" />
                <span className="text-sm font-bold text-[#EAF4FF]">
                  Grafik Traffic ({selectedSpec.id})
                </span>
              </div>
              <span className="font-mono text-[10px] font-semibold text-[#37DFFF]">
                SIMULATED TRAFFIC · Skala {formatKbps(chartPeak)}
              </span>
            </div>

            {/* Dual-Trace RX/TX SVG Chart */}
            <div className="relative mt-3 rounded-xl border border-[#2685FF]/20 bg-[#0B1728]/80 p-2.5">
              <svg
                role="img"
                aria-label={`Grafik RX dan TX simulasi untuk ${selectedSpec.id}`}
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-32 w-full"
                fill="none"
              >
                <defs>
                  <linearGradient id="eth-rx-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#37DFFF" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#37DFFF" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[12, 63, 114].map((gy) => (
                  <line
                    key={gy}
                    x1="0"
                    y1={gy}
                    x2={chartW}
                    y2={gy}
                    stroke="#2685FF"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                ))}

                {/* RX Area + Line */}
                <polygon points={rxAreaPoints} fill="url(#eth-rx-fill)" />
                <polyline
                  points={rxPoints}
                  stroke="#37DFFF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* TX Line */}
                <polyline
                  points={txPoints}
                  stroke="#2685FF"
                  strokeWidth="2"
                  strokeDasharray="5 3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              {!isSelectedPortUp && (
                <div className="mt-1 font-mono text-[10px] text-[#9BAFC4]">
                  Traffic dihentikan — port {selectedSpec.id} dalam status{' '}
                  {formatStatusLabel(selectedRuntime.status)}.
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#9BAFC4]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-[#37DFFF]">
                    <span className="inline-block h-0.5 w-3.5 bg-[#37DFFF]" aria-hidden="true" />
                    <span>RX ({formatKbps(selectedRuntime.rxKbps)})</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#2685FF]">
                    <span
                      className="inline-block h-0.5 w-3.5 border-b-2 border-dashed border-[#2685FF]"
                      aria-hidden="true"
                    />
                    <span>TX ({formatKbps(selectedRuntime.txKbps)})</span>
                  </span>
                </div>
                <span className="tabular-nums">{HISTORY_LENGTH} sampel terakhir</span>
              </div>
            </div>
          </div>

          {/* Compact All-Ports Interface Summary: stacked cards on narrow mobile, table on sm+ */}
          <div className="mt-3 space-y-2 sm:hidden">
            {ETHERNET_PORTS.map((spec) => {
              const st = portStates[spec.id];
              const isRowSelected = spec.id === selectedPortId;
              return (
                <button
                  key={`card-${spec.id}`}
                  type="button"
                  onClick={() => onSelectPort(spec.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                    isRowSelected
                      ? 'border-[#37DFFF]/70 bg-[#0D253F]/80'
                      : 'border-[#2685FF]/20 bg-[#0B1728]/70 hover:border-[#37DFFF]/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[#EAF4FF]">
                      {spec.id}{' '}
                      <span className="font-normal text-[#9BAFC4]">({spec.shortRole})</span>
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${
                        st.status === 'up'
                          ? 'text-[#36D982]'
                          : st.status === 'down'
                            ? 'text-[#9BAFC4]'
                            : 'text-[#64748B]'
                      }`}
                    >
                      {formatStatusLabel(st.status)} · {(st.rxPackets + st.txPackets).toLocaleString('id-ID')} pkt
                    </p>
                  </div>
                  <div className="shrink-0 text-right tabular-nums text-[10px]">
                    <p className="text-[#37DFFF]">RX {formatKbps(st.rxKbps)}</p>
                    <p className="text-[#2685FF]">TX {formatKbps(st.txKbps)}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-[#2685FF]/20 text-[10px] text-[#9BAFC4]">
                  <th className="py-1.5 pr-2 font-semibold">Interface</th>
                  <th className="py-1.5 pr-2 font-semibold">Status</th>
                  <th className="py-1.5 pr-2 text-right font-semibold">RX</th>
                  <th className="py-1.5 pr-2 text-right font-semibold">TX</th>
                  <th className="py-1.5 text-right font-semibold">Paket</th>
                </tr>
              </thead>
              <tbody>
                {ETHERNET_PORTS.map((spec) => {
                  const st = portStates[spec.id];
                  const isRowSelected = spec.id === selectedPortId;
                  return (
                    <tr
                      key={`row-${spec.id}`}
                      onClick={() => onSelectPort(spec.id)}
                      className={`cursor-pointer border-b border-[#2685FF]/10 transition-colors ${
                        isRowSelected ? 'bg-[#0D253F]/75' : 'hover:bg-[#0B1728]'
                      }`}
                    >
                      <td className="py-1.5 pr-2 font-bold text-[#EAF4FF]">
                        {spec.id}{' '}
                        <span className="font-normal text-[#9BAFC4]">({spec.shortRole})</span>
                      </td>
                      <td
                        className={`py-1.5 pr-2 font-semibold ${
                          st.status === 'up'
                            ? 'text-[#36D982]'
                            : st.status === 'down'
                              ? 'text-[#9BAFC4]'
                              : 'text-[#64748B]'
                        }`}
                      >
                        {formatStatusLabel(st.status)}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-[#37DFFF] tabular-nums">
                        {formatKbps(st.rxKbps)}
                      </td>
                      <td className="py-1.5 pr-2 text-right text-[#2685FF] tabular-nums">
                        {formatKbps(st.txKbps)}
                      </td>
                      <td className="py-1.5 text-right text-[#EAF4FF] tabular-nums">
                        {(st.rxPackets + st.txPackets).toLocaleString('id-ID')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="mt-3 border-t border-[#2685FF]/15 pt-2 text-[11px] text-[#9BAFC4]">
            Catatan: Seluruh metrik kecepatan, duplex, dan counter RX/TX merupakan{' '}
            <strong className="text-[#EAF4FF]">SIMULATED TRAFFIC</strong> untuk edukasi TKJ, bukan
            pembacaan interface router atau switch fisik.
          </p>
        </div>
      </div>
    </div>
  );
};
