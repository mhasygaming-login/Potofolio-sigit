import { NetworkDeviceId } from './portfolioData';

export type EthernetPortId = 'ether1' | 'ether2' | 'ether3' | 'ether4' | 'ether5';

export type PortLinkStatus = 'up' | 'down' | 'disabled';

export type TopologyLinkId =
  | 'wan-router'
  | 'router-switch'
  | 'switch-client'
  | 'switch-server'
  | 'switch-ap';

export interface EthernetPortSpec {
  id: EthernetPortId;
  shortRole: string;
  roleLabel: string;
  connectedDeviceLabel: string;
  linkedDeviceIds: NetworkDeviceId[];
  linkedTopologyLinkId: TopologyLinkId;
  ipContext: string;
  vlanNote: string;
  simulatedSpeed: string;
  simulatedDuplex: string;
  baseRxKbps: number;
  baseTxKbps: number;
}

export interface EthernetPortRuntime {
  id: EthernetPortId;
  status: PortLinkStatus;
  rxKbps: number;
  txKbps: number;
  rxPackets: number;
  txPackets: number;
  rxHistory: number[];
  txHistory: number[];
}

export const HISTORY_LENGTH = 20;

export const ETHERNET_PORTS: EthernetPortSpec[] = [
  {
    id: 'ether1',
    shortRole: 'WAN',
    roleLabel: 'WAN Uplink (Internet)',
    connectedDeviceLabel: 'Internet / ISP',
    linkedDeviceIds: ['internet'],
    linkedTopologyLinkId: 'wan-router',
    ipContext: 'WAN Uplink → Gateway 192.168.10.1',
    vlanNote: 'Upstream NAT External',
    simulatedSpeed: '1 Gbps',
    simulatedDuplex: 'Full Duplex',
    baseRxKbps: 1420,
    baseTxKbps: 640,
  },
  {
    id: 'ether2',
    shortRole: 'LAN',
    roleLabel: 'LAN Trunk (Router ↔ Switch)',
    connectedDeviceLabel: 'Router MikroTik / Switch',
    linkedDeviceIds: ['router', 'switch'],
    linkedTopologyLinkId: 'router-switch',
    ipContext: '192.168.10.1 (Gateway L3)',
    vlanNote: 'VLAN 10 · Distribution',
    simulatedSpeed: '1 Gbps',
    simulatedDuplex: 'Full Duplex',
    baseRxKbps: 1180,
    baseTxKbps: 920,
  },
  {
    id: 'ether3',
    shortRole: 'LAN',
    roleLabel: 'LAN Access (Client Workstation)',
    connectedDeviceLabel: 'Client',
    linkedDeviceIds: ['client'],
    linkedTopologyLinkId: 'switch-client',
    ipContext: '192.168.10.24',
    vlanNote: 'VLAN 10 · Access',
    simulatedSpeed: '1 Gbps',
    simulatedDuplex: 'Full Duplex',
    baseRxKbps: 540,
    baseTxKbps: 310,
  },
  {
    id: 'ether4',
    shortRole: 'SERVER',
    roleLabel: 'Server Host (Linux Debian 12)',
    connectedDeviceLabel: 'Server',
    linkedDeviceIds: ['server'],
    linkedTopologyLinkId: 'switch-server',
    ipContext: '10.20.30.10',
    vlanNote: 'Routed Server Segment',
    simulatedSpeed: '1 Gbps',
    simulatedDuplex: 'Full Duplex',
    baseRxKbps: 860,
    baseTxKbps: 1290,
  },
  {
    id: 'ether5',
    shortRole: 'ACCESS POINT',
    roleLabel: 'Wireless Access Point (WLAN)',
    connectedDeviceLabel: 'Access Point',
    linkedDeviceIds: ['ap'],
    linkedTopologyLinkId: 'switch-ap',
    ipContext: 'Bridge LAN (Gateway 192.168.10.1)',
    vlanNote: 'VLAN 10 · Access',
    simulatedSpeed: '1 Gbps',
    simulatedDuplex: 'Full Duplex',
    baseRxKbps: 410,
    baseTxKbps: 280,
  },
];

export function createInitialPortStates(): Record<EthernetPortId, EthernetPortRuntime> {
  const initial = {} as Record<EthernetPortId, EthernetPortRuntime>;
  for (const spec of ETHERNET_PORTS) {
    initial[spec.id] = {
      id: spec.id,
      status: 'up',
      rxKbps: 0,
      txKbps: 0,
      rxPackets: 0,
      txPackets: 0,
      rxHistory: Array.from({ length: HISTORY_LENGTH }, () => 0),
      txHistory: Array.from({ length: HISTORY_LENGTH }, () => 0),
    };
  }
  return initial;
}

export function getPortIdsForDevice(deviceId: NetworkDeviceId | null): EthernetPortId[] {
  if (!deviceId) return [];
  if (deviceId === 'switch') {
    return ['ether2', 'ether3', 'ether4', 'ether5'];
  }
  if (deviceId === 'router') {
    return ['ether1', 'ether2'];
  }
  return ETHERNET_PORTS.filter((p) => p.linkedDeviceIds.includes(deviceId)).map((p) => p.id);
}

export function getPortForTopologyLink(linkId: TopologyLinkId): EthernetPortId {
  const match = ETHERNET_PORTS.find((p) => p.linkedTopologyLinkId === linkId);
  return match ? match.id : 'ether2';
}
