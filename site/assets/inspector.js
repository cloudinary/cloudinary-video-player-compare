// The inspector: Events, Metrics, Config and Console tabs. Only the visible tab is drawn, at most
// a few times a second; the tab badges always stay current.
import { validateConfig } from './config.js';
import { icon } from './icons.js';
import { COUNT_ONLY, h, on, SIDES, sinceRun, store } from './shared.js';

const TABS = ['events', 'metrics', 'config', 'console'];
const RENDER_MS = 200;
const MIN_SPAN_S = 5;
const METRICS = [
  { key: 'script', label: 'Player script loaded', unit: 'ms' },
  { key: 'created', label: 'Player created', unit: 'ms' },
  { key: 'metadata', label: 'Metadata loaded', unit: 'ms' },
  { key: 'firstFrame', label: 'First frame', unit: 'ms' },
  { key: 'playStart', label: 'Play to playing', unit: 'ms' },
  { key: 'files', label: 'Player files', unit: '' },
  { key: 'bytes', label: 'Player code and styles, uncompressed', unit: 'KB' },
  { key: 'errors', label: 'Errors', unit: '' },
  { key: 'warnings', label: 'Warnings', unit: '' },
  { key: 'events', label: 'Events', unit: '', neutral: true },
];

const $ = (id) => document.getElementById(id);

/** Size of a player file: measured, else from the build (v5), else unknown. */
function fileBytes(id, file) {
  return file.bytes ?? (id === 'v5' ? store.build.v5.files?.[file.url] : undefined) ?? null;
}

function metricValues(id) {
  const side = store.sides[id];
  const sizes = side.files.map((file) => fileBytes(id, file));
  const known = sizes.filter((size) => size !== null);
  return {
    ...side.metrics,
    files: side.files.length || undefined,
    bytes: known.length ? known.reduce((sum, size) => sum + size, 0) / 1024 : undefined,
    bytesUnknown: sizes.length - known.length,
    errors: side.logs.filter((log) => log.level === 'error').length,
    warnings: side.logs.filter((log) => log.level === 'warn').length,
    events: [...side.byName.values()].reduce((sum, entry) => sum + entry.count, 0),
  };
}

function formatValue(value, unit) {
  if (value === undefined || Number.isNaN(value)) return '—';
  const digits = unit === 'KB' ? 1 : 0;
  return `${value.toFixed(digits)}${unit ? ` ${unit}` : ''}`;
}

function differenceCell(a, b, metric) {
  if (a === undefined || b === undefined) return h('td', { class: 'num muted' }, '—');
  const difference = b - a;
  if (difference === 0) return h('td', { class: 'num muted' }, 'same');
  const sign = difference < 0 ? '−' : '+';
  const percent = a ? ` (${sign}${Math.abs((difference / a) * 100).toFixed(0)}%)` : '';
  const kind = metric.neutral ? 'count' : difference < 0 ? 'better' : 'worse';
  const words = metric.neutral ? '' : difference < 0 ? ' lower' : ' higher';
  return h(
    'td',
    { class: 'num' },
    h('span', { class: 'diff', 'data-kind': kind }, `${sign}${formatValue(Math.abs(difference), metric.unit)}${percent}`, h('span', { class: 'visually-hidden' }, words)),
  );
}

/** Union of both sides' events by source and name, in order of first appearance. */
function eventRows() {
  const keys = new Set(SIDES.flatMap((id) => [...store.sides[id].byName.keys()]));
  return [...keys]
    .map((key) => {
      const [a, b] = SIDES.map((id) => store.sides[id].byName.get(key));
      const { name, group } = a ?? b;
      let difference = '';
      if (!a) difference = 'Only v5';
      else if (!b) difference = 'Only v4';
      else if (a.count !== b.count && !COUNT_ONLY.has(name)) difference = 'Count differs';
      return { key, name, group, a, b, difference, first: Math.min(a?.first ?? Infinity, b?.first ?? Infinity) };
    })
    .sort((x, y) => x.first - y.first);
}

export function createInspector(actions) {
  const tabs = TABS.map((name) => $(`tab-${name}`));
  const configText = $('config-text');
  const configErrors = $('config-errors');
  const diffOnly = $('diff-only');
  let consoleClearedAt = 0;
  let timer = null;

  // ---------- Tabs ----------

  function showTab(name) {
    for (const [index, tab] of tabs.entries()) {
      const selected = TABS[index] === name;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      $(`panel-${TABS[index]}`).hidden = !selected;
    }
    $('diff-only-field').hidden = name !== 'events';
    $('console-clear').hidden = name !== 'console';
    render();
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', () => actions.setTab(TABS[index]));
    tab.addEventListener('keydown', (event) => {
      const moves = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      const next = (moves[event.key] + tabs.length) % tabs.length;
      tabs[next].focus();
      actions.setTab(TABS[next]);
    });
  }

  // ---------- Events ----------

  function renderLanes() {
    const all = SIDES.flatMap((id) => store.sides[id].events);
    const latest = Math.max(store.runStart, ...all.map((event) => event.at));
    const span = Math.max(MIN_SPAN_S, Math.ceil((latest - store.runStart) / 1000 / MIN_SPAN_S) * MIN_SPAN_S);
    const left = (at) => `${Math.min(100, Math.max(0, ((at - store.runStart) / 1000 / span) * 100))}%`;
    const lanes = $('lanes');
    lanes.replaceChildren();
    for (const id of SIDES) {
      const ticks = store.sides[id].events.map((event) =>
        h('span', { class: 'tick', 'data-group': event.group, style: `left: ${left(event.at)}`, title: `${event.name} at ${sinceRun(event.at)}` }),
      );
      lanes.append(h('span', { class: 'lane-label' }, h('span', { class: 'swatch', 'data-side': id }), id), h('div', { class: 'lane', 'data-side': id }, ...ticks));
    }
    const marks = [0, 0.25, 0.5, 0.75, 1].map((part) => h('span', { style: `left: ${part * 100}%` }, `${Number((span * part).toFixed(2))} s`));
    lanes.append(h('span', { class: 'legend' }, ''), h('div', { class: 'axis' }, ...marks));
    lanes.setAttribute('role', 'img');
    lanes.setAttribute(
      'aria-label',
      `Event timeline over ${span} s: v4 ${store.sides.v4.events.length} events, v5 ${store.sides.v5.events.length} events. Lines are media events and Google Analytics hits, diamonds are player events. The table below lists them.`,
    );
  }

  function renderEventTable(rows) {
    const visible = diffOnly.checked ? rows.filter((row) => row.difference) : rows;
    const cells = (entry) => [
      h('td', { class: 'num' }, entry ? String(entry.count) : '—'),
      h('td', { class: 'num muted' }, entry ? sinceRun(entry.first) : '—'),
    ];
    $('events-body').replaceChildren(
      ...visible.map((row) =>
        h(
          'tr',
          {},
          h('td', { class: 'mono' }, row.name),
          h('td', { class: 'muted' }, row.group),
          ...cells(row.a),
          ...cells(row.b),
          h('td', {}, row.difference ? h('span', { class: 'diff', 'data-kind': row.difference === 'Count differs' ? 'count' : 'only' }, row.difference.startsWith('Only') ? icon('warning') : null, row.difference) : ''),
        ),
      ),
    );
    $('events-table').hidden = !visible.length;
    $('events-empty').hidden = Boolean(visible.length);
    $('events-empty').textContent = rows.length ? 'No differences.' : 'No events yet.';
  }

  // ---------- Metrics ----------

  function renderMetrics() {
    const [a, b] = SIDES.map(metricValues);
    $('metrics-body').replaceChildren(
      ...METRICS.map((metric) => {
        const values = [a[metric.key], b[metric.key]];
        const max = Math.max(...values.filter((value) => value !== undefined), 0);
        const valueCell = (value, id) =>
          h(
            'td',
            { class: 'num' },
            formatValue(value, metric.unit),
            metric.key === 'bytes' && (id === 'v4' ? a : b).bytesUnknown ? h('span', { class: 'muted' }, ` + ${(id === 'v4' ? a : b).bytesUnknown} unknown`) : null,
            value !== undefined && max > 0 ? h('span', { class: 'bar', 'data-side': id, style: `width: ${(value / max) * 100}%`, 'aria-hidden': 'true' }) : null,
          );
        return h('tr', {}, h('th', { scope: 'row' }, metric.label), valueCell(values[0], 'v4'), valueCell(values[1], 'v5'), differenceCell(values[0], values[1], metric));
      }),
    );
    if (!$('files').open) return;
    $('files-grid').replaceChildren(
      ...SIDES.map((id) =>
        h(
          'section',
          {},
          h('h3', {}, h('span', { class: 'swatch', 'data-side': id, 'aria-hidden': 'true' }), `${id}: ${store.sides[id].files.length} files`),
          h('ol', {}, ...store.sides[id].files.map((file) => {
            const bytes = fileBytes(id, file);
            return h('li', {}, h('span', { title: file.url }, file.url), h('span', { class: 'muted' }, bytes === null ? '—' : `${(bytes / 1024).toFixed(1)} KB`));
          })),
        ),
      ),
    );
  }

  // ---------- Config ----------

  function showConfigMessages(messages, kind = 'error') {
    configErrors.dataset.kind = kind;
    configErrors.replaceChildren(...(messages.length ? [h('ul', {}, ...messages.map((message) => h('li', {}, message)))] : []));
    configText.setAttribute('aria-invalid', String(kind === 'error' && messages.length > 0));
  }

  function readConfig() {
    let config;
    try {
      config = JSON.parse(configText.value);
    } catch (error) {
      showConfigMessages([`The JSON is not valid: ${error.message}`]);
      return null;
    }
    const errors = validateConfig(config);
    const messages = Object.entries(errors).map(([field, message]) => (field === 'config' ? message : `${field}: ${message}`));
    if (messages.length) {
      showConfigMessages(messages);
      return null;
    }
    return config;
  }

  function runConfig() {
    const config = readConfig();
    if (!config) {
      configText.focus();
      return;
    }
    showConfigMessages([]);
    actions.runConfig(config);
  }

  $('config-run').addEventListener('click', runConfig);
  $('config-format').addEventListener('click', () => {
    const config = readConfig();
    if (config) configText.value = JSON.stringify(config, null, 2);
  });
  $('config-reset').addEventListener('click', () => {
    configText.value = JSON.stringify(store.scenario.config, null, 2);
    showConfigMessages([]);
    if (store.edited) actions.runConfig(structuredClone(store.scenario.config));
  });
  configText.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      runConfig();
    }
  });
  configText.addEventListener('input', () => showConfigMessages(['Changes not run yet. Press Run.'], 'note'));

  // ---------- Console ----------

  function consoleEntries() {
    return SIDES.flatMap((id) => store.sides[id].logs.map((log) => ({ ...log, side: id })))
      .filter((log) => log.at >= consoleClearedAt)
      .sort((x, y) => x.at - y.at);
  }

  function renderConsole(entries) {
    $('console-list').replaceChildren(
      ...entries.map((log) =>
        h(
          'li',
          { 'data-level': log.level },
          h('span', { class: 'at' }, sinceRun(log.at)),
          h('span', { class: 'side', 'data-side': log.side }, log.side),
          icon(log.level === 'error' ? 'error' : 'warning'),
          h('span', { class: 'message' }, h('span', { class: 'visually-hidden' }, log.level === 'error' ? 'Error: ' : 'Warning: '), log.message),
        ),
      ),
    );
    $('console-empty').hidden = entries.length > 0;
  }

  $('console-clear').addEventListener('click', () => {
    consoleClearedAt = performance.timeOrigin + performance.now();
    render();
  });

  // ---------- Drawing ----------

  function render() {
    clearTimeout(timer);
    timer = null;
    const rows = eventRows();
    const entries = consoleEntries();
    const differences = rows.filter((row) => row.difference).length;
    $('badge-events').textContent = String(differences);
    $('badge-events').title = `${differences} differences`;
    $('badge-console').textContent = String(entries.length);
    $('badge-console').title = `${entries.length} errors and warnings`;
    if (store.tab === 'events') {
      renderLanes();
      renderEventTable(rows);
    }
    if (store.tab === 'metrics') renderMetrics();
    if (store.tab === 'console') renderConsole(entries);
  }

  function requestRender() {
    timer ??= setTimeout(render, RENDER_MS);
  }

  diffOnly.addEventListener('change', render);
  $('files').addEventListener('toggle', render);
  on('tab', () => showTab(store.tab));
  on('run', () => {
    consoleClearedAt = 0;
    render();
  });
  on('side', ({ kind }) => {
    if (kind !== 'time') requestRender();
  });
  on('config', ({ note }) => {
    configText.value = JSON.stringify(store.config, null, 2);
    showConfigMessages(note ? [note] : [], 'note');
  });
}
