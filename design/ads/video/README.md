# Hangende Hapjes · January 2027

Open [the January storyboard](../storyboard-jan27.html#tiramisu) for the current V1.
The [local player](index.html) and build.py cover earlier studies.

## Current shortlist

Open [Budget & resultaten](../storyboard-jan27.html#plan) for the four parallel sets for 4–17 January and [the January plan](../testplan-jan27.md) for all ad assignments. Preview [the first test](../storyboard-jan27.html#ronde1), [follow-up options](../storyboard-jan27.html#ronde2) or [all copy](../storyboard-jan27.html#copyReview). The ZIP includes the plan. The old launch.md only documents the archived video studies.
Use `python3 design/ads/video/meet.py /path/to/website_event.csv` for Umami visits and distinct visits with form events by ad. The default report covers 4–17 January only. B2a is conditional on paid-use consent. Use `--october` for the October baseline.

Use [the selection](../storyboard-jan27.html). Hartig of zoet is reserved and excluded from the ZIP.
The three carousel photos and the tiramisutaart reel use individual grades via BandWeb bwmedia.grade.
The full ZIP contains six statics, one carousel and one reel in two versions. The smaller start-jan27.zip contains only B1, B2, V1 with captions, T1, M1 and M2. B2a is a preview-only carousel pending confirmation of paid use. It opens on the Noa cutting close-up, shows the same cake in full and closes on Charlotte and Gijs.
The red-rose cake cutting photo is approved for the website and Open Graph previews. Keep it out of all paid ad images and carousel cards, including automatic media suggestions and archived ad builds.
All footage runs at normal speed. Run from the project root using the dependencies below.

```sh
export UV_CACHE_DIR="$TMPDIR/uv"
node design/ads/video/statics.mjs
uv run --with pillow --with fonttools --with brotli python design/ads/video/shortlist.py
node design/ads/video/selection.mjs
uv run --with pillow --with fonttools --with brotli python design/ads/video/shortlist.py package
```

The selection script verifies the local storyboard and writes the file list and text for packaging.
For a mobile check start the local site on port 5187 and run `node design/ads/video/landing-check.mjs` after selection.mjs. The test intercepts all form requests, blocks external calls and checks the attribution and optional Meta consent for each selected ad and a direct visit.
Use individual stages (`photos`, `build`, `captions`, `verify`) for partial rerenders.
The ZIP contains only the selected ads, with unlabelled photos and numbered carousel cards.

### V1 · Tiramisutaart

The V1 switch compares one 52.6-second cut with and without Dutch captions at the same playback position.
Both silent 1080×1920 exports are in the ZIP. Pick one for the ad.
Edit `PHASES` in shortlist.py for the cut and `CAPTIONS` for the text. Rebuild with
`shortlist.py build captions verify` using the uv command above. Run selection.mjs and the package step again.
The [cut list](../out/jan27/selectie/tiramisutaart.json) gives reel start, action, source in and source out in seconds.

| Reel | Check |
| --- | --- |
| 0:00, 0:13.5 | Cream flows before the cut in. Leave before the bag changes hands or grip. |
| 0:24.3 | No second piping: cut from the full second layer straight to the spatula. |
| 0:04.7 | Show the first placements on the right before cutting to the full ring at 0:08.3. |
| 0:20.7 | Match the second ring to the filled layer before the board gets wiped. |
| 0:28.4 | Keep the full width for the exchange with a guest. |
| 0:37.3 | Let the stencil settle and the hand move away. |
| 0:45.6 | Lift the stencil, then begin the slow push at 0:48.1 on the uninterrupted recording. |

## Later ideas

See [the review test plan](../../../docs/_TASKS/future/meta-ads-test-2.md#later-test-with-customer-reviews) for a future date-check ad with a customer quote.
Revisit the Ja, deze! classical cake video when there is more footage of the cakes.
Keep the two per-guest tiramisu openers out of the selection. The strips and tray commands are archive-only.

## Archive · rebuild previous studies

Run from the Hangende Hapjes root. Requires FFmpeg, ffprobe, Chrome, Node, uv, the
Outfit dependency, and the BandWeb checkout with its frontend Playwright install.
Set BANDWEB_MEDIA to its absolute scripts/media path if it isn't a sibling checkout.
Keep the August MP4s in design/, the service clip in design/ads/source/ and the
approved clean wedding image in design/ads/assets/. Renders and caches are local.

```sh
export UV_CACHE_DIR="$TMPDIR/uv"
export BANDWEB_MEDIA="${BANDWEB_MEDIA:-$PWD/../bandweb/scripts/media}"
run_january_edit() {
  uv run --with pillow --with fonttools --with brotli python "design/ads/video/$1.py" "${@:2}"
}
run_january_edit january
run_january_edit versions
for style in hart punt cacao; do
  node "$BANDWEB_MEDIA/capture/animate.mjs" "design/ads/video/$style.html" "design/ads/out/jan27/$style.mov" 1080 1920 30 0.8
done
run_january_edit studies
run_january_edit weddings
node design/ads/video/statics.mjs
run_january_edit intros
run_january_edit review
```

- january.py contains source in/out seconds, output frames at 30 fps and per-shot framing. Change SHOTS or LOCKED to adjust the two V1 edits. DATE and SERVICE reuse shots. Check caption times after adjusting lengths.
- versions.py keeps captions separate. Rerender a single variation with e.g. `run_january_edit versions v1-kort`. Audio is omitted throughout. Add approved music separately.
- studies.py makes five-second previews using photos and excerpts. The MOVs are transparent full-size ProRes 4444. Centre the 24 frames on the cut, starting 12 frames before it.
- statics.mjs exports ready frames only. T1, M1, B2a and H1 can end on the optional shared portrait. B3 to B5 stay out until the flavours and images are confirmed.
- review.py checks frame counts, aspect ratios, alpha coverage and photo sizes, then updates library.js for the offline player. Run last. Use the JPG sheets to check every changed edit.
- Share only the selected final files from design/ads/out/jan27. The _shots folder and underscore-prefixed files are intermediates. Each JSON row gives reel time, title, source filename, source in and out, and output frame count.
- weddings.py builds eight silent wedding masters from existing photography. Edit weddings.json to change the accompanying ad copy. The review step includes those files and tagged links in bruiloft-jan27.zip.
- The storyboard reads the local library.js metadata. Its ?export=1 view isolates stills. Run intros.py after the static export. It uses the original B1, B2c and SW1 JPEGs as the final 4.2 seconds. For each, the opener lasts 1.8 seconds and uses either one photo or three quick cuts.
- The first two classical groups compare the photo strip, full-frame cuts, a grid opening and the previous selection in both formats. The proposed strip replaces the old klassiek-* files. The previous cut lives under proef-oorspronkelijk-*. The variants ZIP excludes these reference files.
