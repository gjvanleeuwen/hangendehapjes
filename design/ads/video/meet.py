"""Count January paid landing visits and form events by ad. No personal data in output."""
import argparse
import csv
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
import sys
from zoneinfo import ZoneInfo

LOCAL = ZoneInfo("Europe/Amsterdam")
EVENTS = ("contact_view", "contact_start", "contact_submit")
JANUARY = {
    "drie-taarten-foto": "B1", "klassiek-carrousel": "B2", "bruidstaart-aansnijden-bloemen": "B2a", "tiramisutaart-kasteel": "T2",
    "tiramisutaart-drieluik": "T1", "sweettable-foto": "SW1", "millefoglie-hero": "M1",
    "millefoglie-split": "M2", "tiramisutaart": "V1",
}
# The original ad used Meta IDs. The two later ads used names. See published.ts.
OCTOBER = {"120247368787720665": "Split", "shoot": "Shoot", "kasteel": "Kasteel"}


def count(rows, october=False):
    first, events = {}, defaultdict(set)
    for row in rows:
        key = row["visit_id"] or row["session_id"]
        if not key or row["hostname"] != "hangendehapjes.nl":
            continue
        if row["event_type"] == "1":
            time = datetime.fromisoformat(row["created_at"].replace("Z", "+00:00"))
            if not time.tzinfo:
                time = time.replace(tzinfo=timezone.utc)
            if key not in first or time < first[key][0]:
                first[key] = (time, row["utm_source"], row["utm_medium"], row["utm_campaign"], row["utm_content"])
        elif row["event_type"] == "2" and row["event_name"] in EVENTS:
            events[key].add(row["event_name"])
    start, end = ("2026-10-14", "2026-10-22") if october else ("2027-01-04", "2027-01-17")
    accepted = {"tiramisu-nov26", "120247368787730665"} if october else {"trouwen-jan27"}
    tags = OCTOBER if october else JANUARY
    totals = defaultdict(lambda: [0, 0, 0, 0])
    for key, (time, source, medium, campaign, content) in first.items():
        if not start <= time.astimezone(LOCAL).date().isoformat() <= end:
            continue
        if source not in ("instagram", "ig", "fb", "facebook", "meta") or medium != "paid":
            continue
        name = tags.get(content, "Onbekende advertentie") if campaign in accepted else "Andere campagne"
        values = totals[name]
        values[0] += 1
        for index, event in enumerate(EVENTS, 1):
            values[index] += int(event in events[key])
    return totals


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("export", type=Path, help="Umami website_event.csv")
    parser.add_argument("--october", action="store_true", help="Reproduce the 14–22 October 2026 comparison.")
    args = parser.parse_args()
    with args.export.open(encoding="utf-8-sig", newline="") as src:
        results = count(csv.DictReader(src), args.october)
    out = csv.writer(sys.stdout, delimiter=";")
    out.writerow(["Ad", "Bezoeken", *EVENTS, "Formulierbereik"])
    for name, values in sorted(results.items()):
        out.writerow([name, *values, f"{values[1]/values[0]:.1%}".replace(".", ",")])
    if not results:
        print("Geen getagde Meta-bezoeken gevonden. Controleer datumbereik en UTM-tags.", file=sys.stderr)
