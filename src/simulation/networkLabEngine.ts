import {
  NetworkLabDevice,
  NetworkLabLink,
  NetworkLabState,
  RouterInterface,
} from './networkLabModel';

export type NetworkLabValidationIssueCode =
  | 'device-not-found'
  | 'device-offline'
  | 'interface-invalid'
  | 'interface-inactive'
  | 'gateway-invalid'
  | 'gateway-mismatch'
  | 'dns-invalid'
  | 'prefix-invalid'
  | 'link-not-found'
  | 'link-down'
  | 'route-not-found'
  | 'router-interface-not-found';

export interface NetworkLabValidationIssue {
  code: NetworkLabValidationIssueCode;
  message: string;
  deviceId?: string;
}

export type PingResultStatus = 'reachable' | 'unreachable' | 'network-error';

export interface PingResult {
  status: PingResultStatus;
  sourceDeviceId: string;
  destinationDeviceId: string;
  path: string[];
  latencyMs: number | null;
  message: string;
  issues: NetworkLabValidationIssue[];
}

interface GraphEdge {
  targetId: string;
  link: NetworkLabLink;
}

function parseIpv4(address: string): number[] | null {
  const parts = address.split('.');
  if (parts.length !== 4) return null;

  const octets = parts.map((part) => {
    if (!/^\d{1,3}$/.test(part) || (part.length > 1 && part.startsWith('0'))) {
      return Number.NaN;
    }
    return Number(part);
  });

  if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return null;
  }
  return octets;
}

export function isValidIpv4(address: string): boolean {
  return parseIpv4(address) !== null;
}

export function isValidPrefixLength(prefixLength: number): boolean {
  return Number.isInteger(prefixLength) && prefixLength >= 0 && prefixLength <= 32;
}

function ipv4ToUnsigned(address: string): number | null {
  const octets = parseIpv4(address);
  if (!octets) return null;
  return (
    (((octets[0] << 24) >>> 0) +
      (octets[1] << 16) +
      (octets[2] << 8) +
      octets[3]) >>> 0
  );
}

export function isInSubnet(address: string, networkAddress: string, prefixLength: number): boolean {
  if (!isValidPrefixLength(prefixLength)) return false;
  const addressValue = ipv4ToUnsigned(address);
  const networkValue = ipv4ToUnsigned(networkAddress);
  if (addressValue === null || networkValue === null) return false;

  const mask = prefixLength === 0 ? 0 : (0xffffffff << (32 - prefixLength)) >>> 0;
  return (addressValue & mask) === (networkValue & mask);
}

function getHostInterface(device: NetworkLabDevice) {
  if (device.type === 'client' || device.type === 'server') {
    return device.interface;
  }
  return null;
}

function getRouterInterfaceForLink(
  device: NetworkLabDevice,
  linkId: string
): RouterInterface | null {
  if (device.type !== 'router') return null;
  return device.interfaces.find((interfaceSpec) => interfaceSpec.linkId === linkId) ?? null;
}

function getSwitchPortForLink(device: NetworkLabDevice, linkId: string) {
  if (device.type !== 'switch') return null;
  return device.ports.find((port) => port.linkId === linkId) ?? null;
}

function getDevice(state: NetworkLabState, deviceId: string): NetworkLabDevice | null {
  return state.devices.find((device) => device.id === deviceId) ?? null;
}

function buildAdjacency(state: NetworkLabState): Map<string, GraphEdge[]> {
  const adjacency = new Map<string, GraphEdge[]>();
  for (const device of state.devices) {
    adjacency.set(device.id, []);
  }

  for (const link of state.links) {
    if (!adjacency.has(link.sourceId) || !adjacency.has(link.targetId)) continue;
    adjacency.get(link.sourceId)?.push({ targetId: link.targetId, link });
    adjacency.get(link.targetId)?.push({ targetId: link.sourceId, link });
  }
  return adjacency;
}

function findShortestPath(
  state: NetworkLabState,
  sourceId: string,
  destinationId: string
): { deviceIds: string[]; links: NetworkLabLink[] } | null {
  const adjacency = buildAdjacency(state);
  const queue: Array<{ deviceId: string; deviceIds: string[]; links: NetworkLabLink[] }> = [
    { deviceId: sourceId, deviceIds: [sourceId], links: [] },
  ];
  const visited = new Set([sourceId]);

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;

    if (current.deviceId === destinationId) {
      return { deviceIds: current.deviceIds, links: current.links };
    }

    for (const edge of adjacency.get(current.deviceId) ?? []) {
      if (visited.has(edge.targetId)) continue;
      visited.add(edge.targetId);
      queue.push({
        deviceId: edge.targetId,
        deviceIds: [...current.deviceIds, edge.targetId],
        links: [...current.links, edge.link],
      });
    }
  }

  return null;
}

function validateHostDevice(
  device: NetworkLabDevice,
  issues: NetworkLabValidationIssue[]
): void {
  const hostInterface = getHostInterface(device);
  if (!hostInterface) return;

  if (!isValidIpv4(hostInterface.ipAddress)) {
    issues.push({
      code: 'interface-invalid',
      deviceId: device.id,
      message: `${device.name} memiliki alamat IP yang tidak valid.`,
    });
  }
  if (!isValidPrefixLength(hostInterface.prefixLength)) {
    issues.push({
      code: 'prefix-invalid',
      deviceId: device.id,
      message: `${device.name} memiliki prefix subnet yang tidak valid.`,
    });
  }
  if (hostInterface.status !== 'up') {
    issues.push({
      code: 'interface-inactive',
      deviceId: device.id,
      message: `Interface ${hostInterface.name} pada ${device.name} tidak aktif.`,
    });
  }
  if (!isValidIpv4(hostInterface.gateway)) {
    issues.push({
      code: 'gateway-invalid',
      deviceId: device.id,
      message: `${device.name} memiliki default gateway yang tidak valid.`,
    });
  } else if (
    isValidIpv4(hostInterface.ipAddress) &&
    isValidPrefixLength(hostInterface.prefixLength) &&
    !isInSubnet(hostInterface.gateway, hostInterface.ipAddress, hostInterface.prefixLength)
  ) {
    issues.push({
      code: 'gateway-mismatch',
      deviceId: device.id,
      message: `Gateway ${hostInterface.gateway} tidak berada dalam subnet ${device.name}.`,
    });
  }
  if (!isValidIpv4(hostInterface.dns)) {
    issues.push({
      code: 'dns-invalid',
      deviceId: device.id,
      message: `${device.name} memiliki alamat DNS yang tidak valid.`,
    });
  }
}

function validateRouterDevice(
  device: NetworkLabDevice,
  issues: NetworkLabValidationIssue[]
): void {
  if (device.type !== 'router') return;

  for (const interfaceSpec of device.interfaces) {
    if (!isValidIpv4(interfaceSpec.ipAddress)) {
      issues.push({
        code: 'interface-invalid',
        deviceId: device.id,
        message: `${interfaceSpec.name} pada ${device.name} memiliki alamat IP yang tidak valid.`,
      });
    }
    if (!isValidPrefixLength(interfaceSpec.prefixLength)) {
      issues.push({
        code: 'prefix-invalid',
        deviceId: device.id,
        message: `${interfaceSpec.name} pada ${device.name} memiliki prefix yang tidak valid.`,
      });
    }
  }
}

export function validateNetworkLabState(state: NetworkLabState): NetworkLabValidationIssue[] {
  const issues: NetworkLabValidationIssue[] = [];

  for (const device of state.devices) {
    if (device.status === 'offline') {
      issues.push({
        code: 'device-offline',
        deviceId: device.id,
        message: `${device.name} sedang offline.`,
      });
    }
    validateHostDevice(device, issues);
    validateRouterDevice(device, issues);
  }

  return issues;
}

function isLinkActiveForDevice(device: NetworkLabDevice, link: NetworkLabLink): boolean {
  if (device.type === 'client' || device.type === 'server') {
    return (
      device.interface.status === 'up' &&
      device.interface.linkId === link.id
    );
  }
  if (device.type === 'router') {
    return (
      device.interfaces.find((interfaceSpec) => interfaceSpec.linkId === link.id)?.status === 'up'
    );
  }
  return (
    device.ports.find((port) => port.linkId === link.id)?.status === 'up'
  );
}

function getRouterInterfaceOnSubnet(
  router: NetworkLabDevice,
  address: string,
  prefixLength: number
): RouterInterface | null {
  if (router.type !== 'router') return null;
  return (
    router.interfaces.find(
      (interfaceSpec) =>
        interfaceSpec.status === 'up' &&
        isInSubnet(address, interfaceSpec.ipAddress, interfaceSpec.prefixLength) &&
        interfaceSpec.prefixLength === prefixLength
    ) ?? null
  );
}

function createNetworkError(
  sourceId: string,
  destinationId: string,
  issues: NetworkLabValidationIssue[],
  path: string[] = []
): PingResult {
  return {
    status: 'network-error',
    sourceDeviceId: sourceId,
    destinationDeviceId: destinationId,
    path,
    latencyMs: null,
    message: issues[0]?.message ?? 'Konfigurasi jaringan tidak valid.',
    issues,
  };
}

export function runPing(
  state: NetworkLabState,
  sourceId: string,
  destinationId: string
): PingResult {
  const source = getDevice(state, sourceId);
  const destination = getDevice(state, destinationId);

  if (!source || !destination) {
    return createNetworkError(sourceId, destinationId, [
      {
        code: 'device-not-found',
        message: 'Perangkat sumber atau tujuan tidak ditemukan.',
      },
    ]);
  }

  if (sourceId === destinationId) {
    return createNetworkError(sourceId, destinationId, [
      {
        code: 'link-not-found',
        deviceId: sourceId,
        message: 'Ping ke perangkat yang sama tidak dapat digunakan sebagai uji konektivitas.',
      },
    ]);
  }

  const sourceInterface = getHostInterface(source);
  const destinationInterface = getHostInterface(destination);
  if (!sourceInterface || !destinationInterface) {
    return createNetworkError(sourceId, destinationId, [
      {
        code: 'interface-invalid',
        message: 'Ping hanya dapat dijalankan dari dan ke perangkat host (PC atau Server).',
      },
    ]);
  }

  const route = findShortestPath(state, sourceId, destinationId);
  if (!route) {
    return {
      status: 'unreachable',
      sourceDeviceId: sourceId,
      destinationDeviceId: destinationId,
      path: [],
      latencyMs: null,
      message: 'Destination unreachable: tidak ada jalur fisik antar perangkat.',
      issues: [
        {
          code: 'route-not-found',
          message: 'Tidak ada jalur koneksi aktif antar perangkat.',
        },
      ],
    };
  }

  const routeDeviceIds = new Set(route.deviceIds);
  const configIssues = validateNetworkLabState(state).filter(
    (issue) => issue.deviceId === undefined || routeDeviceIds.has(issue.deviceId)
  );
  if (configIssues.length > 0) {
    return createNetworkError(sourceId, destinationId, configIssues, route.deviceIds);
  }

  const inactiveLink = route.links.find((link) => link.status !== 'up');
  if (inactiveLink) {
    return {
      status: 'unreachable',
      sourceDeviceId: sourceId,
      destinationDeviceId: destinationId,
      path: route.deviceIds,
      latencyMs: null,
      message: `Destination unreachable: koneksi ${inactiveLink.id} sedang down.`,
      issues: [
        {
          code: 'link-down',
          message: `Koneksi ${inactiveLink.id} tidak aktif.`,
        },
      ],
    };
  }

  for (let index = 0; index < route.links.length; index += 1) {
    const link = route.links[index];
    const sourceNode = getDevice(state, route.deviceIds[index]);
    const targetNode = getDevice(state, route.deviceIds[index + 1]);
    if (
      !sourceNode ||
      !targetNode ||
      !isLinkActiveForDevice(sourceNode, link) ||
      !isLinkActiveForDevice(targetNode, link)
    ) {
      return {
        status: 'unreachable',
        sourceDeviceId: sourceId,
        destinationDeviceId: destinationId,
        path: route.deviceIds,
        latencyMs: null,
        message: 'Destination unreachable: interface pada salah satu perangkat tidak aktif.',
        issues: [
          {
            code: 'interface-inactive',
            message: 'Salah satu interface pada jalur tidak aktif.',
          },
        ],
      };
    }
  }

  const sourceAndDestinationShareSubnet =
    sourceInterface.prefixLength === destinationInterface.prefixLength &&
    isInSubnet(
      destinationInterface.ipAddress,
      sourceInterface.ipAddress,
      sourceInterface.prefixLength
    );

  if (!sourceAndDestinationShareSubnet) {
    const routerIds = route.deviceIds.filter(
      (deviceId) => getDevice(state, deviceId)?.type === 'router'
    );
    if (routerIds.length === 0) {
      return createNetworkError(
        sourceId,
        destinationId,
        [
          {
            code: 'route-not-found',
            message: 'Komunikasi antar-subnet memerlukan router.',
          },
        ],
        route.deviceIds
      );
    }

    const sourceGateway = sourceInterface.gateway;
    const destinationGateway = destinationInterface.gateway;
    const sourceRouter = routerIds
      .map((routerId) => getDevice(state, routerId))
      .find(
        (router) =>
          router !== null &&
          getRouterInterfaceOnSubnet(
            router,
            sourceInterface.ipAddress,
            sourceInterface.prefixLength
          )?.ipAddress === sourceGateway
      );
    const destinationRouter = routerIds
      .map((routerId) => getDevice(state, routerId))
      .find(
        (router) =>
          router !== null &&
          getRouterInterfaceOnSubnet(
            router,
            destinationInterface.ipAddress,
            destinationInterface.prefixLength
          )?.ipAddress === destinationGateway
      );

    if (!sourceRouter || !destinationRouter) {
      return createNetworkError(
        sourceId,
        destinationId,
        [
          {
            code: 'router-interface-not-found',
            message:
              'Gateway host tidak cocok dengan interface router aktif pada subnet masing-masing.',
          },
        ],
        route.deviceIds
      );
    }

    if (sourceRouter.id !== destinationRouter.id) {
      return createNetworkError(
        sourceId,
        destinationId,
        [
          {
            code: 'route-not-found',
            message: 'Router sumber dan tujuan belum terhubung oleh rute internal.',
          },
        ],
        route.deviceIds
      );
    }
  }

  return {
    status: 'reachable',
    sourceDeviceId: sourceId,
    destinationDeviceId: destinationId,
    path: route.deviceIds,
    latencyMs: route.links.length + 1,
    message: `Destination reachable melalui ${route.deviceIds.join(' → ')}.`,
    issues: [],
  };
}
