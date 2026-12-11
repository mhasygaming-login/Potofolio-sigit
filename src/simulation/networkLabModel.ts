export type NetworkLabDeviceType = 'router' | 'switch' | 'client' | 'server';
export type NetworkLabDeviceStatus = 'online' | 'offline';
export type NetworkLabLinkStatus = 'up' | 'down';
export type NetworkLabInterfaceStatus = 'up' | 'down' | 'disabled';

export interface NetworkLabPosition {
  x: number;
  y: number;
}

interface NetworkLabDeviceBase {
  id: string;
  name: string;
  status: NetworkLabDeviceStatus;
  position: NetworkLabPosition;
}

export interface HostInterface {
  id: string;
  name: string;
  ipAddress: string;
  prefixLength: number;
  gateway: string;
  dns: string;
  status: NetworkLabInterfaceStatus;
  linkId: string | null;
}

export interface RouterInterface {
  id: string;
  name: string;
  ipAddress: string;
  prefixLength: number;
  status: NetworkLabInterfaceStatus;
  linkId: string | null;
}

export interface SwitchPort {
  id: string;
  name: string;
  status: NetworkLabInterfaceStatus;
  linkId: string | null;
}

export interface ClientDevice extends NetworkLabDeviceBase {
  type: 'client';
  interface: HostInterface;
}

export interface ServerDevice extends NetworkLabDeviceBase {
  type: 'server';
  interface: HostInterface;
}

export interface RouterDevice extends NetworkLabDeviceBase {
  type: 'router';
  interfaces: RouterInterface[];
}

export interface SwitchDevice extends NetworkLabDeviceBase {
  type: 'switch';
  ports: SwitchPort[];
}

export type NetworkLabDevice =
  | ClientDevice
  | ServerDevice
  | RouterDevice
  | SwitchDevice;

export interface NetworkLabLink {
  id: string;
  sourceId: string;
  targetId: string;
  status: NetworkLabLinkStatus;
}

export interface NetworkLabState {
  devices: NetworkLabDevice[];
  links: NetworkLabLink[];
}

export function createInitialNetworkLabState(): NetworkLabState {
  return {
    devices: [
      {
        id: 'client-1',
        name: 'PC-Client',
        type: 'client',
        status: 'online',
        position: { x: 120, y: 220 },
        interface: {
          id: 'client-1-eth0',
          name: 'Ethernet 0',
          ipAddress: '192.168.10.24',
          prefixLength: 24,
          gateway: '192.168.10.1',
          dns: '10.20.30.10',
          status: 'up',
          linkId: 'link-client-switch',
        },
      },
      {
        id: 'switch-1',
        name: 'Switch-1',
        type: 'switch',
        status: 'online',
        position: { x: 320, y: 220 },
        ports: [
          {
            id: 'switch-1-port-1',
            name: 'Ether1',
            status: 'up',
            linkId: 'link-client-switch',
          },
          {
            id: 'switch-1-port-2',
            name: 'Ether2',
            status: 'up',
            linkId: 'link-switch-router',
          },
          {
            id: 'switch-1-port-3',
            name: 'Ether3',
            status: 'up',
            linkId: null,
          },
          {
            id: 'switch-1-port-4',
            name: 'Ether4',
            status: 'up',
            linkId: null,
          },
        ],
      },
      {
        id: 'router-1',
        name: 'Router-1',
        type: 'router',
        status: 'online',
        position: { x: 520, y: 220 },
        interfaces: [
          {
            id: 'router-1-lan',
            name: 'Ether1 - LAN',
            ipAddress: '192.168.10.1',
            prefixLength: 24,
            status: 'up',
            linkId: 'link-switch-router',
          },
          {
            id: 'router-1-server',
            name: 'Ether2 - Server',
            ipAddress: '10.20.30.1',
            prefixLength: 24,
            status: 'up',
            linkId: 'link-router-server',
          },
        ],
      },
      {
        id: 'server-1',
        name: 'Server-1',
        type: 'server',
        status: 'online',
        position: { x: 720, y: 220 },
        interface: {
          id: 'server-1-eth0',
          name: 'Ethernet 0',
          ipAddress: '10.20.30.10',
          prefixLength: 24,
          gateway: '10.20.30.1',
          dns: '10.20.30.10',
          status: 'up',
          linkId: 'link-router-server',
        },
      },
    ],
    links: [
      {
        id: 'link-client-switch',
        sourceId: 'client-1',
        targetId: 'switch-1',
        status: 'up',
      },
      {
        id: 'link-switch-router',
        sourceId: 'switch-1',
        targetId: 'router-1',
        status: 'up',
      },
      {
        id: 'link-router-server',
        sourceId: 'router-1',
        targetId: 'server-1',
        status: 'up',
      },
    ],
  };
}
