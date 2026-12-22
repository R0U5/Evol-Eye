import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import registryEntries from './local_data/scanner_registry/scanner_registry.json' with { type: 'json' };
import {
  bundledScannerStations,
  CURATED_RADIO_METADATA_TRUST,
  isValidScannerRegistryEntry,
  loadScannerRegistry,
  matchesPublicSafetyTags,
  mergePublicSafetyStations,
  normalizeScannerStreamUrl,
  publicSafetyStations,
  scannerRegistryDuplicateOfDirectory,
  scannerRegistryToStation,
  SCANNER_REGISTRY_SOURCE_ID,
  suppressedDirectoryIds,
} from './scannerRegistry.js';
import {
  filterRadioStations,
  getRadioUIState,
  isValidCuratedRegistryStation,
  isValidRadioDirectoryStation,
  isValidRadioStation,
  publicSafetyStationsFromCatalog,
  radioLayer,
  stationMatchesRadioCategory,
} from './radio.js';

const validEntry = (overrides = {}) => ({
  id: 'ca-on-toronto-fire-dispatch',
  kind: 'fire',
  name: 'Toronto Fire Dispatch',
  agency: 'Toronto Fire Services',
  city: 'Toronto',
  region: 'Ontario',
  countryCode: 'CA',
  lat: 43.6532,
  lon: -79.3832,
  streamUrl: 'https://scanner.example.org/toronto-fire.mp3',
  homepage: 'https://scanner.example.org/',
  license: 'attribution-required',
  attribution: 'Toronto Fire Services relay',
  verifiedAt: '2026-12-22',
  sourceType: 'other',
  notes: 'Public scanner relay.',
  ...overrides,
});

const directoryStation = (overrides = {}) => ({
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Some Station',
  lat: 43.6532,
  lon: -79.3832,
  streamUrl: 'https://directory.example.org/some.mp3',
  homepage: null,
  tags: ['public safety', 'scanner', 'fire', 'dispatch'],
  languages: ['English'],
  city: 'Toronto',
  state: 'Ontario',
  country: 'Canada',
  countryCode: 'CA',
  metadataTrust: 'untrusted-community',
  codec: 'MP3',
  bitrate: 128,
  ...overrides,
});

const registryStation = (entryOverrides = {}) => (
  scannerRegistryToStation(validEntry(entryOverrides))
);

test('every bundled registry entry validates and converts to a curated station', () => {
  assert.ok(registryEntries.length >= 20, 'registry has a meaningful starter seed');
  assert.ok(registryEntries.length <= 60, 'registry stays a hand-verified seed');
  assert.deepEqual(loadScannerRegistry(), bundledScannerStations());
  assert.equal(Object.isFrozen(bundledScannerStations()), true);
  const countries = new Set(registryEntries.map((entry) => entry.countryCode));
  assert.ok(countries.size >= 2, 'seed spans multiple countries');
  for (const region of ['US', 'AU']) {
    assert.ok(countries.has(region), `registry covers ${region}`);
  }
  const sourceDoc = readFileSync(
    new URL('./local_data/scanner_registry/SOURCE.md', import.meta.url),
    'utf8',
  );
  for (const entry of registryEntries) {
    assert.ok(sourceDoc.includes(entry.id), `SOURCE.md documents ${entry.id}`);
    assert.ok(sourceDoc.includes(entry.streamUrl), `SOURCE.md records stream URL for ${entry.id}`);
  }
  for (const entry of registryEntries) {
    assert.equal(isValidScannerRegistryEntry(entry), true, entry.id);
    assert.equal(/^[0-9a-f-]{36}$/i.test(entry.id), false, `${entry.id} is not a Radio Browser UUID`);
    const station = scannerRegistryToStation(entry);
    assert.ok(station);
    assert.equal(station.metadataTrust, CURATED_RADIO_METADATA_TRUST);
    assert.equal(station.sourceId, SCANNER_REGISTRY_SOURCE_ID);
    assert.equal(isValidCuratedRegistryStation(station), true, entry.id);
    assert.equal(isValidRadioStation(station), true, entry.id);
    assert.equal(isValidRadioDirectoryStation(station), false, `${entry.id} must not impersonate a directory row`);
    assert.equal(stationMatchesRadioCategory(station, 'public-safety'), true, entry.id);
  }
});

test('malformed registry entries are rejected by the schema validator', () => {
  const badEntries = [
    validEntry({ verifiedAt: undefined }),
    validEntry({ verifiedAt: '2026-13-45' }),
    validEntry({ streamUrl: 'http://scanner.example.org/toronto-fire.mp3' }),
    validEntry({ streamUrl: 'https://user:pass@scanner.example.org/live.mp3' }),
    validEntry({ id: '00000000-0000-4000-8000-000000000001' }),
    validEntry({ attribution: '' }),
    validEntry({ license: 'proprietary-unknown' }),
    validEntry({ sourceType: 'premium-scrape' }),
    validEntry({ lat: 95 }),
    validEntry({ lon: 'not-a-number' }),
    validEntry({ name: 'bad\nname' }),
    validEntry({ homepage: 'javascript:alert(1)' }),
    validEntry({ extraField: 'not in schema' }),
    null,
    [],
  ];
  for (const entry of badEntries) {
    assert.equal(isValidScannerRegistryEntry(entry), false, JSON.stringify(entry));
  }
  assert.throws(() => loadScannerRegistry([validEntry(), validEntry()]));
  assert.throws(() => loadScannerRegistry([validEntry({ verifiedAt: 'nope' })]));
  assert.equal(scannerRegistryToStation(validEntry({ verifiedAt: 'nope' })), null);
});

test('stream URL normalization ignores default port, hash, and host case only', () => {
  assert.equal(
    normalizeScannerStreamUrl('https://SCANNER.EXAMPLE.ORG:443/live.mp3#fragment'),
    normalizeScannerStreamUrl('https://scanner.example.org/live.mp3'),
  );
  assert.notEqual(
    normalizeScannerStreamUrl('https://scanner.example.org/live.mp3'),
    normalizeScannerStreamUrl('https://scanner.example.org/other.mp3'),
  );
  assert.equal(normalizeScannerStreamUrl('http://scanner.example.org/live.mp3'), '');
});

test('dedupe matcher catches exact URL and same-locality agency-name similarity', () => {
  const curated = registryStation();
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ streamUrl: 'https://SCANNER.EXAMPLE.ORG:443/toronto-fire.mp3#x' }),
    ),
    true,
    'normalized exact stream URL wins',
  );
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ name: 'Toronto Fire Services Dispatch' }),
    ),
    true,
    'agency-name similarity within Toronto, CA',
  );
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ name: 'CJXY Smooth Jazz', tags: ['jazz'], streamUrl: 'https://directory.example.org/jazz.mp3' }),
    ),
    false,
  );
});

test('dedupe matcher rejects cross-country and cross-city false positives', () => {
  const curated = registryStation();
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ countryCode: 'US', country: 'United States', name: 'Toronto Fire Services Dispatch' }),
    ),
    false,
    'same name in another country is not a duplicate',
  );
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ city: 'Ottawa', state: 'Ontario', name: 'Toronto Fire Services Dispatch' }),
    ),
    false,
    'same name in a different city is not a duplicate',
  );
  assert.equal(
    scannerRegistryDuplicateOfDirectory(
      curated,
      directoryStation({ countryCode: '', country: '', name: 'Toronto Fire Services Dispatch' }),
    ),
    false,
    'unknown country fails closed',
  );
});

test('registry wins: merged catalog and derived view suppress directory duplicates', () => {
  const curated = registryStation();
  const urlDuplicate = directoryStation({ id: '00000000-0000-4000-8000-000000000002' });
  urlDuplicate.streamUrl = curated.streamUrl;
  const nameDuplicate = directoryStation({
    id: '00000000-0000-4000-8000-000000000003',
    name: 'Toronto Fire Services Dispatch',
  });
  const distinct = directoryStation({
    id: '00000000-0000-4000-8000-000000000004',
    name: 'Toronto Police Dispatch',
    streamUrl: 'https://directory.example.org/toronto-police.mp3',
  });
  const directory = [urlDuplicate, nameDuplicate, distinct];

  assert.deepEqual(
    [...suppressedDirectoryIds(directory, [curated])],
    [urlDuplicate.id, nameDuplicate.id],
  );
  const merged = mergePublicSafetyStations(directory, [curated]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, curated.id);
  assert.equal(merged[0].metadataTrust, CURATED_RADIO_METADATA_TRUST);
  assert.deepEqual(merged.slice(1).map((station) => station.id), [distinct.id]);
  assert.equal(merged.filter((station) => station.id === curated.id).length, 1);
});

test('derived public-safety view: directory-only, registry-only, merged, deduped', () => {
  const curated = registryStation();
  const matching = directoryStation({ id: '00000000-0000-4000-8000-000000000010' });
  const nonMatching = directoryStation({
    id: '00000000-0000-4000-8000-000000000011',
    name: 'Jazz 101',
    tags: ['jazz', 'music'],
    streamUrl: 'https://directory.example.org/jazz.mp3',
  });
  const duplicate = directoryStation({
    id: '00000000-0000-4000-8000-000000000012',
    streamUrl: curated.streamUrl,
  });
  const directory = [matching, nonMatching, duplicate];

  assert.deepEqual(
    publicSafetyStations(directory, []).map((station) => station.id),
    [matching.id, duplicate.id],
    'directory-only case uses the existing public-safety tag matchers',
  );
  assert.deepEqual(
    publicSafetyStations([], [curated]).map((station) => station.id),
    [curated.id],
    'registry-only case',
  );
  assert.deepEqual(
    publicSafetyStations([matching, nonMatching], [curated]).map((station) => station.id),
    [curated.id, matching.id],
    'merged case excludes non-public-safety directory rows',
  );
  assert.deepEqual(
    publicSafetyStations(directory, [curated]).map((station) => station.id),
    [curated.id, matching.id],
    'deduped case lets the registry win',
  );
  const bundled = bundledScannerStations();
  const bundledDuplicate = directoryStation({
    id: '00000000-0000-4000-8000-000000000013',
    streamUrl: bundled[0].streamUrl,
  });
  assert.deepEqual(
    publicSafetyStationsFromCatalog([matching, nonMatching, bundledDuplicate]).map((station) => station.id),
    [...bundled.map((station) => station.id), matching.id],
    'radio.js derived view uses bundled registry and suppresses its directory duplicates',
  );
  assert.equal(matchesPublicSafetyTags(curated), true);
  assert.equal(matchesPublicSafetyTags(nonMatching), false);
});

test('non-public-safety category behavior is unchanged by curated stations', () => {
  const curated = registryStation();
  const news = directoryStation({
    id: '00000000-0000-4000-8000-000000000020',
    name: 'News Radio',
    tags: ['news'],
    streamUrl: 'https://directory.example.org/news.mp3',
  });
  const jazz = directoryStation({
    id: '00000000-0000-4000-8000-000000000021',
    name: 'Jazz Radio',
    tags: ['jazz'],
    streamUrl: 'https://directory.example.org/jazz.mp3',
  });
  const catalog = [curated, news, jazz];

  assert.deepEqual(filterRadioStations(catalog, 'all').map((station) => station.id), catalog.map((station) => station.id));
  assert.deepEqual(filterRadioStations(catalog, 'news').map((station) => station.id), [news.id]);
  assert.deepEqual(filterRadioStations(catalog, 'genre:jazz').map((station) => station.id), [jazz.id]);
  for (const categoryId of ['weather', 'talk', 'aviation-marine', 'traffic-transit', 'music', 'other']) {
    assert.equal(
      stationMatchesRadioCategory(curated, categoryId),
      false,
      `curated station must not leak into ${categoryId}`,
    );
  }
  assert.equal(stationMatchesRadioCategory(curated, 'public-safety'), true);
});

test('live radio filter exposes the derived Public Safety view without altering other filters', async () => {
  const originalFetch = globalThis.fetch;
  const directoryRows = [
    directoryStation({
      id: '00000000-0000-4000-8000-000000000030',
      name: 'Directory Fire Dispatch',
      tags: ['fire', 'dispatch'],
      streamUrl: 'https://directory.example.org/fire.mp3',
    }),
    directoryStation({
      id: '00000000-0000-4000-8000-000000000031',
      name: 'Directory News',
      tags: ['news'],
      streamUrl: 'https://directory.example.org/news.mp3',
    }),
  ];
  const viewer = {
    camera: { positionWC: { x: 7_000_000, y: 0, z: 0 } },
    scene: { canvas: { disableRootEvents: true, onwheel: null, addEventListener() {}, removeEventListener() {} }, requestRender() {} },
    dataSources: { add() {}, remove() {} },
    entities: { add(entity) { return entity; }, remove() {} },
  };
  globalThis.fetch = async () => new Response(JSON.stringify({
    stations: directoryRows,
    updatedAt: new Date().toISOString(),
    stale: false,
    degraded: false,
    acceptedGeneration: 1,
    catalogInstance: 'scanner-registry-test',
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  radioLayer.destroy();
  try {
    radioLayer.init(viewer);
    radioLayer.enable();
    await radioLayer.update();
    radioLayer.setLifecyclePresentation({
      lifecycleState: 'enabled',
      enabled: true,
      uncertain: false,
    });

    const all = getRadioUIState();
    assert.equal(all.stationCount, directoryRows.length);
    assert.equal(all.filteredCount, directoryRows.length);
    assert.equal(all.categories.find((category) => category.id === 'public-safety').count, bundledScannerStations().length + 1);

    assert.equal(radioLayer.setFilter('public-safety'), true);
    const safety = getRadioUIState();
    assert.equal(safety.stationCount, directoryRows.length, 'stationCount stays directory-scoped');
    assert.equal(safety.filteredCount, bundledScannerStations().length + 1);
    assert.equal(safety.categories.find((category) => category.id === 'public-safety').color, '#ff8b4a');
    const tunerIds = radioLayer.getTunerStations().map((station) => station.id);
    assert.equal(tunerIds.length, bundledScannerStations().length + 1);
    assert.ok(tunerIds.includes(bundledScannerStations()[0].id));
    assert.ok(tunerIds.includes(directoryRows[0].id));
    assert.equal(tunerIds.includes(directoryRows[1].id), false);

    assert.equal(radioLayer.setFilter('news'), true);
    const news = getRadioUIState();
    assert.equal(news.filteredCount, 1);
    assert.equal(radioLayer.getTunerStations().map((station) => station.id).join(','), directoryRows[1].id);
  } finally {
    globalThis.fetch = originalFetch;
    radioLayer.destroy();
  }
});
