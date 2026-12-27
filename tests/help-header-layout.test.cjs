'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gunzipSync } = require('node:zlib');
const file = process.env.PHOTO_EXPORT_HTML || path.join(__dirname, '..', 'src', 'index.template.html');
let html = fs.readFileSync(file, 'utf8');
if (file.endsWith('.self-extract.html')) {
  const payload = html.match(/<script[^>]+id="self-extract-payload"[^>]*>([\s\S]*?)<\/script>/);
  assert.ok(payload, 'self-extract payload exists');
  html = gunzipSync(Buffer.from(payload[1].trim(), 'base64')).toString('utf8');
}
const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
const rule = selector => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return css.match(new RegExp(escaped + '\\s*\\{([^}]+)\\}'))?.[1] || '';
};

// CSS contracts complement native viewport, wheel and keyboard checks. They do
// not emulate browser layout or establish camera / capture / export coverage.
test('only modal Help locks both background scroll roots', () => {
  const lock = rule('html:has(#helpDialog:modal), body:has(#helpDialog:modal)');
  assert.match(lock, /overflow:\s*hidden\s*;/);
  assert.doesNotMatch(css, /(?:html|body):has\(dialog/);
});
test('narrow header wraps the title while reserving its actions', () => {
  const narrow = css.match(/@media\s*\(max-width:\s*420px\)\s*\{([\s\S]*?)\n    \}/)?.[1] || '';
  assert.match(narrow, /\.brand-name\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap[^}]*white-space:\s*normal[^}]*overflow:\s*visible/);
  assert.match(narrow, /#headerAppName\s*\{[^}]*min-width:\s*0[^}]*overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(html, /id="versionBadge"|class="version-badge"/);
  assert.match(narrow, /\.header-actions\s*\{[^}]*flex:\s*0 0 auto/);
});
test('the tested Help scroll shell and camera-screen rules remain available', () => {
  assert.match(rule('.dialog-body'), /max-height:\s*min\(76vh, 680px\);\s*overflow:\s*auto/);
  assert.match(rule('.dialog-head'), /position:\s*sticky[^}]*top:\s*-20px/);
  assert.doesNotMatch(html, /id="mobileFlowBar"/);
  assert.match(html, /data-i18n="helpOffline"/);
});
test('Help omits internal layout and focus audit prose', () => {
  assert.doesNotMatch(html, /data-i18n="helpLayout"/);
  assert.doesNotMatch(html, /helpLayout: '使い方を開いている間は背景のスクロールを止めます。狭い画面でもアプリ名とバージョンを確認できます。'/);
  assert.doesNotMatch(html, /helpLayout: 'Opening Help pauses background scrolling\. The app name and version remain visible on narrow screens\.'/);
});

test('reference setup uses native file selection and a single mobile action surface', () => {
  assert.match(html, /id="startOverview" data-step="1"/);
  assert.match(html, /aria-current="step"/);
  assert.doesNotMatch(html, /id="mobileFlowBar"/);
  assert.doesNotMatch(html, /id="mobile(?:Choose|ChangeReference|StartCamera)Button"/);
  assert.match(html, /<button[^>]*id="chooseButton"[^>]*aria-describedby="referenceFormats"/);
  assert.doesNotMatch(html, /id="dropZone"[^>]*role="button"/);
  assert.match(html, /id="fileFallbackButton"/);
  assert.match(html, /height: clamp\(145px, 40svh, 330px\)/);
  assert.match(css, /\.reference-preview-wrap img\s*\{[^}]*object-fit:\s*contain/);
  assert.match(html, /overview\.hidden = name !== 'empty' && name !== 'ready'/);
});

test('About and footer follow the shared layout and keep build details and license', () => {
  assert.doesNotMatch(html, /id="introTitle"|data-i18n="introTitle"/);
  assert.match(html, /<details data-bk-about class="build-details">/);
  assert.match(html, /id="buildVersion"/);
  assert.match(html, /id="builtAt"/);
  assert.match(html, /<pre class="license-text" id="appLicenseText">(?:MIT License|<!--BK:ORIGINAL-->)/);
  assert.match(html, /class="footer-inner"/);
  assert.match(html, /id="footerVersion"/);
  assert.match(html, /href="https:\/\/github\.com\/ttomohisa\/htmlapps-photo-re-enactor"/);
  assert.match(css, /footer\s*\{\s*display:\s*none;/);
});

test('setup has no duplicate heading or obsolete step label and fallback is inside drop area', () => {
  assert.doesNotMatch(html, /id="chooseTitle"|data-i18n="step5"|STEP 5/);
  const drop = html.match(/id="dropZone"[^>]*>([\s\S]*?)<\/section>/)?.[1] || '';
  assert.match(drop, /id="chooseButton"[\s\S]*id="fileFallbackButton"[\s\S]*id="referenceFormats"[\s\S]*<\/div>\s*<input id="fileFallbackInput"/);
  assert.match(css, /\.file-fallback-button\s*\{\s*display:\s*none;/);
  assert.match(css, /@media \(max-width: 767px\), \(pointer: coarse\) and \(max-width: 980px\) and \(max-height: 600px\)\s*\{\s*\.file-fallback-button\s*\{\s*display:\s*inline-flex/);
});
test('mobile camera reset button has readable foreground and translucent background', () => {
  const reset = rule('body.camera-mode .reset-overlay-field .button');
  assert.match(reset, /background:\s*rgba\(255,255,255,\.08\)/);
  assert.match(reset, /color:\s*#fff/);
  assert.match(html, /id="resetOverlayButton"/);
});

test('result exports group their settings before the corresponding save action', () => {
  assert.doesNotMatch(html, /permissionNote|id="mobile(?:FlowBar|RetakeButton|SavePhotoButton)"/);
  const result = html.match(/<div role="group" class="card result-actions" aria-labelledby="saveTitleGroupTitle">([\s\S]*?)<\/section>\s*<input id="fileInput"/)?.[1] || '';
  for (const id of ['savePhotoButton', 'saveCompareImageButton', 'saveCompareHtmlButton', 'retakeButton', 'newReferenceFromResultButton']) {
    assert.equal((html.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, id);
  }
  assert.match(result, /aria-labelledby="comparisonJpegTitle"[\s\S]*id="comparisonLayout"[\s\S]*id="saveCompareImageButton"/);
  assert.match(result, /aria-labelledby="comparisonHtmlTitle"[\s\S]*id="comparisonComment"[\s\S]*id="saveCompareHtmlButton"/);
  assert.match(result, /id="saveCompareImageButton"[^>]*data-i18n-aria-label="saveCompareImage"/);
  assert.match(result, /id="saveCompareHtmlButton"[^>]*data-i18n-aria-label="saveCompareHtml"/);
  assert.match(result, /class="result-secondary-actions"/);
});

test('the footer identifies the main license', () => {
  const dir = require('node:path').join(__dirname, '..');
  const read = f => require('node:fs').readFileSync(require('node:path').join(dir,f), 'utf8');
  assert.equal(JSON.parse(read('src/app-info.json')).license, 'MIT License');
  const footer = read('src/index.template.html').match(/<footer\b[\s\S]*?<\/footer>/)[0];
  assert.ok(footer.includes('<!--BK:LICENSE-->') || footer.includes('MIT License'));
  assert.ok(read('LICENSE').includes('MIT License'));
});
