import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { initWebSocket } from './initWebSocket';
import { websocketClient } from './websocket';
import { useRegisterStore } from '../stores/useRegisterStore';
import { apiDataObjects } from '../config/data';

class SilentSocket {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  readyState = 0;
  close() {}
  send() {}
}

beforeAll(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', { location: { protocol: 'http:', host: 'localhost' } });
  vi.stubGlobal('WebSocket', SilentSocket);
  await useRegisterStore.getState().initialize();
  initWebSocket();
});

afterAll(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const { id, key } = apiDataObjects[0];
const value = () => useRegisterStore.getState().registerValues.get(id)?.value;

// The server leaves a dropped key out of its snapshot, so the value kept from the last
// visit must not survive a new subscription.
test('subscribing again forgets the value kept from before', () => {
  const release = websocketClient.subscribe([key]);
  useRegisterStore.getState().applyWsValues({ [key]: { value: 5 } });
  release();
  websocketClient.subscribe([key]);
  expect(value()).toBeNull();
});

test('a second subscriber keeps the live value', () => {
  useRegisterStore.getState().applyWsValues({ [key]: { value: 7 } });
  websocketClient.subscribe([key])();
  websocketClient.subscribe([key]);
  expect(value()).toBe(7);
});
