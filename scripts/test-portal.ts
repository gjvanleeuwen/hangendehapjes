import assert from 'node:assert/strict';
import {
	dateHoldUntil,
	DEFAULT_OPS_QUESTIONS,
	normalizeQuoteVersions,
	questionsOpen,
	quoteDealFields,
	portalPaymentTerm,
	portalAccessible,
	portalExpiry,
	termsSummaryFor,
	TERMS_LINK_PHRASE
} from '../src/lib/deals';
import { draaiboekRows, publicDraaiboek, sheetTitle, parseDraaiboek } from '../src/lib/draaiboek';
import { portalProduct } from '../src/lib/portal-product';

const [quote] = normalizeQuoteVersions([
	{
		id: 'offer',
		lineItems: [{ qty: 1, unitPrice: 565, btwRate: 9 }]
	}
]);
const split = quoteDealFields(quote, 'aanbetaling');
assert.equal(split.offerteAmount, 615.85);
assert.equal(split.depositAmount, 307.93);
assert.equal(split.finalPaymentAmount, 307.92);
assert.equal(quoteDealFields(quote, 'achteraf').finalPaymentAmount, 615.85);

const pending = {
	portalQuestionsMode: 'auto',
	paymentTerm: 'aanbetaling',
	acceptedTermsAt: '2026-12-01',
	depositStatus: 'sent'
} as const;
// A signature can arrive long before the admin moves the deal to geaccepteerd.
const link = {
	status: 'offerte_verstuurd',
	acceptedTermsAt: null,
	geaccepteerdOp: null,
	acceptanceEnabled: true,
	acceptanceExpiresAt: '2026-12-10T23:59:59.999Z',
	eventDate: '2027-03-10'
} as const;
const signed = { ...link, acceptedTermsAt: '2026-12-03T08:30:00.000Z' };
const afterOffer = Date.parse('2026-12-20T12:00:00Z');
assert.equal(portalAccessible(link, afterOffer), false);
assert.equal(portalAccessible(link, Date.parse('2026-12-01T10:00:00Z')), true);
assert.equal(portalAccessible(signed, afterOffer), true);
assert.equal(portalExpiry(signed), '2027-04-09T23:59:59.999Z');
assert.equal(portalAccessible(signed, Date.parse('2027-04-09T23:59:59Z')), true);
assert.equal(portalAccessible(signed, Date.parse('2027-04-10T00:00:00Z')), false);
assert.equal(portalAccessible({ ...signed, eventDate: null }, afterOffer), true);
assert.equal(portalExpiry({ ...signed, eventDate: '2028-02-01' }), '2028-03-02T23:59:59.999Z');
assert.equal(
	portalExpiry({ ...signed, acceptanceExpiresAt: '2027-06-30T23:59:59.999Z' }),
	'2027-06-30T23:59:59.999Z'
);
assert.equal(portalAccessible({ ...link, status: 'geaccepteerd' }, afterOffer), true);
assert.equal(portalAccessible({ ...link, geaccepteerdOp: '2026-12-03' }, afterOffer), true);
assert.equal(portalAccessible({ ...signed, acceptanceEnabled: false }, afterOffer), false);
for (const status of ['afgewezen', 'afgewezen_intern'] as const) {
	assert.equal(portalAccessible({ ...signed, status }, afterOffer), false);
}

const depositTerms = termsSummaryFor(portalPaymentTerm(pending)).join(' ');
const laterTerms = termsSummaryFor(portalPaymentTerm({ ...pending, paymentTerm: 'achteraf' })).join(
	' '
);
assert.match(depositTerms, /aanbetaling van 50%/);
assert.match(laterTerms, /betaling na het feest/);
assert.doesNotMatch(laterTerms, /aanbetaling|50%/);
assert.equal(
	termsSummaryFor(portalPaymentTerm({ ...pending, depositStatus: 'waived' })).join(' '),
	laterTerms
);
for (const terms of [depositTerms, laterTerms]) {
	assert.equal(terms.split(TERMS_LINK_PHRASE).length, 2);
	assert.match(terms, /digitale handtekening/);
}
assert.equal(questionsOpen(pending), false);
assert.equal(questionsOpen({ ...pending, depositStatus: 'paid' }), true);
assert.equal(questionsOpen({ ...pending, paymentTerm: 'achteraf' }), true);
assert.equal(questionsOpen({ ...pending, paymentTerm: 'achteraf', acceptedTermsAt: null }), false);
assert.equal(
	questionsOpen({ ...pending, portalQuestionsMode: 'uit', depositStatus: 'paid' }),
	false
);
assert.equal(questionsOpen({ ...pending, portalQuestionsMode: 'altijd' }), true);
const tiramisuCake = portalProduct('Tiramisu Taart', 'taart');
assert.deepEqual(portalProduct('Tiramisu', 'taart'), tiramisuCake);
assert.match(tiramisuCake.planningText, /sjabloon/);
assert.match(tiramisuCake.eventText, /ter plekke.*samen.*cacao/);
const millefoglie = portalProduct('Italiaanse millefeuille', 'taart');
assert.deepEqual(portalProduct('Millefoglie bruidstaart', 'taart'), millefoglie);
assert.equal(millefoglie.href, '/blog/italiaanse-bruidstaart');
assert.match(millefoglie.planningText, /formaat.*fruit/);
assert.match(millefoglie.eventText, /ter plekke.*samen.*poedersuiker/);
const classic = portalProduct('Klassieke bruidstaart', 'taart');
const sweettable = portalProduct('Sweettable', 'taart');
assert.match(classic.planningText, /kleuren, bloemen/);
assert.equal(sweettable.planningText, classic.planningText);
assert.match(classic.eventText, /gestapeld/);
assert.match(sweettable.eventText, /sweettable/);
for (const choice of ['Tiramisu', 'Burrata', 'Tiramisu en burrata']) {
	const product = portalProduct(choice, 'hapjes');
	assert.match(product.eventText, /hangend/);
	assert.doesNotMatch(product.eventText, /taart|bezorgen/);
}

assert.equal(dateHoldUntil('2026-12-20', null, null), '2027-01-19');
assert.equal(dateHoldUntil('2026-12-20', '2026-12-31', null), '2026-12-31');
assert.equal(dateHoldUntil('2026-12-20', '2027-02-01', null), '2027-01-19');
assert.equal(dateHoldUntil('2026-12-20', null, '2027-01-03'), '2027-01-03');
assert.equal(dateHoldUntil(null, null, '2027-01-03'), null);
const sheetSource = {
	...pending,
	depositStatus: 'paid' as const,
	name: 'Test',
	choice: 'Burrata',
	location: 'Utrecht',
	servingTime: '16:00',
	guests: '50',
	eventDate: '2027-01-03',
	eventDateText: '',
	opsCompletedAt: '2026-12-20T08:30:00.000Z',
	opsQuestions: [
		...DEFAULT_OPS_QUESTIONS,
		{ key: 'other', label: 'Wat spreken we verder af?', enabled: true },
		{ key: 'hidden', label: 'Verborgen', enabled: false }
	],
	opsJson: { dayContact: '  ', hidden: 'privé', removed: 'oud' },
	eventSheet: { fields: { openPoints: 'intern' } },
	draaiboek: parseDraaiboek({})
};
assert.equal(publicDraaiboek(sheetSource), null);
assert.equal(parseDraaiboek({}).attendance, '');
assert.equal(parseDraaiboek({ attendance: 'unknown' }).attendance, '');
for (const attendance of ['charlotte', 'gijs', 'both']) {
	assert.equal(parseDraaiboek({ attendance }).attendance, attendance);
}
const answered = { ...sheetSource, opsJson: { ...sheetSource.opsJson, dayContact: 'Joost' } };
assert.deepEqual(publicDraaiboek(answered)?.rows, [
	{ label: 'Contact op de dag zelf', text: 'Joost' }
]);
assert.equal(publicDraaiboek({ ...answered, portalQuestionsMode: 'uit' }), null);
const edited = {
	...answered,
	draaiboek: parseDraaiboek({
		savedAt: '2026-12-20T23:15:00.000Z',
		attendance: 'charlotte',
		note: 'Om 16.30 uur',
		edits: [{ key: 'dayContact', source: 'Joost', text: 'Joost, planner' }]
	})
};
const sheet = publicDraaiboek(edited);
assert.ok(sheet);
assert.equal(sheet.servingTime, '16:00');
assert.equal(sheet.guests, '50');
assert.equal(sheet.rows[0].text, 'Joost, planner');
assert.equal(sheetTitle(sheet), 'Draaiboek - Test - 2026-12-21 00.15');
assert.doesNotMatch(JSON.stringify(sheet), /privé|intern|oud/);
const changed = {
	...edited,
	opsCompletedAt: '2026-12-22T09:10:00.000Z',
	opsJson: { dayContact: 'Sam', other: 'Buiten' }
};
assert.equal(draaiboekRows(changed)[0].previous, 'Joost, planner');
const latest = publicDraaiboek(changed);
assert.ok(latest);
assert.equal(latest.updatedAt, changed.opsCompletedAt);
assert.equal(latest.note, edited.draaiboek.note);
assert.equal(latest.attendance, 'charlotte');
assert.deepEqual(latest.rows, [
	{ label: 'Contact op de dag zelf', text: 'Sam' },
	{ label: 'Wat spreken we verder af?', text: 'Buiten' }
]);
assert.doesNotMatch(JSON.stringify(latest), /Joost/);
console.log('Portal checks passed');
