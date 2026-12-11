import assert from 'node:assert/strict';
import test from 'node:test';
import { runPing, validateNetworkLabState } from './networkLabEngine';
import { createInitialNetworkLabState } from './networkLabModel';

function cloneInitialState() {
  return structuredClone(createInitialNetworkLabState());
}

test('ping reaches a host on a different subnet through an active router', () => {
  const result = runPing(cloneInitialState(), 'client-1', 'server-1');

  assert.equal(result.status, 'reachable');
  assert.deepEqual(result.path, ['client-1', 'switch-1', 'router-1', 'server-1']);
});

test('ping reports a network error when the source IP is invalid', () => {
  const state = cloneInitialState();
  const client = state.devices.find((device) => device.id === 'client-1');
  assert.ok(client && client.type === 'client');
  client.interface.ipAddress = '999.1.1.1';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'network-error');
  assert.equal(result.issues[0]?.code, 'interface-invalid');
});

test('ping reports a network error when a cross-subnet gateway is missing', () => {
  const state = cloneInitialState();
  const client = state.devices.find((device) => device.id === 'client-1');
  assert.ok(client && client.type === 'client');
  client.interface.gateway = '';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'network-error');
  assert.equal(result.issues[0]?.code, 'gateway-invalid');
});

test('ping reports a network error when the gateway is outside the host subnet', () => {
  const state = cloneInitialState();
  const client = state.devices.find((device) => device.id === 'client-1');
  assert.ok(client && client.type === 'client');
  client.interface.gateway = '10.20.30.1';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'network-error');
  assert.equal(result.issues[0]?.code, 'gateway-mismatch');
});

test('ping reports unreachable when a link is down', () => {
  const state = cloneInitialState();
  const link = state.links.find((item) => item.id === 'link-switch-router');
  assert.ok(link);
  link.status = 'down';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'unreachable');
  assert.equal(result.issues[0]?.code, 'link-down');
});

test('ping reports unreachable when no path exists', () => {
  const state = cloneInitialState();
  state.links = state.links.filter((link) => link.id !== 'link-router-server');

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'unreachable');
  assert.equal(result.issues[0]?.code, 'route-not-found');
});

test('ping reaches hosts on the same subnet without requiring routing', () => {
  const state = cloneInitialState();
  const server = state.devices.find((device) => device.id === 'server-1');
  assert.ok(server && server.type === 'server');
  server.interface.ipAddress = '192.168.10.30';
  server.interface.gateway = '192.168.10.1';
  server.interface.linkId = 'link-switch-server';
  state.links = [
    {
      id: 'link-client-switch',
      sourceId: 'client-1',
      targetId: 'switch-1',
      status: 'up',
    },
    {
      id: 'link-switch-server',
      sourceId: 'switch-1',
      targetId: 'server-1',
      status: 'up',
    },
  ];
  const switchDevice = state.devices.find((device) => device.id === 'switch-1');
  assert.ok(switchDevice && switchDevice.type === 'switch');
  switchDevice.ports[2].linkId = 'link-switch-server';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'reachable');
  assert.deepEqual(result.path, ['client-1', 'switch-1', 'server-1']);
});

test('ping reports a network error when a router interface on the path is invalid', () => {
  const state = cloneInitialState();
  const router = state.devices.find((device) => device.id === 'router-1');
  assert.ok(router && router.type === 'router');
  router.interfaces[0].ipAddress = 'not-an-ip';

  const result = runPing(state, 'client-1', 'server-1');

  assert.equal(result.status, 'network-error');
  assert.equal(result.issues[0]?.code, 'interface-invalid');
});

test('initial lab state passes structural validation', () => {
  assert.deepEqual(validateNetworkLabState(cloneInitialState()), []);
});
