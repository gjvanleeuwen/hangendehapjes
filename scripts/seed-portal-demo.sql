-- Klantportaal demo: one deal per stage the portal can be in, with fixed
-- tokens so the URLs stay the same between runs.
-- Safe to rerun: deletes only rows with origin = 'portal_demo'.
-- Local only. The payment links are fake (no Mollie behind them).
--
--   docker exec -i hangendehapjes-postgres-local sh -c \
--     'psql -U "$POSTGRES_USER" -d "${POSTGRES_DB:-$POSTGRES_USER}"' < scripts/seed-portal-demo.sql
--
-- Portal URLs (port of your dev server):
--   /klantportaal/demo-1-offerte-nog-niet-getekend   offerte, akkoord nog geven
--   /klantportaal/demo-2-getekend-aanbetaling-open   getekend, aanbetaling open
--   /klantportaal/demo-3-aanbetaling-betaald-vragen  aanbetaling betaald, vragen open, factuur
--   /klantportaal/demo-4-achteraf-betalen-getekend   achteraf betalen, getekend
--   /klantportaal/demo-5-twee-opties-bruidstaart     twee offerteversies, nog niet getekend
--   /klantportaal/demo-6-volledig-draaiboek/draaiboek  tiramisutaart, alle antwoorden en een aanvulling van ons

BEGIN;

DELETE FROM deals WHERE origin = 'portal_demo';

-- 1. Offerte verstuurd, nog geen akkoord. Tiramisu op een bruiloft.
INSERT INTO deals (
	name, email, phone, source, event_date, event_date_text, location, guests,
	service_type, choice, status, offerte_verstuurd_op, geldig_tot,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	quote_versions, active_quote_id, portal_note, portal_questions_mode, origin, notes
) VALUES (
	'[Demo] Sanne & Bas', 'sanne.demo@example.com', '+31 6 11 22 33 44', 'Instagram',
	'2027-06-12', '2027-06-12', 'Landgoed Zonnestraal, Hilversum', '90',
	'hapjes', 'Tiramisu', 'offerte_verstuurd', current_date - 1, current_date + 13,
	'demo-1-offerte-nog-niet-getekend', true, '2027-12-31', 'aanbetaling',
	'[{"id":"demo-q1","version":"v1","label":"Live tiramisu, 100 porties","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-12-17T10:00:00.000Z","date":"2026-12-17","eventDate":"2027-06-12","validUntil":"2026-12-31","amount":null,"recipient":{"name":"Sanne & Bas","company":"","address":""},"lineItems":[{"description":"Hangende Hapjes (100 personen), tiramisu","qty":1,"unitPrice":650,"btwRate":9,"discountPct":0},{"description":"Reiskosten (24 km retour boven de 60 inbegrepen km, à € 0,45)","qty":24,"unitPrice":0.45,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q1',
	E'Hoi Sanne en Bas! Super leuk dat jullie aan ons denken voor jullie bruiloft. Charlotte maakt de tiramisu ter plekke, per gast een vers schaaltje. Kijk even rustig of alles klopt, en app ons gerust als je nog vragen hebt.',
	'auto', 'portal_demo', 'Demo: offerte verstuurd, nog geen akkoord.'
);

-- 2. Getekend, aanbetalingslink klaar maar nog niet betaald. Burrata op een bedrijfsfeest.
INSERT INTO deals (
	name, email, phone, source, event_date, event_date_text, location, guests,
	service_type, choice, status, offerte_verstuurd_op, geldig_tot, geaccepteerd_op,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	accepted_terms_at, accepted_terms_version, accepted_by_name, accepted_at_location,
	deposit_link, deposit_status, quote_versions, active_quote_id, portal_questions_mode,
	origin, notes
) VALUES (
	'[Demo] Studio Noord', 'eva.demo@example.com', '+31 20 123 45 67', 'Google',
	'2027-03-05', '2027-03-05', 'Studio Noord, Amsterdam Noord', '120',
	'hapjes', 'Burrata', 'geaccepteerd', current_date - 6, current_date + 8, current_date - 2,
	'demo-2-getekend-aanbetaling-open', true, '2027-12-31', 'aanbetaling',
	now() - interval '2 days', '2026-07-02-v1', 'Eva de Boer', 'Amsterdam',
	'https://www.mollie.com/checkout/demo-studio-noord', 'sent',
	'[{"id":"demo-q2","version":"v1","label":"Burrata-bowls, 150 porties","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-12-12T10:00:00.000Z","date":"2026-12-12","eventDate":"2027-03-05","validUntil":"2026-12-26","amount":null,"recipient":{"name":"Eva de Boer","company":"Studio Noord","address":""},"lineItems":[{"description":"Hangende Hapjes (150 personen), burrata met spicy nduja, pistachenoten","qty":1,"unitPrice":1010,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q2', 'auto', 'portal_demo', 'Demo: getekend, aanbetaling open.'
);

-- 3. Aanbetaling betaald: vragen staan open, aanbetalingsfactuur in het portaal.
INSERT INTO deals (
	name, email, phone, source, event_date, event_date_text, location, guests,
	service_type, choice, status, offerte_verstuurd_op, geldig_tot, geaccepteerd_op,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	accepted_terms_at, accepted_terms_version, accepted_by_name, accepted_at_location,
	deposit_link, deposit_status, quote_versions, active_quote_id, portal_questions_mode,
	ops_json, ops_completed_at, invoices, origin, notes
) VALUES (
	'[Demo] Lotte & Sam', 'lotte.demo@example.com', '+31 6 98 76 54 32', 'Instagram',
	'2027-05-22', '2027-05-22', 'Buitenplaats Sparrendaal, Driebergen', '60',
	'taart', 'Italiaanse millefeuille', 'geaccepteerd', current_date - 20, current_date - 6, current_date - 15,
	'demo-3-aanbetaling-betaald-vragen', true, '2027-12-31', 'aanbetaling',
	now() - interval '15 days', '2026-07-02-v1', 'Lotte Visser', 'Utrecht',
	'https://www.mollie.com/checkout/demo-lotte-sam', 'paid',
	'[{"id":"demo-q3","version":"v1","label":"Italiaanse millefoglie, 60 personen","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-11-28T10:00:00.000Z","date":"2026-11-28","eventDate":"2027-05-22","validUntil":"2026-12-12","amount":null,"recipient":{"name":"Lotte & Sam","company":"","address":""},"lineItems":[{"description":"Italiaanse millefoglie bruidstaart, 60 personen","qty":1,"unitPrice":525,"btwRate":9,"discountPct":0},{"description":"Vers rood fruit en bloemen op de taart","qty":1,"unitPrice":40,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q3', 'auto',
	'{"dayContact":"Ceremoniemeester Joost, 06 12 34 56 78"}', now() - interval '3 days',
	'[{"id":"HH-2026-0901","number":"HH-2026-0901","createdAt":"2026-12-03T10:00:00.000Z","amountDue":307.93,"doc":{"kind":"factuur","number":"HH-2026-0901","date":"2026-12-03","eventDate":"2027-05-22","validUntil":"","paidOn":"","issuer":{"name":"Hangende Hapjes","legalName":"His & Hers Entertainment en Catering B.V.","addressLine1":"Hoogstraat 25","addressLine2":"1211 JL Hilversum","email":"info@hangendehapjes.nl","iban":"NL06 BUNQ 2224 1197 47","kvk":"42252192","btwId":""},"recipient":{"name":"Lotte & Sam","company":"","address":""},"lineItems":[{"description":"Italiaanse millefoglie bruidstaart, 60 personen","qty":1,"unitPrice":525,"btwRate":9,"discountPct":0},{"description":"Vers rood fruit en bloemen op de taart","qty":1,"unitPrice":40,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":"","invoiceType":"aanbetaling","prepaymentPct":50,"priorInvoiceNumber":"","priorInvoiceDate":"","priorInvoiceAmount":0,"paymentInstructions":"Graag {BEDRAG} binnen {DAGEN} dagen overmaken op {IBAN} t.n.v. {NAAM} o.v.v. factuurnummer {NUMMER}.","paymentTermDays":14}}]',
	'portal_demo', 'Demo: aanbetaling betaald, vragen open.'
);

-- 4. Achteraf betalen, getekend: vragen open zonder aanbetaling.
INSERT INTO deals (
	name, email, phone, source, event_date, event_date_text, location, guests,
	service_type, choice, status, offerte_verstuurd_op, geldig_tot, geaccepteerd_op,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	accepted_terms_at, accepted_terms_version, accepted_by_name, accepted_at_location,
	deposit_status, quote_versions, active_quote_id, portal_questions_mode, origin, notes
) VALUES (
	'[Demo] Familie de Wit', 'dewit.demo@example.com', '+31 6 22 33 44 55', 'Via via',
	'2027-02-13', '2027-02-13', 'Thuis, Bussum', '50',
	'hapjes', 'Burrata', 'geaccepteerd', current_date - 9, current_date + 5, current_date - 4,
	'demo-4-achteraf-betalen-getekend', true, '2027-12-31', 'achteraf',
	now() - interval '4 days', '2026-07-02-v1', 'Peter de Wit', 'Bussum',
	'waived',
	'[{"id":"demo-q4","version":"v1","label":"Burrata-bowls, 50 porties","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-12-09T10:00:00.000Z","date":"2026-12-09","eventDate":"2027-02-13","validUntil":"2026-12-23","amount":null,"recipient":{"name":"Familie de Wit","company":"","address":""},"lineItems":[{"description":"Hangende Hapjes (50 personen), burrata met vijgen, crispy prosciutto","qty":1,"unitPrice":450,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q4', 'auto', 'portal_demo', 'Demo: achteraf betalen, getekend.'
);

-- 5. Twee offerteversies (bruidstaart, met en zonder sweettable), nog niet getekend.
INSERT INTO deals (
	name, email, phone, source, event_date, event_date_text, location, guests,
	service_type, choice, status, offerte_verstuurd_op, geldig_tot,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	quote_versions, active_quote_id, portal_questions_mode, origin, notes
) VALUES (
	'[Demo] Mila & Daan', 'mila.demo@example.com', '+31 6 55 66 77 88', 'Google',
	'2027-08-21', '2027-08-21', 'Kasteel De Hooge Vuursche, Baarn', '110',
	'taart', 'Klassieke bruidstaart', 'offerte_verstuurd', current_date - 2, current_date + 12,
	'demo-5-twee-opties-bruidstaart', true, '2027-12-31', 'aanbetaling',
	'[{"id":"demo-q5a","version":"v1","label":"Klassieke bruidstaart, 110 personen","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-12-16T10:00:00.000Z","date":"2026-12-16","eventDate":"2027-08-21","validUntil":"2026-12-30","amount":null,"recipient":{"name":"Mila & Daan","company":"","address":""},"lineItems":[{"description":"Klassieke bruidstaart, 4 lagen, 110 personen","qty":110,"unitPrice":11.5,"btwRate":9,"discountPct":0},{"description":"Verse bloemen op de taart","qty":1,"unitPrice":45,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""},{"id":"demo-q5b","version":"v2","label":"Bruidstaart + sweettable","kind":"offerte","active":false,"hiddenForClient":false,"createdAt":"2026-12-16T11:00:00.000Z","date":"2026-12-16","eventDate":"2027-08-21","validUntil":"2026-12-30","amount":null,"recipient":{"name":"Mila & Daan","company":"","address":""},"lineItems":[{"description":"Klassieke bruidstaart, 3 lagen, 80 personen","qty":80,"unitPrice":11.5,"btwRate":9,"discountPct":0},{"description":"Sweettable voor 110 personen","qty":1,"unitPrice":395,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q5a', 'auto', 'portal_demo', 'Demo: twee opties, nog niet getekend.'
);

-- 6. Volledig draaiboek met een eigen bericht en een uitgewerkte planning.
INSERT INTO deals (
	name, email, event_date, event_date_text, location, guests, serving_time, service_type, choice,
	status, offerte_verstuurd_op, geldig_tot, geaccepteerd_op,
	acceptance_token, acceptance_enabled, acceptance_expires_at, payment_term,
	accepted_terms_at, accepted_terms_version, accepted_by_name, accepted_at_location,
	deposit_status, quote_versions, active_quote_id, portal_questions_mode,
	ops_json, ops_completed_at, draaiboek, origin, notes
) VALUES (
	'[Demo] Noor & Jasper', 'noor.demo@example.com', '2027-06-19', '2027-06-19',
	'Landgoed De Lindenhof, Hilversum', '50', '16:00', 'taart', 'Tiramisutaart',
	'geaccepteerd', '2026-11-28', '2026-12-28', '2026-12-03',
	'demo-6-volledig-draaiboek', true, '2027-07-19T23:59:59.999Z', 'aanbetaling',
	'2026-12-03T11:00:00Z', '2026-07-02-v1', 'Noor de Wit', 'Hilversum',
	'paid',
	'[{"id":"demo-q6","version":"v1","label":"Tiramisutaart voor 50 gasten","kind":"offerte","active":true,"hiddenForClient":false,"createdAt":"2026-11-28T10:00:00.000Z","date":"2026-11-28","eventDate":"2027-06-19","validUntil":"2026-12-28","recipient":{"name":"Noor & Jasper","company":"","address":""},"lineItems":[{"description":"Tiramisutaart voor 50 gasten, op locatie opgebouwd","qty":1,"unitPrice":475,"btwRate":9,"discountPct":0}],"discountMode":"pct","discountValue":0,"notes":"","terms":"","footerNote":""}]',
	'demo-q6', 'auto',
	'{
		"dayContact":"Ceremoniemeester Iris (zus van Noor) · 06 00 00 00 00\nLocatiecoördinator Daan · 06 00 00 00 01",
		"venueAccess":"Landgoed De Lindenhof, Lindenhoflaan 12, Hilversum. Vanaf 14.45 uur is het zijhek open. Bel Iris bij aankomst. Je kunt bij de keukendeur uitladen en daarna parkeren naast de boomgaard.",
		"setupSpot":"In de serre staat een stevige tafel van 180 × 80 cm bij het raam, met een stopcontact ernaast. Daan houdt een plank in de koeling vrij en zorgt voor bordjes en vorkjes.",
		"servingMoment":"We willen om 16.00 uur samen de cacao strooien en de taart aansnijden. Iris geeft een seintje als de fotograaf er is. Bij regen blijven we in de serre.",
		"guestsDietary":"50 gasten, inclusief het bruidspaar. Voor 3 gasten graag een apart alcoholvrij schaaltje. Iris wijst hen aan bij het uitserveren. Verder zijn er geen dieetwensen of allergieën doorgegeven."
	}', now() - interval '2 days',
	jsonb_build_object(
		'savedAt', now() - interval '1 day',
		'attendance', 'charlotte',
		'note', 'Noor en Jasper, we nemen het sjabloon met jullie namen mee. We leggen twee zeefjes klaar, zodat jullie samen de cacao kunnen strooien.',
		'edits', jsonb_build_array(jsonb_build_object(
			'key', 'servingMoment',
			'source', 'We willen om 16.00 uur samen de cacao strooien en de taart aansnijden. Iris geeft een seintje als de fotograaf er is. Bij regen blijven we in de serre.',
			'text', E'14.45 · Aankomst bij het zijhek. Iris vangt ons op.\n15.15 · We bouwen de tiramisutaart op in de serre.\n15.50 · Iris haalt het bruidspaar en de fotograaf naar het terras. Bij regen verzamelen we in de serre.\n16.00 · Op het teken van Iris strooien Noor en Jasper samen de cacao en snijden ze de taart aan.\n16.10 · Daan en zijn team delen de taart uit.'
		))
	)::text, 'portal_demo', 'Demo: volledig draaiboek met fictieve gegevens.'
);

COMMIT;

SELECT name, status, acceptance_token FROM deals WHERE origin = 'portal_demo' ORDER BY acceptance_token;
