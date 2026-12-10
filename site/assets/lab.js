// The lab page: loads the scenarios and the build data, keeps the state in the address, routes
// frame messages into the shared store and draws the side bar, the title bar and the status bar.
import { decodeConfig, encodeConfig, validateConfig, VERSION } from './config.js';
import { fillIcons, icon } from './icons.js';
import { createInspector } from './inspector.js';
import { applyMessage, emit, h, newSide, shortCommit, SIDES, store } from './shared.js';
import { createStage } from './stage.js';

const VIEWS = ['side', 'wipe', 'stack'];
const TABS = ['events', 'metrics', 'config', 'console'];
const SETTLED = new Set(['ready', 'playing', 'paused', 'ended', 'stalled', 'error']);
const COPIED_MS = 1500;
const narrow = matchMedia('(max-width: 899px)');
const $ = (id) => document.getElementById(id);

const app = $('app');
const list = $('scenario-list');
const filter = $('filter');
const dialog = $('shortcuts');
const haystacks = new Map();
let announcedRun = 0;
let dialogOpener = null;

function announce(message) {
  const announcer = $('announcer');
  announcer.textContent = '';
  // Set in the next frame, so a repeated message is read again.
  requestAnimationFrame(() => {
    announcer.textContent = message;
  });
}

const sameConfig = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---------- Runs and actions ----------

function run() {
  store.run += 1;
  store.runStart = performance.timeOrigin + performance.now();
  store.sides = { v4: newSide(), v5: newSide() };
  emit('run');
  renderStatus();
}

const actions = {
  rerun: run,
  setView(view) {
    store.view = view;
    emit('view');
    writeAddress(false);
  },
  setTab(tab) {
    store.tab = tab;
    emit('tab');
    writeAddress(false);
  },
  setSync(sync) {
    store.sync = sync;
    emit('sync');
    writeAddress(false);
    announce(`Sync ${sync ? 'on' : 'off'}.`);
  },
  runConfig(config) {
    store.config = config;
    store.edited = !sameConfig(config, store.scenario.config);
    renderScenario();
    writeAddress(true);
    run();
  },
};

function selectScenario(scenario) {
  store.scenario = scenario;
  store.config = structuredClone(scenario.config);
  store.edited = false;
  emit('config', {});
  renderScenario();
  writeAddress(true);
  run();
}

function setV4(version) {
  store.v4 = version;
  const select = $('v4-version');
  if (![...select.options].some((option) => option.value === version)) select.append(h('option', { value: version }, version));
  select.value = version;
  $('status-v4').textContent = `v4 ${version}`;
}

// ---------- Address ----------

function writeAddress(push) {
  const params = new URLSearchParams({ s: store.scenario.id });
  if (store.v4 !== store.build.v4.default) params.set('v4', store.v4);
  if (store.view !== 'side') params.set('view', store.view);
  if (store.tab !== 'events') params.set('tab', store.tab);
  if (!store.sync) params.set('sync', '0');
  if (store.edited) params.set('c', encodeConfig(store.config));
  const hash = `#${params}`;
  if (hash !== location.hash) history[push ? 'pushState' : 'replaceState'](null, '', hash);
}

/** Applies the address; runs the players again only when the scenario, v4 or the configuration changed. */
function applyAddress() {
  const params = new URLSearchParams(location.hash.slice(1));
  const scenario = store.scenarios.find((item) => item.id === params.get('s')) ?? store.scenarios[0];
  const version = VERSION.test(params.get('v4') ?? '') ? params.get('v4') : store.build.v4.default;
  let config = structuredClone(scenario.config);
  let note = '';
  if (params.has('c')) {
    try {
      const decoded = decodeConfig(params.get('c'));
      if (Object.keys(validateConfig(decoded)).length) throw new Error('not valid');
      config = decoded;
    } catch {
      note = 'The configuration in the link is not valid. The scenario configuration is used.';
    }
  }

  store.view = VIEWS.includes(params.get('view')) ? params.get('view') : 'side';
  store.tab = TABS.includes(params.get('tab')) ? params.get('tab') : 'events';
  store.sync = params.get('sync') !== '0';
  emit('view');
  emit('tab');
  emit('sync');

  if (scenario === store.scenario && version === store.v4 && sameConfig(config, store.config)) return;
  store.scenario = scenario;
  store.config = config;
  store.edited = !sameConfig(config, scenario.config);
  setV4(version);
  emit('config', { note });
  renderScenario();
  run();
}

// ---------- Side bar ----------

function setSidebar(open) {
  app.dataset.sidebar = open ? 'open' : 'closed';
  $('sidebar-toggle').setAttribute('aria-expanded', String(open));
}

function setGroupOpen(group, open) {
  group.querySelector('.group-toggle').setAttribute('aria-expanded', String(open));
  group.querySelector('ul').hidden = !open;
}

function renderList() {
  const groups = store.groups.map((name, index) => {
    const items = store.scenarios.filter((scenario) => scenario.group === name);
    const toggle = h(
      'button',
      { class: 'group-toggle', type: 'button', 'aria-expanded': 'true', 'aria-controls': `group-${index}` },
      icon('chevron'),
      h('span', {}, name),
      h('span', { class: 'count mono' }, String(items.length)),
    );
    const group = h(
      'li',
      { class: 'group' },
      toggle,
      h(
        'ul',
        { id: `group-${index}` },
        ...items.map((scenario) =>
          h('li', { 'data-id': scenario.id }, h('a', { class: 'scenario', href: `#s=${scenario.id}`, 'data-id': scenario.id, title: scenario.description }, h('span', { class: 'title' }, scenario.title))),
        ),
      ),
    );
    toggle.addEventListener('click', () => setGroupOpen(group, toggle.getAttribute('aria-expanded') !== 'true'));
    return group;
  });
  list.replaceChildren(h('ul', {}, ...groups));
  for (const scenario of store.scenarios) {
    haystacks.set(scenario.id, [scenario.title, scenario.group, scenario.description, JSON.stringify(scenario.config)].join(' ').toLowerCase());
  }
  applyFilter();
}

function applyFilter() {
  const query = filter.value.trim().toLowerCase();
  let shown = 0;
  for (const group of list.querySelectorAll('.group')) {
    let inGroup = 0;
    for (const item of group.querySelectorAll('li[data-id]')) {
      item.hidden = Boolean(query) && !haystacks.get(item.dataset.id).includes(query);
      if (!item.hidden) inGroup += 1;
    }
    group.hidden = inGroup === 0;
    group.querySelector('.count').textContent = String(inGroup);
    if (query && inGroup) setGroupOpen(group, true);
    shown += inGroup;
  }
  $('no-match').hidden = shown > 0;
  $('scenario-count').textContent = query ? `${shown} of ${store.scenarios.length}` : String(store.scenarios.length);
}

/** Scenarios the filter shows, in list order. */
function shownScenarios() {
  return store.scenarios.filter((scenario) => !list.querySelector(`li[data-id="${CSS.escape(scenario.id)}"]`)?.hidden);
}

function step(direction) {
  const shown = shownScenarios();
  const index = shown.indexOf(store.scenario);
  const next = shown[index === -1 ? 0 : (index + direction + shown.length) % shown.length];
  if (!next || next === store.scenario) return;
  selectScenario(next);
  list.querySelector(`.scenario[data-id="${CSS.escape(next.id)}"]`)?.scrollIntoView({ block: 'nearest' });
}

list.addEventListener('click', (event) => {
  const link = event.target.closest('.scenario');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const scenario = store.scenarios.find((item) => item.id === link.dataset.id);
  if (scenario !== store.scenario || store.edited) selectScenario(scenario);
  if (narrow.matches) {
    setSidebar(false);
    $('stage-heading').focus();
  }
});

list.addEventListener('keydown', (event) => {
  const moves = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity };
  if (!(event.key in moves)) return;
  const items = [...list.querySelectorAll('.group-toggle, .scenario')].filter((item) => item.getClientRects().length);
  const index = items.indexOf(document.activeElement);
  const move = moves[event.key];
  const next = Number.isFinite(move) ? items[Math.min(Math.max(index + move, 0), items.length - 1)] : items.at(move > 0 ? -1 : 0);
  event.preventDefault();
  next?.focus();
});

filter.addEventListener('input', applyFilter);
filter.addEventListener('keydown', (event) => {
  const first = list.querySelector('li[data-id]:not([hidden]) .scenario');
  if (event.key === 'ArrowDown' && first) {
    event.preventDefault();
    first.focus();
  }
  if (event.key === 'Enter' && first) first.click();
  if (event.key === 'Escape' && filter.value) {
    event.stopPropagation();
    filter.value = '';
    applyFilter();
  }
});

$('sidebar-toggle').addEventListener('click', () => setSidebar(app.dataset.sidebar !== 'open'));
narrow.addEventListener('change', () => setSidebar(!narrow.matches));

// ---------- Title bar, heading and status bar ----------

function describeSource(config) {
  if (config.playlist) return `playlist of ${config.playlist.length}`;
  return typeof config.source === 'string' ? config.source : config.source.publicId;
}

function renderScenario() {
  const { scenario, config } = store;
  $('crumbs').textContent = scenario.group;
  $('stage-heading').textContent = scenario.title;
  $('desc').textContent = scenario.description;
  $('edited-tag').hidden = !store.edited;
  $('full-tag').hidden = !config.fullBuild;
  $('command').textContent = `${config.cloudName} / ${describeSource(config)}`;
  document.title = `${scenario.title}${store.edited ? ' (edited)' : ''} · Compare Lab`;
  for (const link of list.querySelectorAll('.scenario')) {
    if (link.dataset.id === scenario.id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function summary(id) {
  const { state, text } = store.sides[id];
  return state === 'error' ? `${id} failed: ${text}` : `${id} ${state}`;
}

function renderStatus() {
  const logs = SIDES.flatMap((id) => store.sides[id].logs);
  const errors = logs.filter((log) => log.level === 'error').length;
  const warnings = logs.length - errors;
  const problems = $('status-problems');
  problems.replaceChildren(icon('error'), h('span', {}, String(errors)), icon('warning'), h('span', {}, String(warnings)));
  problems.dataset.errors = String(errors > 0);
  problems.dataset.warnings = String(warnings > 0);
  problems.setAttribute('aria-label', `${errors} errors, ${warnings} warnings. Show the console.`);
  problems.title = 'Show the console';

  const [a, b] = SIDES.map((id) => store.sides[id].state);
  $('status-run').textContent = `Run ${store.run}: ${a === b ? `both ${a}` : `v4 ${a}, v5 ${b}`}`;
  if (announcedRun === store.run || !SETTLED.has(a) || !SETTLED.has(b)) return;
  announcedRun = store.run;
  const failed = SIDES.filter((id) => store.sides[id].state === 'error');
  announce(failed.length ? `${failed.map(summary).join('. ')}.` : `${store.scenario.title}: ${SIDES.map(summary).join(', ')}.`);
}

function renderBuild() {
  const { v4, v5, builtAt } = store.build;
  const select = $('v4-version');
  select.replaceChildren(...v4.versions.map((version) => h('option', { value: version }, version === v4.default ? `${version} (latest)` : version)));
  const link = $('status-v5');
  link.textContent = `v5 ${shortCommit(v5.commit)}`;
  link.href = `https://github.com/${v5.repo}/commit/${v5.commit}`;
  link.title = `${v5.ref} at ${new Date(v5.commitDate).toLocaleString()} (${v5.version})`;
  $('status-built').textContent = `Built ${new Date(builtAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}`;
}

$('v4-version').addEventListener('change', (event) => {
  setV4(event.target.value);
  writeAddress(true);
  run();
});

$('status-problems').addEventListener('click', () => {
  actions.setTab('console');
  $('tab-console').focus();
});

$('copy-link').addEventListener('click', async () => {
  const label = $('copy-link').querySelector('.label-wide');
  try {
    await navigator.clipboard.writeText(location.href);
    announce('The link is copied.');
    label.textContent = 'Copied';
    setTimeout(() => {
      label.textContent = 'Copy link';
    }, COPIED_MS);
  } catch {
    announce('The link was not copied. Copy it from the address bar.');
  }
});

// ---------- Shortcuts ----------

function openShortcuts() {
  dialogOpener = document.activeElement;
  dialog.showModal();
}

$('shortcuts-open').addEventListener('click', openShortcuts);
$('shortcuts-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => dialogOpener?.focus());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});

/** True when the focused control uses the key itself. */
function ownsKey(target, key) {
  if (target.closest('textarea, select, [contenteditable="true"]')) return true;
  if (target.matches('input')) {
    if (!['checkbox', 'radio', 'range'].includes(target.type)) return true;
    if (key === ' ' || (target.type !== 'checkbox' && key.startsWith('Arrow'))) return true;
  }
  if (target.closest('button, a[href], summary, [role="tab"]') && (key === ' ' || key === 'Enter')) return true;
  return target.closest('[role="tab"]') !== null && key.startsWith('Arrow');
}

function shortcuts(stage) {
  return {
    ' ': stage.togglePlay,
    k: stage.togglePlay,
    ArrowLeft: () => stage.seekBy(-1),
    ArrowRight: () => stage.seekBy(1),
    m: stage.toggleMute,
    s: () => actions.setSync(!store.sync),
    1: () => actions.setView('side'),
    2: () => actions.setView('wipe'),
    3: () => actions.setView('stack'),
    r: run,
    '[': () => step(-1),
    ']': () => step(1),
    '/': () => {
      setSidebar(true);
      filter.focus();
      filter.select();
    },
    '?': openShortcuts,
  };
}

function listenForKeys(stage) {
  const keys = shortcuts(stage);
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || dialog.open || !store.scenario) return;
    if (event.key === 'Escape' && narrow.matches && app.dataset.sidebar === 'open') {
      setSidebar(false);
      $('sidebar-toggle').focus();
      return;
    }
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!Object.hasOwn(keys, key) || ownsKey(event.target, event.key)) return;
    event.preventDefault();
    keys[key]();
  });
}

// ---------- Start ----------

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response.json();
}

async function start() {
  fillIcons(document);
  setSidebar(!narrow.matches);
  const stage = createStage(actions);
  createInspector(actions);

  try {
    const [build, data] = await Promise.all([loadJson('build-info.json'), loadJson('scenarios.json')]);
    Object.assign(store, { build, groups: data.groups, scenarios: data.scenarios });
  } catch (error) {
    list.replaceChildren(h('p', { class: 'empty' }, 'The scenarios did not load.'));
    $('stage-heading').textContent = 'The lab did not load';
    $('desc').textContent = `${error.message}. Reload the page to try again.`;
    return;
  }

  window.addEventListener('message', ({ source, data }) => {
    const id = SIDES.find((side) => source === stage.window(side));
    if (!id || data?.lab !== 1 || data.run !== store.run || !applyMessage(store.sides[id], data)) return;
    emit('side', { id, kind: data.kind, data });
    if (data.kind === 'state' || data.kind === 'log') renderStatus();
  });
  window.addEventListener('popstate', applyAddress);
  window.addEventListener('hashchange', applyAddress);

  renderBuild();
  renderList();
  applyAddress();
  listenForKeys(stage);
}

start();
