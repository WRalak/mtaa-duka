import type { Server as HttpServer } from 'node:http';
import { createAdapter } from '@socket.io/redis-adapter';
import type { Redis } from 'ioredis';
import { Server } from 'socket.io';
import type { Env } from '../config/env';
import type { Logger } from '../common/logging/logger';
import { verifyAccessToken } from '../common/security/authenticate';

/**
 * Socket.IO for high-frequency rider location (decision in 01 plan §1.3). Phase 0: authenticated handshake only.
 * Namespaces `/rider` (location in), `/track` (customer order room) and `/ops` (staff live map) are added in slice E.
 * Order status uses Supabase Realtime, not this server.
 */
export function attachRealtime(server: HttpServer, deps: { env: Env; logger: Logger; redis?: Redis; redisSubscriber?: Redis }) {
  const io = new Server(server, { path: '/realtime', serveClient: false, cors: { origin: deps.env.CORS_ORIGINS ? deps.env.CORS_ORIGINS.split(',') : false } });
  if (deps.redis && deps.redisSubscriber) io.adapter(createAdapter(deps.redis, deps.redisSubscriber));
  io.use(async (socket, next) => {
    const token = (socket.handshake.auth as { token?: string } | undefined)?.token;
    const auth = token ? await verifyAccessToken(deps.env, token) : null;
    if (!auth) return next(new Error('UNAUTHENTICATED'));
    socket.data.auth = auth;
    next();
  });
  io.on('connection', (socket) => deps.logger.debug({ userId: socket.data.auth?.userId }, 'realtime connected'));
  return io;
}
