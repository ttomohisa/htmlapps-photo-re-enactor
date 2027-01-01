# Camera and comparison export regressions

Run the full check with Node.js 20+ and PowerShell:

```powershell
./scripts/check-repository.ps1
```

The check runs `tests/camera-controls.test.cjs` and `tests/comparison-export.test.cjs` against source, the checked-in root release, generated readable HTML, and the gzip-restored self-extract payload. To inspect one variant separately, set `PHOTO_EXPORT_HTML` to its path and run the test with `node --test`.

## Camera

The camera tests record canvas drawing calls, simulate worker replies and control the timer clock. They check alignment in both orientations, stale replies, manual pause and resume, slider changes, reset, unavailable guidance and cancelling a countdown before taking another shot.

Check the following in Japanese and English with a camera or a simulated camera on localhost.

1. At 360 × 740, 740 × 360 and 568 × 320, open the timer with the settings panel open. Tap each of OFF, 3, 5 and 10. Verify that the panel stays closed and the dock shows the choice.
2. Start a countdown. Check that the number and cancel button are clear of the guide, settings and dock. Cancel immediately and again after a tick. Verify shutter focus, an unchanged delay and no late capture. Repeat by keyboard at 1280 × 800.
3. Adjust size and tilt while watching the preview, then reset. Enable manual adjustment, drag and pinch, then disable it. Rotate the viewport and compare the guide reference with the aligned Before image after shooting.
4. Disable the guide or simulate an unavailable worker. Verify the camera hint in each language and take a photo. Try a camera permission failure and switch languages with Details open.

## Comparison exports

The tests execute the actual export and reference-replacement functions with synthetic Blob, FileReader, Image, and Canvas boundaries. They cover:

- Existing horizontal geometry, labels, JPEG type/quality, editable/sanitized filename, and default/fallback names.
- Stacked Before-above-After geometry at landscape, portrait, square, odd large dimensions, and 1×1 input sizes, without changing per-photo scale or crop.
- Reference replacement, clear, generation changes, and replacement of either captured Blob during reads or JPEG encoding: no obsolete download or success toast.
- Click-time filename, comment, language, capture date, aspect ratio, and layout; edits during decode/encoding remain available for the next save.
- Repeated exports with different filenames/layouts, missing photo pairs, FileReader/image-decode failures, and failed JPEG encoding. Current errors remain visible; obsolete errors are discarded without a late failure toast.
- HTML escaping, embedded synthetic photo data, individual download filenames, the privacy confirmation, and existing Split/Ghost/Blink controls.

These are deterministic offline behavioral checks, not real-browser rendering, JPEG pixel encoding, camera, touch, or permission tests. Before release, manually check both layouts at desktop and narrow smartphone widths, keyboard selection/focus, real saved JPEG appearance, HTML confirmation/cancel, and both languages. Also verify latest-reference-wins behavior, invalid replacement preserving the old result, leaving during camera startup or capture, camera switching failure, and page restoration from browser history. The automated tests do not replace device checks.

The release checks also exercise version gating, existing-tag safeguards, checksum generation, and release preparation using the actual generated HTML pair in an isolated temporary directory. The lifecycle checks use controlled image/camera promises for stale decode and late permission completion; capture and wake-lock ownership checks are static contracts.
