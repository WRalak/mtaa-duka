import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as connect } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { attachRealtime } from '../src/realtime';
import { captureLogger, testEnv, token } from './helpers';

let server: Server;
let url: string;
beforeAll(async () => {
  server = createServer();
  attachRealtime(server, { env: testEnv(), logger: captureLogger().logger });
  await new Promise<void>((r) => server.listen(0, r));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

const attempt = (auth: Record<string, string>) =>
  new Promise<'connected' | string>((resolve) => {
    const s = connect(url, { path: '/realtime', auth, transports: ['websocket'], reconnection: false });
    s.on('connect', () => { s.close(); resolve('connected'); });
    s.on('connect_error', (e) => { s.close(); resolve(e.message); });
  });

describe('realtime handshake', () => {
  it('rejects connections without a valid Supabase token', async () => {
    expect(await attempt({})).toBe('UNAUTHENTICATED');
    expect(await attempt({ token: 'not-a-jwt' })).toBe('UNAUTHENTICATED');
  });
  it('accepts a valid token', async () => {
    expect(await attempt({ token: await token() })).toBe('connected');
  });
});
