// The stage: one sandboxed frame per player, the view modes, the shared transport and sync.
// View modes change CSS only, so the frames never reload.
import { encodeConfig } from './config.js';
import { icon } from './icons.js';
import { formatClock, h, on, position, shortCommit, SIDES, store } from './shared.js';

const TICK_MS = 250;
const SEEK_STEP_S = 5;
const SYNC_TOLERANCE_S = 0.5;
const DRIFT_GRACE_MS = 1000;
// Commands from the lab cause events in both frames; sync ignores those for a moment.
const QUIET_MS = 600;
// A frame that is moved to catch up loses time while it buffers.
const CATCH_UP_LEAD_S = 0.2;

const STATES = {
  loading: { label: 'Loading', icon: 'loading' },
  ready: { label: 'Ready', icon: 'ready' },
  playing: { label: 'Playing', icon: 'play' },
  paused: { label: 'Paused', icon: 'pause' },
  ended: { label: 'Ended', icon: 'ended' },
  stalled: { label: 'Stalled', icon: 'warning' },
  error: { label: 'Error', icon: 'error' },
};

const $ = (id) => document.getElementById(id);
const other = (id) => (id === 'v4' ? 'v5' : 'v4');

export function createStage(actions) {
  const stage = $('stage');
  const frames = { v4: $('frame-v4'), v5: $('frame-v5') };
  const play = $('play');
  const seek = $('seek');
  const rate = $('rate');
  const mute = $('mute');
  const sync = $('sync');
  const wipe = $('wipe');
  let dragging = false;
  let quietUntil = 0;
  let driftSince = null;
  let pendingSeek = null;
  let frameRequested = false;

  const quiet = () => {
    quietUntil = performance.now() + QUIET_MS;
  };

  function send(id, cmd, value) {
    // The frames have an opaque origin, which cannot be named as a target.
    frames[id].contentWindow?.postMessage({ lab: 1, cmd, value }, '*');
  }

  function both(cmd, value) {
    quiet();
    for (const id of SIDES) send(id, cmd, value);
  }

  /** The side the transport follows: v4, unless it failed. */
  function leader() {
    return SIDES.find((id) => store.sides[id].time && store.sides[id].state !== 'error') ?? 'v4';
  }

  const anyPlaying = () => SIDES.some((id) => store.sides[id].time && !store.sides[id].time.paused);
  const allMuted = () => SIDES.every((id) => store.sides[id].time?.muted ?? true);

  function load() {
    const encoded = encodeConfig(store.config);
    for (const id of SIDES) {
      const query = new URLSearchParams({ ver: id === 'v4' ? store.v4 : 'v5', run: String(store.run) });
      const url = new URL(`frame.html?${query}#c=${encoded}`, location.href).href;
      // A new frame per run: reusing one adds a history entry per run, and Back then restores
      // the frame's old address instead of loading the run the address asks for.
      const fresh = frames[id].cloneNode(false);
      fresh.src = url;
      frames[id].replaceWith(fresh);
      frames[id] = fresh;
      $(`open-${id}`).href = url;
      renderState(id);
    }
    $('ver-v4').textContent = store.v4;
    $('ver-v5').textContent = shortCommit(store.build.v5.commit);
    rate.value = '1';
    driftSince = null;
    renderTransport();
  }

  function renderState(id) {
    const { state, text } = store.sides[id];
    const known = STATES[state] ?? STATES.loading;
    const full = state === 'error' ? `Error: ${text}` : text || known.label;
    const element = $(`state-${id}`);
    element.dataset.state = state;
    element.title = full;
    element.replaceChildren(icon(known.icon), h('span', { class: 'text' }, full));
  }

  function setIcon(button, name) {
    if (button.dataset.icon === name) return;
    button.dataset.icon = name;
    button.querySelector(':scope > .icon')?.replaceWith(icon(name));
  }

  function renderTransport() {
    const side = store.sides[leader()];
    const ready = SIDES.some((id) => store.sides[id].time);
    const current = position(side) ?? 0;
    const duration = side.time?.duration ?? 0;
    if (!dragging) {
      seek.max = String(duration);
      seek.value = String(current);
    }
    seek.setAttribute('aria-valuetext', `${formatClock(current)} of ${formatClock(duration)}`);
    $('clock').textContent = `${formatClock(current)} / ${formatClock(duration)}`;

    const playing = anyPlaying();
    $('play-label').textContent = playing ? 'Pause' : 'Play';
    setIcon(play, playing ? 'pause' : 'play');
    const muted = allMuted();
    mute.setAttribute('aria-pressed', String(muted));
    mute.title = muted ? 'Unmute both (M)' : 'Mute both (M)';
    setIcon(mute, muted ? 'muted' : 'sound');
    for (const control of [play, seek, rate, mute]) control.disabled = !ready;

    const drift = $('drift');
    const [a, b] = SIDES.map((id) => position(store.sides[id]));
    if (a === null || b === null) {
      drift.textContent = 'Δ —';
      delete drift.dataset.level;
    } else {
      const difference = b - a;
      drift.textContent = `Δ ${difference < 0 ? '−' : '+'}${Math.abs(difference).toFixed(2)} s`;
      drift.dataset.level = Math.abs(difference) > SYNC_TOLERANCE_S ? 'warn' : '';
    }
  }

  function requestRender() {
    if (frameRequested) return;
    frameRequested = true;
    requestAnimationFrame(() => {
      frameRequested = false;
      renderTransport();
    });
  }

  // Sync: a change made inside one player is copied to the other when their states differ.
  function mirror(id, name) {
    if (!store.sync || performance.now() < quietUntil) return;
    const me = store.sides[id].time;
    const them = store.sides[other(id)].time;
    if (!me || !them) return;
    if (name === 'play' && them.paused) send(other(id), 'play');
    if (name === 'pause' && !me.ended && !them.paused) send(other(id), 'pause');
    if (name === 'seeked' && Math.abs(them.currentTime - me.currentTime) > SYNC_TOLERANCE_S) send(other(id), 'seek', me.currentTime);
    if (name === 'ratechange' && them.rate !== me.rate) send(other(id), 'rate', me.rate);
  }

  // Sync: while both play, v5 is moved to v4's position when they drift apart for a while.
  function correctDrift() {
    const [a, b] = SIDES.map((id) => store.sides[id]);
    const bothPlaying = a.state === 'playing' && b.state === 'playing' && !a.time?.paused && !b.time?.paused;
    if (!store.sync || !bothPlaying || performance.now() < quietUntil) {
      driftSince = null;
      return;
    }
    const target = position(a);
    if (Math.abs(target - position(b)) <= SYNC_TOLERANCE_S) {
      driftSince = null;
      return;
    }
    driftSince ??= performance.now();
    if (performance.now() - driftSince < DRIFT_GRACE_MS) return;
    send('v5', 'seek', target + CATCH_UP_LEAD_S);
    driftSince = null;
    quiet();
  }

  function togglePlay() {
    both(anyPlaying() ? 'pause' : 'play');
  }

  /** Seeks both a step back (-1) or forward (1). */
  function seekBy(direction) {
    const side = store.sides[leader()];
    if (!side.time) return;
    both('seek', Math.min(Math.max((position(side) ?? 0) + direction * SEEK_STEP_S, 0), side.time.duration || Infinity));
  }

  function toggleMute() {
    both('mute', !allMuted());
  }

  $('sync-tolerance').textContent = `±${SYNC_TOLERANCE_S} s`;
  $('sync-field').title = `Mirror play, pause, seek and speed between the players (S). The positions can differ by up to ${SYNC_TOLERANCE_S} s, so the same moment can show different frames.`;
  play.addEventListener('click', togglePlay);
  mute.addEventListener('click', toggleMute);
  rate.addEventListener('change', () => both('rate', Number(rate.value)));
  seek.addEventListener('input', () => {
    dragging = true;
    const first = pendingSeek === null;
    pendingSeek = Number(seek.value);
    if (!first) return;
    requestAnimationFrame(() => {
      both('seek', pendingSeek);
      pendingSeek = null;
    });
  });
  seek.addEventListener('change', () => {
    dragging = false;
    both('seek', Number(seek.value));
  });
  sync.addEventListener('change', () => actions.setSync(sync.checked));
  for (const radio of document.querySelectorAll('input[name="view"]')) {
    radio.addEventListener('change', () => actions.setView(radio.value));
  }
  wipe.addEventListener('input', () => {
    stage.style.setProperty('--wipe', `${wipe.value}%`);
    wipe.setAttribute('aria-valuetext', `${wipe.value}% v4, ${100 - Number(wipe.value)}% v5`);
  });
  $('rerun').addEventListener('click', () => actions.rerun());

  on('run', load);
  on('view', () => {
    stage.dataset.view = store.view;
    document.querySelector(`input[name="view"][value="${store.view}"]`).checked = true;
  });
  on('sync', () => {
    sync.checked = store.sync;
  });
  on('side', ({ id, kind, data }) => {
    if (kind === 'state') renderState(id);
    if (kind === 'state' || kind === 'time') requestRender();
    if (kind === 'event' && data.group === 'media') mirror(id, data.name);
  });

  setInterval(() => {
    correctDrift();
    renderTransport();
  }, TICK_MS);

  return {
    window: (id) => frames[id].contentWindow,
    togglePlay,
    seekBy,
    toggleMute,
  };
}
