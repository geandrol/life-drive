import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { districtLabels, districtLabelOpacity } from '../src/district-labels.js';
test('both district labels come from real individual boundaries', () => {
  const data = JSON.parse(
    readFileSync(new URL('../public/maps/boundary-osm.json', import.meta.url), 'utf8'),
  );
  const labels = districtLabels(data, (p) => [p.lon * 100000, -p.lat * 100000]);
  assert.deepEqual(labels.map((d) => d.name).sort(), ['Guaianases', 'Lajeado']);
  assert.ok(
    labels.find((d) => d.name === 'Lajeado').p[1] <
      labels.find((d) => d.name === 'Guaianases').p[1],
  );
  assert.equal(districtLabelOpacity(0.1, 0.1), 1);
  assert.equal(districtLabelOpacity(0.3, 0.1), 0);
});
