'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gunzipSync } = require('node:zlib');

const file = process.env.PHOTO_EXPORT_HTML || path.join(__dirname, '..', 'src', 'index.template.html');
let html = fs.readFileSync(file, 'utf8');
if (file.endsWith('.self-extract.html')) {
  const payload = html.match(/<script[^>]+id="self-extract-payload"[^>]*>([\s\S]*?)<\/script>/);
  html = gunzipSync(Buffer.from(payload[1], 'base64')).toString('utf8');
}
function chunk(start, end) {
  const a = html.indexOf(start), b = html.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, start);
  return html.slice(a, b);
}
const code = [
  chunk('      const translations =', '      function detectLanguage('),
  chunk('      function resetOverlay(', '      async function loadReference('),
  chunk('      function syncCaptureControls(', '      async function attachStream('),
  chunk('      function visibleMediaCrop(', '      function canvasToBlob('),
  chunk("      shutterButton.addEventListener('click'", "      cameraStage.addEventListener('pointerdown'"),
  'state'
].join('\n');

// Record the actual drawing calls instead of comparing browser-dependent antialiasing.
function harness() {
  const nodes = new Map(), timers = new Map(), messages = [], captures = [];
  let next = 0;
  const element = () => ({
    style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, calls: [],
    addEventListener(name, fn) { this[name] = fn; },
    setAttribute(key, value) { this[key] = value; },
    focus() { document.activeElement = this; },
    getContext() {
      const record = name => (...args) => this.calls.push([name, ...args]);
      return {
        save: () => { this.calls = []; }, restore() {}, fillRect() {},
        translate: record('translate'), rotate: record('rotate'), scale: record('scale'), drawImage: record('drawImage'),
        getImageData: () => ({ data: this.calls })
      };
    }
  });
  const $ = id => {
    if (!nodes.has(id)) nodes.set(id, element());
    return nodes.get(id);
  };
  const document = { ...element(), querySelectorAll: () => [] };
  const window = {
    ...element(), matchMedia: element,
    setTimeout(fn) { timers.set(++next, fn); return next; }
  };
  function tick() {
    assert.equal(timers.size, 1, 'one pending callback');
    const [id, fn] = timers.entries().next().value;
    timers.delete(id); fn();
  }
  class Worker { postMessage(data) { messages.push(data); } }
  class ResizeObserver { constructor(fn) { this.fn = fn; } observe(el) { el.resize = this.fn; } }
  const h = { $, document, window, Blob, URL, Worker, ResizeObserver, APP_CONFIG: {}, messages, captures, timers, tick,
    AppToast: { show() {}, hide() {} }, capturePhoto() { captures.push(true); }, clearTimeout(id) { timers.delete(id); } };
  h.state = vm.runInNewContext(code, h);
  Object.assign(h.state, { phase: 'camera', stream: {}, referenceImage: { naturalWidth: 900, naturalHeight: 600 } });
  Object.assign($('#cameraStage'), { clientWidth: 360, clientHeight: 740 });
  Object.assign($('#cameraVideo'), { videoWidth: 1920, videoHeight: 1080 });
  return h;
}

test('guide and aligned Before share the visible crop and transform, including on tall stages', () => {
  const h = harness(), { $, state } = h;
  h.setManualAdjust(true);
  state.transform.tx = 10; state.transform.ty = -5;
  $('#scaleRange').input({ target: { value: '125' } });
  $('#rotationRange').input({ target: { value: '30' } });
  assert.equal(h.timers.size, 0, 'manual adjustment pauses analysis');
  h.setManualAdjust(false); h.tick();
  const { reference, current, width, height } = h.messages[0];
  assert.deepEqual([width, height], [62, 128]);
  assert.deepEqual(reference[0], ['scale', width / 360, height / 740]);
  assert.deepEqual(reference[1], ['translate', 216, 333]);
  assert.deepEqual(reference[2], ['rotate', 30 * Math.PI / 180]);
  assert.deepEqual(reference[3], ['scale', 1.25, 1.25]);
  const sw = 600 * (360 / 740);
  assert.deepEqual(reference[4], ['drawImage', state.referenceImage, (900 - sw) / 2, 0, sw, 600, -180, -370, 360, 740]);
  assert.equal(current[0][4], 1080 * (360 / 740));
  const before = Object.assign($('#beforeCanvas'), { width: 525, height: 1080 });
  h.drawAlignedReference(before);
  assert.deepEqual(before.calls.slice(1), reference.slice(1));
});

test('slider changes, reset and resize invalidate stale guidance and refresh only the last alignment', () => {
  const h = harness(), { $, state, messages } = h;
  h.startGuideLoop(); h.tick();
  const old = messages[0].generation;
  $('#scaleRange').input({ target: { value: '150' } });
  $('#rotationRange').input({ target: { value: '-15' } });
  h.tick();
  const reply = generation => state.guideWorker.onmessage({ data: { type: 'result', generation,
    result: { reliable: true, match: 93, dxNorm: 0, dyNorm: 0, scale: 1, angle: 0 } } });
  reply(old);
  assert.equal(state.guideStable, null);
  assert.equal(state.guideBusy, true);
  assert.equal(messages.length, 2);
  assert.deepEqual(messages[1].reference[3], ['scale', 1.5, 1.5]);
  assert.deepEqual(messages[1].reference[2], ['rotate', -15 * Math.PI / 180]);
  reply(messages[1].generation);
  assert.equal(state.guideStable.match, 93);
  $('#opacityRange').input({ target: { value: '60' } });
  assert.equal(state.guideGeneration, messages[1].generation);
  $('#resetOverlayButton').click(); h.tick();
  assert.deepEqual(messages[2].reference, messages[0].reference);
  Object.assign($('#cameraStage'), { clientWidth: 740, clientHeight: 360 });
  $('#cameraStage').resize(); h.tick();
  assert.deepEqual([messages[3].width, messages[3].height], [128, 62]);
  assert.equal(messages[3].reference[4][5], 900 / (740 / 360));
  $('#guideToggle').checked = false; $('#guideToggle').change();
  reply(messages[3].generation);
  assert.equal(h.timers.size, 0);
  assert.equal($('#cameraTitle').textContent, '構図ガイドはOFFです');
});

test('unavailable guide remains localized and does not prevent a capture', () => {
  const h = harness();
  h.Worker = class { constructor() { throw Error('Worker disabled'); } };
  h.startGuideLoop(); h.tick();
  assert.equal(h.$('#guideInstructionText').textContent, '自動で構図を確認できません');
  h.state.language = 'en'; h.renderGuideState();
  assert.equal(h.$('#cameraTitle').textContent, 'You can still line up the scene with the overlay');
  assert.equal(h.$('#guideInstructionText').textContent, 'Automatic composition check is unavailable');
  h.$('#shutterButton').click();
  assert.equal(h.captures.length, 1);
});

test('opening the mobile timer closes settings and Escape preserves the selected delay', () => {
  const h = harness(), { $, document } = h;
  h.setTimerSeconds(5);
  $('#overlaySettings').open = true;
  $('#timerButton').click();
  assert.equal($('#overlaySettings').open, false);
  assert.equal($('#timerPopover').hidden, false);
  assert.equal($('#timerButton')['aria-expanded'], 'true');
  document.keydown({ key: 'Escape' });
  assert.equal($('#timerPopover').hidden, true);
  assert.equal($('#timerButton')['aria-expanded'], 'false');
  assert.equal(document.activeElement, $('#timerButton'));
  assert.equal($('#timerButtonLabel').textContent, '5秒');
});

test('countdown cancellation restores the shutter and keeps the selected timer for the next shot', () => {
  const h = harness(), { $, document } = h;
  h.setTimerSeconds(5);
  $('#shutterButton').click();
  assert.equal($('#countdownOverlay').hidden, false);
  assert.equal(document.activeElement, $('#countdownCancelButton'));
  assert.equal($('#shutterButton').disabled, true);
  $('#countdownCancelButton').click();
  assert.equal(h.timers.size, 0);
  assert.equal(h.captures.length, 0);
  assert.equal($('#countdownOverlay').hidden, true);
  assert.equal($('#shutterButton').disabled, false);
  assert.equal(document.activeElement, $('#shutterButton'));
  $('#shutterButton').click();
  for (let i = 5; i > 0; i--) {
    assert.equal($('#countdownNumber').textContent, String(i));
    h.tick();
  }
  assert.equal(h.captures.length, 1);
  assert.equal(h.timers.size, 0);
});
