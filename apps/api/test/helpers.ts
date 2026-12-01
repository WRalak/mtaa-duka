import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';
import { createAuthUser, resetTestDatabase, testDatabaseUrl } from '@mtaani/supabase/testing';
import { SignJWT } from 'jose';
import { createApp } from '../src/app';
import { loadEnv } from '../src/config/env';
import { createPool, type Db } from '../src/lib/db';
import { createLogger } from '../src/lib/logger';

export const SECRET = 'test-secret-test-secret-test-secret-123';

export function testEnv() {
  return loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: testDatabaseUrl(),
    SUPABASE_JWT_SECRET: SECRET,
    LOG_LEVEL: 'info',
  });
}

export function captureLogger() {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _e, cb) {
      lines.push(String(chunk));
      cb();
    },
  });
  return { logger: createLogger('info', stream), lines };
}

export async function setup() {
  const db: Db = createPool(testDatabaseUrl());
  await resetTestDatabase(db);
  const { logger, lines } = captureLogger();
  const app = createApp({ env: testEnv(), db, logger });
  return { db, app, lines };
}

export interface TokenOpts {
  sub?: string;
  roles?: string[];
  staffRole?: string | null;
  aal?: 'aal1' | 'aal2';
  secret?: string;
  expiresIn?: string;
}

export async function token(o: TokenOpts = {}) {
  return new SignJWT({
    role: 'authenticated',
    aal: o.aal ?? 'aal1',
    app_metadata: { app_roles: o.roles ?? ['customer'], staff_role: o.staffRole ?? null },
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(o.sub ?? randomUUID())
    .setAudience('authenticated')
    .setIssuedAt()
    .setExpirationTime(o.expiresIn ?? '5m')
    .sign(new TextEncoder().encode(o.secret ?? SECRET));
}

export async function staffUser(db: Db, staffRole: string) {
  const id = randomUUID();
  await createAuthUser(db, id);
  return { id, token: await token({ sub: id, roles: ['staff'], staffRole, aal: 'aal2' }) };
}
