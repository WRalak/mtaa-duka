// Each deploy/build workflow must trigger on its app AND every workspace package the app depends on (transitively),
// so a change in a shared package can never silently skip a deployment. Reads the workspace package.json files.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

/** Workflow file → the app it deploys. */
export const WORKFLOW_APPS = {
  'deploy-backend.yml': 'backend',
  'deploy-admin.yml': 'admin',
  'deploy-customer.yml': 'customer',
  'deploy-shop.yml': 'shop',
  'deploy-rider.yml': 'rider',
};

/** The five top-level applications, then the shared packages under shared/. */
export const APP_DIRS = ['customer', 'shop', 'rider', 'admin', 'backend'];

export function workspacePackages(root) {
  const byName = {};
  const dirs = [...APP_DIRS, ...readdirSync(join(root, 'shared')).map((d) => `shared/${d}`)];
  for (const dir of dirs) {
    const p = join(root, dir, 'package.json');
    if (existsSync(p)) {
      const pkg = JSON.parse(readFileSync(p, 'utf8'));
      byName[pkg.name] = { dir, pkg };
    }
  }
  return byName;
}

/** Directories of every workspace package `appDir` depends on, directly or transitively (dev dependencies included: they shape the build). */
export function workspaceDeps(root, appDir) {
  const byName = workspacePackages(root);
  const start = Object.values(byName).find((w) => w.dir === appDir);
  if (!start) throw new Error(`no workspace at ${appDir}`);
  const seen = new Set();
  const visit = (w) => {
    for (const n of Object.keys({ ...w.pkg.dependencies, ...w.pkg.devDependencies, ...w.pkg.peerDependencies })) {
      const dep = byName[n];
      if (dep && !seen.has(dep.dir)) {
        seen.add(dep.dir);
        visit(dep);
      }
    }
  };
  visit(start);
  return [...seen].sort();
}

export function triggerPaths(workflowYaml) {
  const wf = parse(workflowYaml);
  const on = wf.on ?? wf[true];
  return [...new Set([...(on?.push?.paths ?? []), ...(on?.pull_request?.paths ?? [])])];
}

export function missingPaths(root, workflowFile, appDir) {
  const paths = triggerPaths(readFileSync(join(root, '.github', 'workflows', workflowFile), 'utf8'));
  const required = [appDir, ...workspaceDeps(root, appDir)].map((d) => `${d}/**`);
  required.push('pnpm-lock.yaml', `.github/workflows/${workflowFile}`);
  return required.filter((r) => !paths.includes(r));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = join(import.meta.dirname, '..', '..', '..');
  let failed = false;
  for (const [wf, app] of Object.entries(WORKFLOW_APPS)) {
    const missing = missingPaths(root, wf, app);
    if (missing.length) {
      failed = true;
      console.error(`${wf}: add to on.push.paths: ${missing.join(', ')}`);
    } else console.log(`${wf}: paths cover ${relative(root, join(root, app))} and its packages`);
  }
  if (failed) process.exit(1);
}
