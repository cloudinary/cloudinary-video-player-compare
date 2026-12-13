// The lab configuration (specs/002-v4-v5-compare-lab/plan.md "Scenario configuration"): encoding
// for the address and validation. Shared by the lab page and the sandboxed player frame.
// JSON only: nothing here or in its callers evaluates user input.

export const VERSION = /^\d+\.\d+\.\d+$/;
const CLOUD_NAME = /^[A-Za-z0-9_-]+$/;
// Lab fields; every other field is a player option and goes to both players as is.
export const LAB_FIELDS = ['playlist', 'playlistOptions', 'fullBuild'];

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** Old links split the options into `playerOptions`, `source` and `sourceOptions`. */
function flatten({ playerOptions, source, sourceOptions, ...config }) {
  const publicId = typeof source === 'string' ? { publicId: source } : source;
  return { ...playerOptions, ...sourceOptions, ...publicId, ...config };
}

function isSource(value) {
  return isNonEmptyString(value) || (isPlainObject(value) && isNonEmptyString(value.publicId));
}

/** base64url of the UTF-8 JSON, without padding. */
export function encodeConfig(config) {
  const binary = String.fromCharCode(...new TextEncoder().encode(JSON.stringify(config)));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Throws when the text is not base64url of a JSON object. */
export function decodeConfig(text) {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const config = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  if (!isPlainObject(config)) throw new Error('the configuration is not a JSON object');
  return 'playerOptions' in config || 'sourceOptions' in config ? flatten(config) : config;
}

/** Returns one message per invalid field, keyed by field name; an empty object when all are valid. */
export function validateConfig(config) {
  const errors = {};
  if (!isPlainObject(config)) return { config: 'Enter a JSON object.' };
  if (!isNonEmptyString(config.cloudName) || !CLOUD_NAME.test(config.cloudName)) {
    errors.cloudName = 'Enter a cloud name: letters, digits, "-" and "_" only.';
  }
  if (config.playlist === undefined) {
    if (!isNonEmptyString(config.publicId)) errors.publicId = 'Enter a public ID or a URL in "publicId", or give "playlist".';
  } else {
    if (!Array.isArray(config.playlist) || !config.playlist.length || !config.playlist.every(isSource)) {
      errors.playlist = 'Enter a list of sources: public IDs, URLs or objects with "publicId".';
    }
    if (config.publicId !== undefined) errors.publicId = 'Give "publicId" or "playlist", not both.';
  }
  if (config.playlistOptions !== undefined && !isPlainObject(config.playlistOptions)) {
    errors.playlistOptions = 'Enter a JSON object, for example {}.';
  }
  if (config.fullBuild !== undefined && typeof config.fullBuild !== 'boolean') {
    errors.fullBuild = 'Enter true or false.';
  }
  return errors;
}
