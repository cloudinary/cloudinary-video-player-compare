#!/usr/bin/env node
// Assembles the static site in `--out` (default `_site`) from:
// - `site/` (this repo's lab page and assets),
// - a v5 build output (copied unchanged to `v5/`).
// Also writes `build-info.json` (specs/002-v4-v5-compare-lab/plan.md), with the size of each v5
// file: GitHub Pages sends no `Timing-Allow-Origin`, so the lab cannot measure them itself.
// No dependencies: Node 24 built-ins only.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values: args } = parseArgs({
  options: {
    'v5-dist': { type: 'string' },
    'v5-repo': { type: 'string' },
    'v5-ref': { type: 'string' },
    'repo-slug': { type: 'string', default: 'cloudinary/cloudinary-video-player' },
    out: { type: 'string', default: '_site' },
    v4: { type: 'string' },
  },
});

const REQUIRED = ['v5-dist', 'v5-repo', 'v5-ref'];
const V5_FILES = ['player.min.js', 'player-full.min.js', 'player.min.css', 'esm/player.js'];
const V4_VERSION_COUNT = 8;
// Player files the lab counts: code, styles and fonts.
const COUNTED = /\.(m?js|css|woff2?)$/;

function fail(message) {
  console.error(`build: ${message}`);
  process.exit(1);
}

function gitInfo(repo) {
  const [commit, commitDate] = execFileSync('git', ['-C', repo, 'log', '-1', '--format=%H%n%cI'], { encoding: 'utf8' })
    .trim()
    .split('\n');
  return { commit, commitDate };
}

function compareVersionsDesc(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  return pb[0] - pa[0] || pb[1] - pa[1] || pb[2] - pa[2];
}

async function readV4Versions() {
  if (args.v4) return { default: args.v4, versions: [args.v4] };
  const response = await fetch('https://registry.npmjs.org/cloudinary-video-player', {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
  });
  if (!response.ok) fail(`npm registry answered ${response.status}; pass --v4 <version> to build offline`);
  const { versions } = await response.json();
  const stable = Object.keys(versions)
    .filter((version) => /^4\.\d+\.\d+$/.test(version))
    .sort(compareVersionsDesc)
    .slice(0, V4_VERSION_COUNT);
  if (stable.length === 0) fail('no stable 4.x version found on the npm registry');
  return { default: stable[0], versions: stable };
}

/** Uncompressed size of each counted file, by its path under the v5 folder. */
function fileSizes(dir) {
  const sizes = {};
  for (const file of readdirSync(dir, { recursive: true })) {
    const path = file.split(sep).join('/');
    if (COUNTED.test(path) && statSync(join(dir, file)).isFile()) sizes[path] = statSync(join(dir, file)).size;
  }
  return sizes;
}

const missing = REQUIRED.filter((name) => !args[name]);
if (missing.length) fail(`missing ${missing.map((name) => `--${name}`).join(', ')}`);

const v5Dist = resolve(args['v5-dist']);
const out = resolve(args.out);
for (const [label, dir] of [['v5-dist', v5Dist], ['site', resolve('site')]]) {
  if (!existsSync(dir)) fail(`${label} folder not found: ${dir}`);
}
const missingV5 = V5_FILES.filter((file) => !existsSync(join(v5Dist, file)));
if (missingV5.length) fail(`the v5 build lacks ${missingV5.join(', ')}`);

const v4 = await readV4Versions();
const v5Package = JSON.parse(readFileSync(join(resolve(args['v5-repo']), 'package.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(resolve('site'), out, { recursive: true });
cpSync(v5Dist, join(out, 'v5'), { recursive: true });

const buildInfo = {
  builtAt: new Date().toISOString(),
  v4,
  v5: {
    repo: args['repo-slug'],
    ref: args['v5-ref'],
    ...gitInfo(args['v5-repo']),
    version: v5Package.version,
    files: fileSizes(join(out, 'v5')),
  },
};

writeFileSync(join(out, 'build-info.json'), `${JSON.stringify(buildInfo, null, 2)}\n`);

console.log(
  `build: v4 ${v4.default}, v5 ${buildInfo.v5.commit.slice(0, 7)} ` +
    `(${Object.keys(buildInfo.v5.files).length} counted files) → ${out}`,
);
