// State shared by the lab modules, the change events they send each other, and small helpers.
// Data from the frames is copied field by field into plain values; text is shown with
// `textContent` only.

export const SIDES = ['v4', 'v5'];
// Counted in the Events table, not drawn on the lanes: they arrive several times a second.
export const COUNT_ONLY = new Set(['timeupdate', 'progress']);
const EVENT_GROUPS = new Set(['media', 'player', 'gtag']);
const MAX_DRAWN_EVENTS = 2000;

export function newSide() {
  return {
    state: 'loading',
    text: 'Loading the player',
    time: null,
    timeAt: 0,
    events: [],
    byName: new Map(),
    metrics: {},
    logs: [],
    files: [],
  };
}

export const store = {
  build: null,
  scenarios: [],
  groups: [],
  scenario: null,
  config: null,
  edited: false,
  v4: '',
  view: 'side',
  tab: 'events',
  sync: true,
  run: 0,
  runStart: 0,
  sides: { v4: newSide(), v5: newSide() },
};

const bus = new EventTarget();
export const emit = (type, detail = {}) => bus.dispatchEvent(new CustomEvent(type, { detail }));
export const on = (type, listener) => bus.addEventListener(type, (event) => listener(event.detail));

/** Copies one frame message into the side's state; false when the kind is unknown. */
export function applyMessage(side, data) {
  switch (data.kind) {
    case 'state':
      side.state = String(data.state);
      side.text = String(data.text ?? '');
      return true;
    case 'time':
      side.time = {
        currentTime: Number(data.currentTime) || 0,
        duration: Number(data.duration) || 0,
        paused: Boolean(data.paused),
        ended: Boolean(data.ended),
        rate: Number(data.rate) || 1,
        muted: Boolean(data.muted),
      };
      side.timeAt = performance.now();
      return true;
    case 'event': {
      const name = String(data.name);
      const group = EVENT_GROUPS.has(data.group) ? data.group : 'media';
      const at = Number(data.at);
      const key = `${group}:${name}`;
      const entry = side.byName.get(key) ?? { name, group, count: 0, first: at };
      entry.count += 1;
      side.byName.set(key, entry);
      if (!COUNT_ONLY.has(name) && side.events.length < MAX_DRAWN_EVENTS) side.events.push({ name, group, at });
      return true;
    }
    case 'metric':
      side.metrics[String(data.name)] = Number(data.ms);
      return true;
    case 'log':
      side.logs.push({ level: data.level === 'warn' ? 'warn' : 'error', message: String(data.message), at: Number(data.at) });
      return true;
    case 'files':
      side.files = (Array.isArray(data.files) ? data.files : []).map((file) => ({
        url: String(file.url),
        bytes: Number.isFinite(file.bytes) ? file.bytes : null,
      }));
      return true;
    default:
      return false;
  }
}

/** Position now, estimated from the last report and the time played since. */
export function position(side) {
  const { time, timeAt } = side;
  if (!time) return null;
  if (time.paused) return time.currentTime;
  const played = time.currentTime + ((performance.now() - timeAt) / 1000) * time.rate;
  return time.duration ? Math.min(played, time.duration) : played;
}

export function formatClock(seconds) {
  const value = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const minutes = Math.floor(value / 60);
  return `${minutes}:${(value - minutes * 60).toFixed(1).padStart(4, '0')}`;
}

/** Seconds after the current run started, for an `at` time from a frame. */
export function sinceRun(at) {
  return `${((at - store.runStart) / 1000).toFixed(2)} s`;
}

export const shortCommit = (commit) => commit.slice(0, 7);

/** Creates an element with attributes and children; text children become text nodes. */
export function h(tag, attributes = {}, ...children) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === false || value == null) continue;
    element.setAttribute(name, value === true ? '' : String(value));
  }
  element.append(...children.filter((child) => child != null && child !== false));
  return element;
}
