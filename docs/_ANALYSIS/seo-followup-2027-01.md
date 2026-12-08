# SEO follow-up: check in mid-January 2027

Written 2026-12-08, one week after the 2026-11-29 deploy (commit `a3c51e1`: bruidstaart, tiramisu,
bruiloft, bedrijfsfeest, hoeveel-hapjes tweaks + new `/blog/alternatief-bruidstaart`).
Previous context: [seo-update-2026-11-26.md](seo-update-2026-11-26.md).

Bruidstaart searches peak January to May, so mid-January is the first real test. Compare against
the baseline below with the same windows (one week before vs one week after, per page and query).

## How to re-run

```sh
# GSC (right Google account lives in a separate gcloud config)
cp -R ~/.config/gcloud-hangendehapjes-seo $TMPDIR/gcloud-hh
CLOUDSDK_CONFIG=$TMPDIR/gcloud-hh bun run gsc:pull

# DataForSEO rankings (appends to docs/_ANALYSIS/seo/rankings.csv), ~$3.50
# run serp / local / competitors / backlinks / analyze with --refresh, otherwise the cache returns old SERPs
UV_CACHE_DIR=$TMPDIR/uv-cache uv run scripts/seo-research/research.py all --dry-run
UV_CACHE_DIR=$TMPDIR/uv-cache uv run scripts/seo-research/research.py serp --refresh --max-spend 5
```

`gsc:pull` only stores page and query totals per range. For the per-page per-query comparison below,
query the API with `dimensions: ['page', 'query']` for two windows (pre and post), `dataState: 'all'`.

## Baseline (week of 2026-11-30 to 12-06, position in GSC)

Seasonal note: the untouched Italian cake page also grew ~40% in impressions that week, so judge on
**positions**, not impressions.

### /blog/bruidstaart (126 imp/week, 1 click)

| Query | Pre (11-22..28) | Post (11-30..12-06) | Goal |
| --- | --- | --- | --- |
| prijs bruidstaart | 49 | 10.3 | top 5 |
| kosten bruidstaart 100 personen | - | 5.0 | hold |
| bruidstaart 100 personen | 11 | 5.5 | top 3 |
| wat kost een bruidstaart voor 50 personen | 6.4 | 6.6 | top 3 |
| bruidstaart 50 personen | 5.9 | 7.2 | top 3 |
| kosten bruidstaart 50 personen | 9.0 | 6.5 | top 3 |
| bruidstaart 30 personen | 19 | 15 | page 1 |
| bruidstaart 20 personen | - | 12 | page 1 |
| grote bruidstaart | - | 10 | page 1 |
| bruidstaart bestellen | 12.8 | 12.2 | page 1 |
| bruidstaart kosten / kosten bruidstaart | 19 / 18.5 | 21 / 16.5 | page 1 |
| bruidstaart prijzen | 11.7 (3 imp) | 22.9 (22 imp) | page 1 |
| bruidstaarten proeven | 8.0 | 11.3 | top 5 |
| trouwtaart proeven | 9.0 | 8.0 | top 5 |
| trouwtaart kosten | - | 10 | page 1 |
| klassieke bruidstaart | 7.8 | 10.5 | top 5 |

### /blog/alternatief-bruidstaart (new, 5 imp)

| Query | Post | Goal |
| --- | --- | --- |
| alternatief bruidstaart | 9.5 | top 3 |
| alternatief voor bruidstaart | 15.3 | top 5 |
| bruidstaart alternatief / alternatieve bruidstaart | not seen yet | showing up |

### /catering/bedrijfsfeest (NL, 242 imp/week)

| Query | Pre | Post | Goal |
| --- | --- | --- | --- |
| catering bedrijfsfeest | - | 14.2 | page 1 |
| bedrijfsfeest borrel | 50 | 17.8 | page 1 |
| zakelijke borrel catering | 31.9 | 35.8 | top 20 |
| catering personeelsfeest | 63.7 | 50.7 | top 30 |
| personeelsfeest catering | 83.8 | 66.2 | top 30 |
| kantoorborrel catering | 56 | 43.9 | top 30 |
| catering bedrijfsborrel / bedrijfsborrel catering | 54.6 / 52.4 | 51.6 / 51.8 | top 30 |
| bedrijfsfeest hapjes bestellen | 29.5 | 16.0 | page 1 |

### /catering/bruiloft (87 imp/week)

| Query | Pre | Post | Goal |
| --- | --- | --- | --- |
| hapjes bruiloft | 27.6 | 27.8 | top 10 |
| catering hapjes bruiloft | 45.5 (base) | 20.7 | page 1 |
| catering bruiloft / bruiloft catering | 63.5 / 65.5 | 63.1 / 65.7 | top 30 |
| catering voor bruiloft(en) | 80-90 | 55-61 | top 30 |
| huwelijk hapjes bestellen | 10.8 | not seen | page 1 |
| hoeveel hapjes per persoon bruiloft | check | | page 1 (this page, not the blog) |
| leuke hapjes bruiloft | check (new FAQ) | | showing up |

### /blog/tiramisu-bruiloft (stable)

| Query | Pre | Post | Goal |
| --- | --- | --- | --- |
| tiramisu taart bestellen | 11.6 | 8.4 | top 5 |
| tiramisu bar | 10.8 | 10.5 | top 5 (new FAQ) |
| tiramisu toren (bruiloft) | 7.1 / 6.0 | 6.5 / 8.7 | hold (2 clicks) |
| tiramisu bruidstaart / bruiloft | 1-2 | 1-1.5 | hold |

### /blog/hoeveel-hapjes-per-persoon

| Query | Pre | Post | Goal |
| --- | --- | --- | --- |
| hoeveel hapjes per persoon | 27.9 | 29.1 | back to ~15 (was 14.6 in Oct) |
| hoeveel hapjes per persoon verjaardag | 9.0 | 8.3 | top 5 (new FAQ) |
| hoeveel borrelhapjes per persoon | 10 | 7.8 | top 5 |
| hoeveel hapjes per persoon (bij) borrel | 7.0 | 8.8 | top 5 |
| hoeveel hapjes per persoon zakelijke borrel | check (new FAQ) | | showing up |

## Things to check in January

1. **Clicks vs positions.** Positions moved, clicks barely (1 → 4 per week). If queries sit at 5-10
   with impressions but no clicks, look at titles/descriptions (CTR), not content.
2. **EN bedrijfsfeest cannibalisation.** The EN page dropped from 29 to 79 on "catering bedrijfsfeest"
   while the NL page entered at 14. Confirm the NL page keeps the Dutch queries. The EN impression
   spike from Dec 4 (generic "event catering" at 70-97) is Google testing, ignore unless it sticks.
3. **Bruidstaart vs alternatief overlap.** Check the alternatief page is not picking up
   "bruidstaart prijs"-type queries, and the tiramisu/millefoglie pages keep their own product
   queries (tiramisu bruidstaart #1, italiaanse bruidstaart #1, millefoglie bruidstaart ~1.6).
4. **Hoeveel-hapjes vs /catering/bruiloft.** Both mention "hoeveel hapjes per persoon op een
   bruiloft". Check which one Google picks; if they swap back and forth, point one to the other.
5. **"bruidstaart proeven" slipped** (8 → 11). If still down, add the proeverij/Open Trouwlocatieroute
   wording more prominently (FAQ question text matches the query best).
6. **/catering/hilversum decline** since mid-September is still unexplained. Check positions on
   catering hilversum / hapjes catering hilversum / cateraar hilversum and Maps (was #5 and #15).
7. **Seasonality baseline.** Use the Italian cake page (untouched) as control for wedding demand.
8. **Price examples** on the bruidstaart page (€575 for 50, €1.150 for 100 personen) are arithmetic on
   €11,50 p.p. Keep them in sync if the 2027 price changes.
9. **OG image** for the alternatief page still reuses the tiramisu one (`scripts/generate-og.ts`).
10. **Links and reviews** (0 referring domains, 3 reviews) are still the main limiter for the
    competitive queries (catering bruiloft, zakelijke borrel catering). Note what was added since.

## Queries still worth going for

| Query / cluster | Volume (DataForSEO) | Where | Notes |
| --- | --- | --- | --- |
| trouwtaart (kosten, proeven, bestellen) | check | /blog/bruidstaart | already shows up at 8-25 without the word on the page much. Add "trouwtaart" once in a heading or FAQ if it keeps appearing. |
| bruidstaart prijs / prijzen | check | /blog/bruidstaart | now 10-23; maybe "prijs" in the price H2 |
| bruidstaart 20/30/60 personen | low | /blog/bruidstaart | size FAQ covers 25/50/100; consider a small size row or sentence |
| dessert bruiloft / dessertbuffet (90/mo) | 90 | alternatief or tiramisu | appeared at 23 for tiramisu page. Low effort: one FAQ. |
| tiramisu cart wedding / traiteur tiramisu | low | /blog/tiramisu-bruiloft | new queries, Belgian/EN intent; watch only |
| wat is (een) millefeuille | low | /blog/italiaanse-bruidstaart | new at ~10; FAQ already exists, check spelling variants |
| foodtruck bruiloft (N6) | 210 | new post | trouwen.nl owns 5 slots; only after links/reviews |
| bedrijfsfeest borrel / bedrijfsborrel op locatie | low-mid | /catering/bedrijfsfeest | moving fast (50 → 18); watch |
| catering personeelsfeest / kantoorborrel catering | mid | /catering/bedrijfsfeest | moving (64 → 51, 56 → 44); needs links to reach page 1 |
| catering hapjes bruiloft / huwelijk hapjes bestellen | low | /catering/bruiloft | close to page 1 (21, 11) |
| B1: trends 2027 (GEO) | - | new post | optional, for AI citations |

Skip for now: recipe-style hapjes queries, Amsterdam/Utrecht city pages, walking dinner.
