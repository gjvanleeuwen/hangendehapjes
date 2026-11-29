# SEO update: 26 November 2026

Comparison against the [16 October baseline](seo-baseline-2026-10-16.md), about 6 weeks after the October changes went live (`/catering/bruiloft` and `/catering/bedrijfsfeest` first show in GSC on 2026-10-17).

Data: GSC 28 days 2026-10-27..11-23 (`data/gsc/gsc-2026-10-27_2026-11-23.json`) vs 2026-09-16..10-13; Umami export `data/3ee920bd-…` (to 2026-11-26); DataForSEO run `2026-11-26` (fresh SERP, Maps, backlinks; keyword volumes from cache; ~$1.82). Report: `reports/seo-research-2026-11-26.html`, funnel `reports/funnel-2026-11-26.html` (deals still from the 2026-10-08 dump, DB tunnel was closed).

## Totals

|                          | Baseline 28d | Now 28d |
| ------------------------ | -----------: | ------: |
| GSC clicks               |          143 |      85 |
| GSC impressions          |        2,871 |   4,886 |
| Umami visits (all)       |          221 |     165 |
| Umami visits from Google |          140 |     100 |
| Visits that saw the form |           21 |      40 |
| Form submits (Umami)     |            1 |       4 |

The average position got worse (~11 → ~30), but that's a mix effect: the new occasion pages add ~2,700 impressions at positions 40 to 70. Pages that already existed held their positions.

## What worked

- **/blog/bruidstaart retarget**: 98 → 546 impressions, 2 → 11 clicks. `bruidstaart` 1 → 103 impressions (pos 18), `bruidstaart proeven` new (26, pos 12), `bruidstaart 50 personen` 9.6, `bruidstaart klassiek` #6 on desktop SERP (was not ranked).
- **New occasion pages are indexed and collecting impressions**, still too deep for clicks: /catering/bruiloft 878 impr at 61 (`catering bruiloft` 66, `bruiloft catering` 64, `hapjes bruiloft` 19); /catering/bedrijfsfeest 605 at 43 (`zakelijke borrel catering` 35, `catering bedrijfsfeest` 40).
- **More enquiries from fewer visits**: 4 form submits in the window vs 1 (5 since 2026-10-17: 3 via italiaanse-bruidstaart, 1 burrata, 1 paid).
- Desktop SERP new: `burrata bar` #2, `tiramisu taart bestellen` #10, `hoeveel hapjes per persoon receptie` #12.

## What got worse

- **Protect pages lost clicks, not positions**: tiramisu-bruiloft 86 → 45 clicks at the same position (5.5 → 5.1); italiaanse-bruidstaart 25 → 9 (`millefoglie` impressions 466 → 187). Most likely seasonal (fewer people planning weddings in November); no YoY data yet to confirm. Single desktop snapshots dropped `tiramisu bruidstaart` #1 → images only and `millefoglie bruidstaart` #3 → #12, while GSC still averages 1.6 and 4.0. Watch, don't act yet.
- **/catering/hilversum has been sliding since mid-September** (≈200 impr/week in August → ≈20 now); `catering hilversum` (111 impr at 33) is gone from the 28d data. Started before the October deploy.
- **/blog/hoeveel-hapjes-per-persoon**: 791 → 364 impr, `hoeveel hapjes per persoon` 14.6 → 27.1.
- **EN page shows up for Dutch searches**: /en/catering/bedrijfsfeest has 1,267 impressions, mostly Dutch queries (`party catering`, `catering bedrijfsfeest`), and splits them with the NL page. Hreflang tags are correct on both pages, so this is Google's choice, likely because the EN page uses words like "party catering" and "corporate catering".

## Local and authority (unchanged)

|                                         | Oct 16  | Nov 26  |
| --------------------------------------- | ------- | ------- |
| Referring domains (DataForSEO)          | 0       | 0       |
| Google reviews                          | 3       | 3       |
| Maps `hapjes catering hilversum`        | #3      | #5      |
| Maps `catering hilversum`               | #15     | #15     |
| Maps `bedrijfsfeest catering hilversum` | #10     | #11     |
| Maps `cateraar hilversum`               | #11     | #15     |
| Desktop SERP keywords in top 20         | 6 / 256 | 5 / 263 |

N3 (reviews) and N4 to N6 (directory profiles / links) from the October plan haven't been done, and they're what's holding back the occasion pages and Maps.

## Re-running this

- GSC login: the default gcloud account on this Mac only sees other sites. Use `CLOUDSDK_CONFIG=~/.config/gcloud-hangendehapjes-seo bun run gsc:pull ...` (siteOwner of `sc-domain:hangendehapjes.nl`). In a sandbox, copy that folder to `$TMPDIR` first because gcloud writes to it.
- DataForSEO: run steps separately with `--refresh` on `serp local competitors backlinks analyze`, otherwise the cache returns old SERPs.
