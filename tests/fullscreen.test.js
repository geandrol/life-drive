import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fullscreenSupported,
  isFullscreen,
  enterFullscreen,
  exitFullscreen,
  toggleFullscreen,
  autoFullscreenPreference,
  saveAutoFullscreen,
} from '../src/fullscreen.js';

function fakeDoc({ standard = true, webkit = false, reject = false } = {}) {
  const doc = { fullscreenElement: null, webkitFullscreenElement: null, calls: [] };
  const el = {};
  if (standard) {
    doc.fullscreenEnabled = true;
    el.requestFullscreen = async (opts) => {
      doc.calls.push(['enter', opts]);
      if (reject) throw Error('sem gesto');
      doc.fullscreenElement = el;
    };
    doc.exitFullscreen = async () => {
      doc.calls.push(['exit']);
      doc.fullscreenElement = null;
    };
  }
  if (webkit) {
    doc.webkitFullscreenEnabled = true;
    el.webkitRequestFullscreen = () => {
      doc.calls.push(['webkit-enter']);
      doc.webkitFullscreenElement = el;
    };
    doc.webkitExitFullscreen = () => {
      doc.calls.push(['webkit-exit']);
      doc.webkitFullscreenElement = null;
    };
  }
  doc.documentElement = el;
  return doc;
}

test('standard API enters, toggles and exits, hiding navigation UI', async () => {
  const doc = fakeDoc();
  assert.ok(fullscreenSupported(doc));
  assert.equal(await enterFullscreen(doc), true);
  assert.ok(isFullscreen(doc));
  assert.deepEqual(doc.calls[0], ['enter', { navigationUI: 'hide' }]);
  assert.equal(await enterFullscreen(doc), true);
  assert.equal(doc.calls.length, 1, 'não pede de novo se já está em tela cheia');
  await toggleFullscreen(doc);
  assert.ok(!isFullscreen(doc));
  await exitFullscreen(doc);
  assert.equal(doc.calls.filter((c) => c[0] === 'exit').length, 1);
});

test('webkit prefix is used when the standard API is missing', async () => {
  const doc = fakeDoc({ standard: false, webkit: true });
  assert.ok(fullscreenSupported(doc));
  await toggleFullscreen(doc);
  assert.ok(isFullscreen(doc));
  await toggleFullscreen(doc);
  assert.deepEqual(
    doc.calls.map((c) => c[0]),
    ['webkit-enter', 'webkit-exit'],
  );
});

test('unsupported or refused requests fail quietly', async () => {
  const none = fakeDoc({ standard: false });
  assert.equal(fullscreenSupported(none), false);
  assert.equal(await enterFullscreen(none), false);
  const refused = fakeDoc({ reject: true });
  assert.equal(await enterFullscreen(refused), false);
  assert.ok(!isFullscreen(refused));
});

test('auto fullscreen defaults to touch screens and remembers the choice', () => {
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(autoFullscreenPreference(storage, true), true);
  assert.equal(autoFullscreenPreference(storage, false), false);
  saveAutoFullscreen(storage, false);
  assert.equal(autoFullscreenPreference(storage, true), false);
  saveAutoFullscreen(storage, true);
  assert.equal(autoFullscreenPreference(storage, false), true);
  const broken = {
    getItem() {
      throw Error('bloqueado');
    },
  };
  assert.equal(autoFullscreenPreference(broken, true), true);
  assert.equal(autoFullscreenPreference(null, false), false);
});
