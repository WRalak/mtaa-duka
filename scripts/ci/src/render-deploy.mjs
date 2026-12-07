// Deploys a container image (by digest) to a Render service and waits until it is live, or fails the job.
// Also answers "was this image ever live on that service?" — the staging-before-production gate.
//
//   node render-deploy.mjs deploy  <serviceId> <imageRef>     imageRef = ghcr.io/org/mtaani-backend@sha256:...
//   node render-deploy.mjs was-live <serviceId> <digest>
//
// RENDER_API_KEY must be set. Render API: https://api-docs.render.com (deploys of image-backed services).
import { pathToFileURL } from 'node:url';

const API = 'https://api.render.com/v1';
const FAILED = new Set(['build_failed', 'update_failed', 'canceled', 'pre_deploy_failed', 'deactivated']);

async function render(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${process.env.RENDER_API_KEY}`, accept: 'application/json', 'content-type': 'application/json', ...init.headers },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Render ${init.method ?? 'GET'} ${path}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

export async function deploy(serviceId, imageRef, { timeoutMs = 15 * 60_000, pollMs = 10_000 } = {}) {
  const created = await render(`/services/${serviceId}/deploys`, { method: 'POST', body: JSON.stringify({ imageUrl: imageRef }) });
  const id = created.id ?? created.deploy?.id;
  console.log(`deploy ${id} started for ${imageRef}`);
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, pollMs));
    const d = await render(`/services/${serviceId}/deploys/${id}`);
    const status = d.status ?? d.deploy?.status;
    console.log(`deploy ${id}: ${status}`);
    if (status === 'live') return id;
    if (FAILED.has(status)) throw new Error(`deploy ${id} ended ${status}; Render keeps the previous version serving`);
  }
  throw new Error(`deploy ${id} not live after ${timeoutMs / 60_000} min`);
}

/** True if a deploy of this image digest reached "live" on the service (now or earlier). */
export async function wasLive(serviceId, digest) {
  const list = await render(`/services/${serviceId}/deploys?limit=100`);
  return list.some((item) => {
    const d = item.deploy ?? item;
    const status = d.status;
    return JSON.stringify(d).includes(digest) && (status === 'live' || status === 'deactivated');
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [cmd, serviceId, ref] = process.argv.slice(2);
  if (!process.env.RENDER_API_KEY) throw new Error('RENDER_API_KEY is not set');
  if (!serviceId || !ref) throw new Error('usage: render-deploy.mjs deploy|was-live <serviceId> <imageRef|digest>');
  if (cmd === 'deploy') await deploy(serviceId, ref);
  else if (cmd === 'was-live') {
    if (!(await wasLive(serviceId, ref))) {
      console.error(`${ref} was never live on ${serviceId}: deploy it to staging first`);
      process.exit(1);
    }
    console.log(`${ref} ran on ${serviceId}`);
  } else throw new Error(`unknown command ${cmd}`);
}
