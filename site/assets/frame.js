// One player in a sandboxed frame with an opaque origin. It reports what happens to the lab page
// and accepts a fixed list of commands (specs/002-v4-v5-compare-lab/plan.md "Frame message
// contract"). The configuration is data: it is decoded, validated and passed to the public
// factory, never evaluated.
import { decodeConfig, LAB_FIELDS, validateConfig, VERSION } from './config.js';

const params = new URLSearchParams(location.search);
const RUN = Number(params.get('run'));
const NO_MEDIA_MS = 15_000;
const TIME_INTERVAL_MS = 250;
const FILES_DELAY_MS = 300;
const ADS_PLUGIN_MS = 10_000;
const MAX_TEXT = 400;
const COUNTED = /\.(m?js|css|woff2?)(\?|$)/;
const IMA_SDK = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js';
// Media events come from the `<video>` element; player events only from the player API.
const MEDIA_EVENTS = [
  'loadstart', 'durationchange', 'loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough',
  'play', 'playing', 'pause', 'waiting', 'seeking', 'seeked', 'stalled', 'suspend', 'ended',
  'ratechange', 'volumechange', 'emptied', 'abort', 'error', 'timeupdate', 'progress',
];
const PLAYER_EVENTS = [
  'ready', 'playerload', 'videoload', 'posterchange', 'start', 'pausenoseek', 'seek', 'mute', 'unmute',
  'percentsplayed', 'timeplayed', 'qualitychanged', 'sourcechanged', 'error', 'playlistcreated',
  'playlistitemchanged', 'upcomingvideoshow', 'upcomingvideohide', 'adstart', 'adend',
  'ads-ad-started', 'adserror', 'adtimeout',
];

// In an opaque origin, reading `localStorage` or `sessionStorage` throws, and both players read
// them. An in-memory stand-in lets them run; nothing persists between runs.
function memoryStorage() {
  const items = new Map();
  return {
    get length() {
      return items.size;
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (key) => items.get(String(key)) ?? null,
    setItem: (key, value) => items.set(String(key), String(value)),
    removeItem: (key) => items.delete(String(key)),
    clear: () => items.clear(),
  };
}

for (const name of ['localStorage', 'sessionStorage']) {
  try {
    window[name];
  } catch {
    Object.defineProperty(window, name, { configurable: true, value: memoryStorage() });
  }
}

function send(kind, data) {
  // The lab page has a normal origin, but this frame cannot name it: the data is not secret.
  window.parent.postMessage({ lab: 1, run: RUN, kind, ...data }, '*');
}

const now = () => performance.timeOrigin + performance.now();

function text(value) {
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function log(level, ...parts) {
  send('log', { level, message: parts.map(text).join(' ').slice(0, MAX_TEXT), at: now() });
}

for (const level of ['error', 'warn']) {
  const original = console[level].bind(console);
  console[level] = (...parts) => {
    log(level, ...parts);
    original(...parts);
  };
}
window.addEventListener('error', ({ error, message }) => log('error', error ?? message ?? 'A script error happened.'));
window.addEventListener('unhandledrejection', ({ reason }) => log('error', 'Unhandled rejection:', reason));

let state = '';
// Player options that set the player's size; when one is set, the frame does not stretch the player.
const SIZE_OPTIONS = ['width', 'height', 'fluid', 'aspectRatio', 'aspect_ratio'];
let created = null;
// The player API, once created; both builds have `mute()` and `unmute()`.
let api = null;

function setState(next, detail = '') {
  if (state === next && !detail) return;
  state = next;
  send('state', { state: next, text: detail });
}

const metrics = new Set();
function metric(name, ms = performance.now()) {
  if (metrics.has(name)) return;
  metrics.add(name);
  send('metric', { name, ms: Math.round(ms) });
}

/** The frame's `<video>`, or the first in the document if a player replaced it. */
function media() {
  return created?.isConnected ? created : document.querySelector('video');
}

let lastTime = 0;
function sendTime(force) {
  const element = media();
  if (!element || (!force && performance.now() - lastTime < TIME_INTERVAL_MS)) return;
  lastTime = performance.now();
  const { currentTime, duration, paused, ended, playbackRate: rate, muted } = element;
  send('time', { currentTime, duration: Number.isFinite(duration) ? duration : 0, paused, ended, rate, muted });
}

let playAt = null;
function onMediaEvent(event) {
  if (event.target !== media()) return;
  const { type } = event;
  // The position first: the lab reads it when the event arrives.
  sendTime(type !== 'timeupdate' && type !== 'progress');
  send('event', { name: type, group: 'media', at: now() });
  if (type === 'loadedmetadata') metric('metadata');
  if (type === 'loadeddata') metric('firstFrame');
  if (type === 'play' && playAt === null) playAt = performance.now();
  if (type === 'playing' && playAt !== null) metric('playStart', performance.now() - playAt);
  if (type === 'error') {
    const { code, message } = event.target.error ?? {};
    log('error', `Media error ${code ?? ''}`.trim(), message ?? '');
    setState('error', message || `Media error ${code ?? ''}`.trim());
    return;
  }
  if (state === 'error' && type !== 'playing') return;
  if (type === 'canplay' && (state === 'loading' || state === 'stalled')) setState('ready');
  if (type === 'playing') setState('playing');
  if (type === 'pause' && !event.target.ended) setState('paused');
  if (type === 'ended') setState('ended');
  if (type === 'waiting') setState('stalled', 'Buffering');
}

for (const type of MEDIA_EVENTS) document.addEventListener(type, onMediaEvent, true);

// v5 passes `{ code, message }` as the event data; v4 keeps the error on its Video.js instance.
function errorMessage(player, event) {
  return event?.eventData?.message ?? player.videojs?.error?.()?.message ?? 'The player reported an error.';
}

const COMMANDS = {
  play: (element) => element.play()?.catch((error) => log('warn', 'Play was refused:', error)),
  pause: (element) => element.pause(),
  seek: (element, value) => {
    if (Number.isFinite(value) && Math.abs(element.currentTime - value) > 0.25) element.currentTime = value;
  },
  rate: (element, value) => {
    if (Number.isFinite(value) && value > 0) element.playbackRate = value;
  },
  mute: (element, value) => {
    // v4 keeps its own muted state: setting only the element leaves its button and events stale.
    if (!api) element.muted = Boolean(value);
    else if (value) api.mute();
    else api.unmute();
  },
};

window.addEventListener('message', ({ source, data }) => {
  if (source !== window.parent || data?.lab !== 1 || !Object.hasOwn(COMMANDS, data.cmd)) return;
  const element = media();
  if (element) COMMANDS[data.cmd](element, data.value);
});

function baseUrl(ver) {
  if (ver === 'v5') return new URL('v5', location.href).href;
  if (VERSION.test(ver ?? '')) return `https://cdn.jsdelivr.net/npm/cloudinary-video-player@${ver}/dist`;
  throw new Error(`Unknown player build "${ver}".`);
}

// Player code, styles and fonts from this build's folder. `decodedBodySize` is 0 when the host
// sends no Timing-Allow-Origin; the lab then uses the sizes from the build.
// Lazy chunks arrive in bursts: one message per burst.
function watchFiles(base) {
  const files = [];
  let timer = null;
  new PerformanceObserver((list) => {
    const added = list
      .getEntries()
      .filter(({ name }) => name.startsWith(`${base}/`) && COUNTED.test(name))
      .map(({ name, decodedBodySize }) => ({ url: name.slice(base.length + 1), bytes: decodedBodySize || null }));
    if (!added.length) return;
    files.push(...added);
    clearTimeout(timer);
    timer = setTimeout(() => send('files', { files }), FILES_DELAY_MS);
  }).observe({ type: 'resource', buffered: true });
}

function load(element) {
  return new Promise((resolve, reject) => {
    element.addEventListener('load', resolve);
    element.addEventListener('error', () => reject(new Error(`${element.src || element.href} did not load.`)));
    document.head.append(element);
  });
}

// v4 loads its ads plugin on demand. When the source starts to load first, the plugin misses its `loadstart`: it logs
// "initialized too late" and plays no ad (a v4 race, also on a plain page). Loading the source again gives it one.
function reloadForAds(player) {
  const started = performance.now();
  const timer = setInterval(() => {
    // `ima` is a function until the plugin runs, then its controller.
    const ready = typeof player.videojs?.ima === 'object';
    if (ready) player.videojs.load();
    if (ready || performance.now() - started > ADS_PLUGIN_MS) clearInterval(timer);
  }, 50);
}

async function start() {
  setState('loading', 'Loading the player');
  const base = baseUrl(params.get('ver'));
  const config = decodeConfig(location.hash.replace(/^#c=/, ''));
  const invalid = Object.values(validateConfig(config));
  if (invalid.length) throw new Error(`The configuration is not valid. ${invalid.join(' ')}`);

  watchFiles(base);
  // The host page loads the Google IMA SDK, as the v4 ads example does.
  if (config.ads) {
    await load(Object.assign(document.createElement('script'), { src: IMA_SDK })).catch(() =>
      log('warn', 'The Google IMA SDK did not load, so no ads play. An ad blocker can stop it.'),
    );
  }
  // The host page defines Google's `gtag`; the players only call it. No Google script: the hits go to the lab.
  if (config.analytics) {
    window.gtag = (command, action) => {
      if (command === 'event') send('event', { name: action, group: 'gtag', at: now() });
    };
  }
  // `crossOrigin` keeps script errors readable in this opaque-origin frame.
  await Promise.all([
    load(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `${base}/player.min.css`, crossOrigin: 'anonymous' })),
    load(Object.assign(document.createElement('script'), {
      src: `${base}/${config.fullBuild ? 'player-full.min.js' : 'player.min.js'}`,
      crossOrigin: 'anonymous',
    })),
  ]);
  metric('script');

  created = Object.assign(document.createElement('video'), { className: 'cld-video-player', controls: true, playsInline: true });
  // The attribute, not only the property: players read their start options from it. Muted, so
  // the lab's shared play works before anyone clicks inside a frame.
  created.setAttribute('muted', '');
  created.muted = true;
  const sized = SIZE_OPTIONS.some((key) => key in config);
  document.getElementById('player').classList.toggle('fill', !sized);
  document.getElementById('player').append(created);
  const { cloudName, playlist, playlistOptions } = config;
  const options = Object.fromEntries(Object.entries(config).filter(([key]) => key !== 'cloudName' && !LAB_FIELDS.includes(key)));
  // Flat options: both players read `publicId` and the source options from the player options.
  const player = window.cloudinary.videoPlayer(created, { cloud_name: cloudName, ...options });
  api = player;
  metric('created');
  if (config.ads && params.get('ver') !== 'v5') reloadForAds(player);

  for (const type of PLAYER_EVENTS) {
    player.on(type, (event) => {
      send('event', { name: type, group: 'player', at: now() });
      if (type === 'error') {
        const message = errorMessage(player, event);
        log('error', message);
        setState('error', message);
      }
    });
  }

  setState('loading', 'Loading the source');
  if (playlist) player.playlist(playlist, playlistOptions ?? {});
  sendTime(true);
  setTimeout(() => {
    if (state === 'loading') setState('stalled', `No media after ${NO_MEDIA_MS / 1000} s`);
  }, NO_MEDIA_MS);
}

start().catch((error) => {
  log('error', error);
  setState('error', error.message);
});
