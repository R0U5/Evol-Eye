/**
 * Bundled curated public-safety (police / fire / EMS) audio registry.
 *
 * Registry entries are converted into Radio-layer station objects with a
 * distinct `metadataTrust: 'curated-registry'` provenance — they never claim a
 * Radio Browser UUID or community-directory trust. Audio still plays directly
 * from the broadcaster through the existing single HTMLAudioElement; EVOL does
 * not proxy, cache, record, or redistribute any stream.
 *
 * @module scannerRegistry
 */
import registryEntries from './local_data/scanner_registry/scanner_registry.json' with { type: 'json' };

export const SCANNER_REGISTRY_SOURCE_ID = 'scanner-registry';
export const CURATED_RADIO_METADATA_TRUST = 'curated-registry';

const STATION_ID_RE = /^[a-z0-9][a-z0-9._:-]{2,127}$/i;
const RADIO_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LICENSES = Object.freeze(['public', 'cc-by', 'attribution-required', 'other']);
const SOURCE_TYPES = Object.freeze(['official-stream', 'broadcastify', 'other']);
const KINDS = Object.freeze(['police', 'fire', 'ems']);
const KIND_TAGS = Object.freeze({
  police: Object.freeze(['public safety', 'scanner', 'police']),
  fire: Object.freeze(['public safety', 'scanner', 'fire']),
  ems: Object.freeze(['public safety', 'scanner', 'ems']),
});
const PUBLIC_SAFETY_TAG_RE = /public safety|scanner|police|fire|ems|dispatch|emergency/i;
const NAME_NOISE_RE = /\b(dispatch|scanner|radio|feed|police|fire|ems|county|city|department|dept|official|public|safety|control|service|rescue|emergency|volunteer|talkgroups|p25|vhf|uhf|live|stream|mono|stereo)\b/g;
const REGION_DISPLAY_NAMES = typeof Intl?.DisplayNames === 'function'
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null;

function cleanText(value, maxLength, { allowEmpty = true } = {}) {
  return typeof value === 'string'
    && value.length <= maxLength
    && (allowEmpty || value.trim().length > 0)
    && !/[\u0000-\u001f\u007f]/.test(value)
    && value === value.trim()
    && !/\s{2,}/.test(value);
}

function isHttpsUrl(value) {
  if (!cleanText(value, 2048, { allowEmpty: false })) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return false;
    const hostname = url.hostname.toLowerCase();
    return Boolean(hostname) && !hostname.endsWith('.local') && !hostname.includes(':');
  } catch {
    return false;
  }
}

function normalizeCountryCode(value) {
  return cleanText(value, 2, { allowEmpty: false }) ? value.toUpperCase() : '';
}

/** Normalize a stream URL for exact-URL dedupe (scheme/host/default port/fragment). */
export function normalizeScannerStreamUrl(value) {
  if (!isHttpsUrl(value)) return '';
  try {
    const url = new URL(value);
    url.hash = '';
    url.protocol = 'https:';
    url.hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    if (url.port === '443') url.port = '';
    return url.toString();
  } catch {
    return '';
  }
}

function nameTokens(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(NAME_NOISE_RE, ' ')
    .replace(/\b\d+\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenSet(value) {
  return new Set(nameTokens(value).split(' ').filter(Boolean));
}

function tokenSimilarity(a, b) {
  const aa = tokenSet(a);
  const bb = tokenSet(b);
  if (!aa.size || !bb.size) return 0;
  let intersection = 0;
  for (const token of aa) if (bb.has(token)) intersection += 1;
  return intersection / Math.max(aa.size, bb.size);
}

/** Validate one bundled registry entry against the documented minimal schema. */
export function isValidScannerRegistryEntry(entry) {
  const allowedKeys = new Set([
    'id', 'kind', 'name', 'agency', 'city', 'region', 'countryCode', 'lat', 'lon',
    'streamUrl', 'homepage', 'license', 'attribution', 'verifiedAt', 'sourceType', 'notes',
  ]);
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false;
  if (Object.keys(entry).some((key) => !allowedKeys.has(key))) return false;
  return Boolean(
    cleanText(entry.id, 128, { allowEmpty: false })
    && STATION_ID_RE.test(entry.id)
    && !RADIO_UUID_RE.test(entry.id)
    && KINDS.includes(entry.kind)
    && cleanText(entry.name, 140, { allowEmpty: false })
    && cleanText(entry.agency, 140, { allowEmpty: false })
    && cleanText(entry.city, 80, { allowEmpty: false })
    && cleanText(entry.region, 80, { allowEmpty: false })
    && /^[A-Z]{2}$/.test(normalizeCountryCode(entry.countryCode))
    && Number.isFinite(entry.lat) && entry.lat >= -90 && entry.lat <= 90
    && Number.isFinite(entry.lon) && entry.lon >= -180 && entry.lon <= 180
    && isHttpsUrl(entry.streamUrl)
    && isHttpsUrl(entry.homepage)
    && LICENSES.includes(entry.license)
    && cleanText(entry.attribution, 200, { allowEmpty: false })
    && cleanText(entry.verifiedAt, 10, { allowEmpty: false })
    && ISO_DATE_RE.test(entry.verifiedAt)
    && !Number.isNaN(Date.parse(`${entry.verifiedAt}T00:00:00Z`))
    && SOURCE_TYPES.includes(entry.sourceType)
    && typeof entry.notes === 'string'
    && entry.notes.length <= 280
    && !/[\u0000-\u001f\u007f]/.test(entry.notes)
  );
}

/** Convert a validated registry entry into a frozen Radio-layer station. */
export function scannerRegistryToStation(entry) {
  if (!isValidScannerRegistryEntry(entry)) return null;
  const countryCode = normalizeCountryCode(entry.countryCode);
  const path = new URL(entry.streamUrl).pathname.toLowerCase();
  const codec = path.endsWith('.aac') || path.endsWith('.aacp') ? 'AAC' : 'MP3';
  const country = REGION_DISPLAY_NAMES?.of(countryCode) || countryCode;
  return Object.freeze({
    id: entry.id,
    name: entry.name,
    lat: entry.lat,
    lon: entry.lon,
    streamUrl: entry.streamUrl,
    homepage: entry.homepage,
    tags: Object.freeze([...(KIND_TAGS[entry.kind] || KIND_TAGS.ems)]),
    languages: Object.freeze([]),
    state: entry.region,
    country,
    countryCode,
    metadataTrust: CURATED_RADIO_METADATA_TRUST,
    codec,
    bitrate: null,
    sourceId: SCANNER_REGISTRY_SOURCE_ID,
    sourceType: entry.sourceType,
    kind: entry.kind,
    agency: entry.agency,
    city: entry.city,
    attribution: entry.attribution,
    license: entry.license,
    verifiedAt: entry.verifiedAt,
  });
}

/** Validate and freeze the bundled registry (or an injected test fixture). */
export function loadScannerRegistry(entries = registryEntries) {
  if (!Array.isArray(entries)) {
    throw new Error('Scanner registry must be an array.');
  }
  const stations = [];
  const ids = new Set();
  for (const entry of entries) {
    if (!isValidScannerRegistryEntry(entry)) {
      throw new Error(`Invalid scanner registry entry: ${String(entry?.id || '<unknown>')}`);
    }
    if (ids.has(entry.id)) {
      throw new Error(`Duplicate scanner registry id: ${entry.id}`);
    }
    ids.add(entry.id);
    const station = scannerRegistryToStation(entry);
    if (!station) throw new Error(`Scanner registry entry could not be normalized: ${entry.id}`);
    stations.push(station);
  }
  return Object.freeze(stations);
}

const CURATED_STATIONS = loadScannerRegistry();

/** Return the bundled, frozen curated public-safety stations. */
export function bundledScannerStations() {
  return CURATED_STATIONS;
}

function sameCountry(a, b) {
  const ac = normalizeCountryCode(a?.countryCode);
  const bc = normalizeCountryCode(b?.countryCode);
  return Boolean(ac) && ac === bc;
}

function sameLocality(a, b) {
  const aCity = nameTokens(a?.city || a?.state || a?.region || '');
  const bCity = nameTokens(b?.city || b?.state || b?.region || '');
  if (!aCity || !bCity) return false;
  if (aCity === bCity) return true;
  // Directory stations carry `state` (often a county/region) rather than a city;
  // accept locality containment when agency names also match closely.
  return Boolean(
    aCity.split(' ').some((token) => token.length > 3 && bCity.split(' ').includes(token))
    || bCity.split(' ').some((token) => token.length > 3 && aCity.split(' ').includes(token))
  );
}

function isCurated(station) {
  return station?.metadataTrust === CURATED_RADIO_METADATA_TRUST
    && station?.sourceId === SCANNER_REGISTRY_SOURCE_ID;
}

/** Pure matcher: exact normalized URL, or agency-name similarity in same city/country. */
export function scannerRegistryDuplicateOfDirectory(registryStation, directoryStation) {
  if (!registryStation || !directoryStation) return false;
  if (isCurated(directoryStation)) return registryStation.id === directoryStation.id;
  const regUrl = normalizeScannerStreamUrl(registryStation.streamUrl);
  const dirUrl = normalizeScannerStreamUrl(directoryStation.streamUrl);
  if (regUrl && dirUrl && regUrl === dirUrl) return true;
  if (!sameCountry(registryStation, directoryStation)) return false;
  if (!sameLocality(registryStation, directoryStation)) return false;
  const regName = registryStation.agency || registryStation.name;
  const dirName = directoryStation.name;
  return tokenSimilarity(regName, dirName) >= 0.72;
}

/** Ids of directory stations superseded by a curated registry entry. */
export function suppressedDirectoryIds(directoryStations = [], registryStations = CURATED_STATIONS) {
  const registry = (Array.isArray(registryStations) ? registryStations : []).filter(isCurated);
  const directory = (Array.isArray(directoryStations) ? directoryStations : []).filter(Boolean);
  const suppressed = new Set();
  for (const dir of directory) {
    if (registry.some((reg) => scannerRegistryDuplicateOfDirectory(reg, dir))) {
      suppressed.add(dir.id);
    }
  }
  return suppressed;
}

/**
 * Merge curated registry stations into a Radio catalog. Registry entries win:
 * any directory station matching a curated entry is suppressed.
 */
export function mergePublicSafetyStations(directoryStations = [], registryStations = CURATED_STATIONS) {
  const registry = (Array.isArray(registryStations) ? registryStations : []).filter(isCurated);
  const directory = (Array.isArray(directoryStations) ? directoryStations : []).filter(Boolean);
  const suppressed = suppressedDirectoryIds(directory, registry);
  return Object.freeze([
    ...registry,
    ...directory.filter((station) => !suppressed.has(station.id)),
  ]);
}

/** Default public-safety matcher (mirrors radio.js `CATEGORY_MATCHERS['public-safety']`). */
export function matchesPublicSafetyTags(station) {
  return Array.isArray(station?.tags)
    && station.tags.some((tag) => PUBLIC_SAFETY_TAG_RE.test(String(tag)));
}

/**
 * Derived Public Safety view: public-safety directory stations + curated
 * registry entries, deduped with registry-wins precedence.
 */
export function publicSafetyStations(catalog = [], registryStations = CURATED_STATIONS, matcher = matchesPublicSafetyTags) {
  const match = typeof matcher === 'function' ? matcher : matchesPublicSafetyTags;
  const matchingDirectory = (Array.isArray(catalog) ? catalog : []).filter(match);
  return mergePublicSafetyStations(matchingDirectory, registryStations);
}

/** True for Radio Browser UUID station identifiers (never curated ids). */
export function isRadioBrowserStationId(id) {
  return RADIO_UUID_RE.test(String(id || ''));
}
