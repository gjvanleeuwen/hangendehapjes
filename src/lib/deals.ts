import type { DraaiboekEdits } from '$lib/draaiboek';
// Client-safe deal types, constants and pure helpers. No DB imports here so it
// can be used from both server code and Svelte components. The actual database
// access lives in $lib/server/deals.ts.
import { calcTotals, round2 } from '$lib/admin/calc';
import type { DocumentState } from '$lib/admin/types';

export const DEAL_STATUSES = [
	'nieuw',
	'offerte_verstuurd',
	'in_optie',
	'geaccepteerd',
	'geleverd',
	'factuur_verstuurd',
	'afgerond',
	'afgewezen',
	'afgewezen_intern'
] as const;

export type DealStatus = (typeof DEAL_STATUSES)[number];

export const STATUS_LABELS: Record<DealStatus, string> = {
	nieuw: 'Nieuw',
	offerte_verstuurd: 'Offerte verstuurd',
	in_optie: 'In optie',
	geaccepteerd: 'Geaccepteerd',
	geleverd: 'Geleverd', // event is geweest
	factuur_verstuurd: 'Factuur verstuurd',
	// Stored as 'afgerond' (the old catch-all "klaar" status) so existing rows
	// need no migration: the last step of a booking is now "fully paid".
	afgerond: 'Betaald (afgerond)',
	afgewezen: 'Afgewezen (klant)', // klant wilde niet / koos iemand anders
	afgewezen_intern: 'Afgewezen (wij)' // wij konden niet — geen capaciteit / datum bezet
};

// A booking, from yes to fully paid. Every one of these counts as won.
export const WON_STATUSES = ['geaccepteerd', 'geleverd', 'factuur_verstuurd', 'afgerond'] as const;

// Why a client said no. One click in the admin; the funnel report groups on it.
export const LOST_REASONS = [
	'',
	'prijs',
	'andere_leverancier',
	'datum_vervallen',
	'geen_reactie',
	'anders'
] as const;
export type LostReason = (typeof LOST_REASONS)[number];
export const LOST_REASON_LABELS: Record<LostReason, string> = {
	'': 'Onbekend',
	prijs: 'Te duur',
	andere_leverancier: 'Andere leverancier gekozen',
	datum_vervallen: 'Feest gaat niet door / datum veranderd',
	geen_reactie: 'Geen reactie meer',
	anders: 'Anders (zie notitie)'
};

// Why WE said no ('afgewezen_intern'). Stored in the same lost_reason column;
// the funnel report only reads it for 'afgewezen' (klant), so these never mix
// into the "why do clients say no" numbers.
export const DECLINE_REASONS = [
	'',
	'datum_bezet',
	'geen_capaciteit',
	'te_ver',
	'te_klein',
	'past_niet',
	'anders'
] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];
export const DECLINE_REASON_LABELS: Record<DeclineReason, string> = {
	'': 'Onbekend',
	datum_bezet: 'Datum al bezet',
	geen_capaciteit: 'Geen tijd of capaciteit',
	te_ver: 'Te ver weg',
	te_klein: 'Te klein voor ons',
	past_niet: 'Past niet bij ons',
	anders: 'Anders (zie notitie)'
};

/** Every value the lost_reason column may hold. */
export const ALL_REASONS: readonly string[] = [...new Set([...LOST_REASONS, ...DECLINE_REASONS])];

/** The reasons that fit a status: client reasons, our reasons, or none. */
export function reasonOptions(status: string): { value: string; label: string }[] {
	if (status === 'afgewezen')
		return LOST_REASONS.map((r) => ({ value: r, label: LOST_REASON_LABELS[r] }));
	if (status === 'afgewezen_intern')
		return DECLINE_REASONS.map((r) => ({ value: r, label: DECLINE_REASON_LABELS[r] }));
	return [];
}

/** True when the stored reason belongs to this status's list. */
export const isValidReason = (status: string, reason: string) =>
	!!reason && reasonOptions(status).some((o) => o.value === reason);

/** A rejected deal (either way) that still has no fitting reason. */
export const needsReason = (d: Pick<Deal, 'status' | 'lostReason'>) =>
	(d.status === 'afgewezen' || d.status === 'afgewezen_intern') &&
	!isValidReason(d.status, d.lostReason);

// How likely an open deal is to book. A gut feeling, set by hand. The weights
// turn it into a weighted pipeline value on the dashboard.
export const KANS_LEVELS = ['', 'laag', 'midden', 'hoog'] as const;
export type Kans = (typeof KANS_LEVELS)[number];
export const KANS_LABELS: Record<Kans, string> = {
	'': 'Kans?',
	laag: 'Laag',
	midden: 'Midden',
	hoog: 'Hoog'
};
export const KANS_WEIGHTS: Record<Kans, number> = { '': 0.5, laag: 0.2, midden: 0.5, hoog: 0.8 };
export const kansOf = (d: Pick<Deal, 'kans'>): Kans =>
	(KANS_LEVELS as readonly string[]).includes(d.kans) ? (d.kans as Kans) : '';

// Days between follow-up steps on an open offerte: herinnering 1 this long after
// sending, herinnering 2 after that, then bellen.
export const FOLLOW_UP_DAYS = 7;

export type Deal = {
	id: string;
	createdAt: string; // ISO timestamp
	updatedAt: string; // ISO timestamp
	name: string;
	email: string;
	phone: string;
	source: string; // what the lead said in the form ("Hoe ons gevonden")
	attribution: string; // our corrected/known bucket for funnel analysis
	firstTouch: string; // JSON {first,last} touch the site captured at submit ('' for manual rows)
	eventDate: string | null; // YYYY-MM-DD
	eventDateText: string; // original free-text date (e.g. "ergens in september")
	location: string;
	guests: string;
	serviceType: string;
	choice: string;
	dagdeel: string;
	servingTime: string;
	status: DealStatus;
	offerteAmount: number | null; // total the client pays, incl. BTW
	btwAmount: number | null; // BTW (VAT) portion of the offerte
	costs: number | null; // our costs excl. BTW (ingredients, travel, rentals…)
	timeSpent: Record<string, number>; // hours per process phase (see TIME_PHASES)
	offerteVerstuurdOp: string | null; // YYYY-MM-DD
	geldigTot: string | null; // Last day of the event-date hold, not a price expiry.
	geaccepteerdOp: string | null; // YYYY-MM-DD
	firstReplyOn: string | null; // YYYY-MM-DD, our first answer (auto-stamped when leaving 'nieuw')
	afgewezenOp: string | null; // YYYY-MM-DD, client said no (auto-stamped on 'afgewezen')
	factuurVerstuurdOp: string | null; // YYYY-MM-DD (auto-stamped on 'factuur_verstuurd')
	betaaldOp: string | null; // YYYY-MM-DD, fully paid (auto-stamped on 'afgerond')
	// Chasing an open offerte: two reminders, then a call to close it out.
	herinnering1Op: string | null; // YYYY-MM-DD
	herinnering2Op: string | null; // YYYY-MM-DD
	gebeldOp: string | null; // YYYY-MM-DD
	kans: string; // one of KANS_LEVELS: our gut feeling this one books
	draaiboek: DraaiboekEdits;
	eventSheet: Record<string, unknown>; // saved edits of the printable event sheet
	lostReason: string; // one of LOST_REASONS
	acceptanceToken: string;
	acceptanceEnabled: boolean;
	acceptanceExpiresAt: string | null; // ISO timestamp
	acceptedTermsAt: string | null; // ISO timestamp
	acceptedTermsVersion: string;
	acceptedByName: string;
	acceptedAtLocation: string;
	// Session of the person who actually signed, captured once and frozen with
	// the rest of the acceptance evidence. Deliberately not shared with the
	// practical-info trail below: that one changes every time someone edits a
	// detail, and overwriting it would destroy the record of who signed.
	acceptedIp: string;
	acceptedUserAgent: string;
	acceptanceSnapshot: Record<string, unknown>;
	paymentTerm: PaymentTerm;
	prepaymentAmount: number | null;
	prepaymentLink: string;
	prepaymentStatus: string;
	depositAmount: number | null;
	depositLink: string;
	depositStatus: string;
	finalPaymentAmount: number | null;
	finalPaymentLink: string;
	finalPaymentStatus: string;
	/** Mollie payment link ids (pl_…) behind the links above, '' when pasted by hand. */
	depositMollieId: string;
	finalPaymentMollieId: string;
	quoteVersions: QuoteVersion[];
	invoices: InvoiceRecord[]; // facturen we put in the klantportaal
	activeQuoteId: string;
	portalQuestionsEnabled: boolean;
	/** When the practical questions show in the portal; see questionsOpen(). */
	portalQuestionsMode: QuestionsMode;
	portalNote: string; // free note shown to the client in the portal
	opsQuestions: OpsQuestion[];
	opsJson: Record<string, string>;
	opsCompletedAt: string | null; // ISO timestamp of the last practical-info save
	opsAudit: OpsAuditEntry[];
	message: string;
	notes: string; // internal only — never leaves the admin
	origin: string; // 'contact_form' | 'manual'
	// Meta Conversions API (see $lib/server/meta-capi). Consent null = never send.
	metaConsentAt: string | null; // ISO timestamp the box was ticked on the form
	metaLeadSentAt: string | null; // ISO timestamp Meta accepted the Lead event
	metaPurchaseSentAt: string | null; // ISO timestamp Meta accepted the Purchase event
};

export type DealInput = {
	name: string;
	email?: string;
	phone?: string;
	source?: string;
	attribution?: string;
	firstTouch?: string;
	eventDate?: string | null;
	eventDateText?: string;
	location?: string;
	guests?: string;
	serviceType?: string;
	choice?: string;
	dagdeel?: string;
	servingTime?: string;
	status?: DealStatus;
	offerteAmount?: number | null;
	btwAmount?: number | null;
	costs?: number | null;
	timeSpent?: Record<string, number>;
	offerteVerstuurdOp?: string | null;
	geldigTot?: string | null;
	geaccepteerdOp?: string | null;
	firstReplyOn?: string | null;
	afgewezenOp?: string | null;
	factuurVerstuurdOp?: string | null;
	betaaldOp?: string | null;
	herinnering1Op?: string | null;
	herinnering2Op?: string | null;
	gebeldOp?: string | null;
	kans?: string;
	draaiboek?: DraaiboekEdits;
	eventSheet?: Record<string, unknown>;
	lostReason?: string;
	acceptanceToken?: string;
	acceptanceEnabled?: boolean;
	acceptanceExpiresAt?: string | null;
	acceptedTermsAt?: string | null;
	acceptedTermsVersion?: string;
	acceptedByName?: string;
	acceptedAtLocation?: string;
	acceptedIp?: string;
	acceptedUserAgent?: string;
	acceptanceSnapshot?: Record<string, unknown>;
	paymentTerm?: PaymentTerm;
	prepaymentAmount?: number | null;
	prepaymentLink?: string;
	prepaymentStatus?: string;
	depositAmount?: number | null;
	depositLink?: string;
	depositStatus?: string;
	finalPaymentAmount?: number | null;
	finalPaymentLink?: string;
	finalPaymentStatus?: string;
	depositMollieId?: string;
	finalPaymentMollieId?: string;
	quoteVersions?: QuoteVersion[];
	invoices?: InvoiceRecord[];
	activeQuoteId?: string;
	portalQuestionsEnabled?: boolean;
	portalQuestionsMode?: QuestionsMode;
	portalNote?: string;
	opsQuestions?: OpsQuestion[];
	opsJson?: Record<string, string>;
	opsCompletedAt?: string | null;
	opsAudit?: OpsAuditEntry[];
	message?: string;
	notes?: string;
	origin?: string;
	metaConsentAt?: string | null;
	metaLeadSentAt?: string | null;
	metaPurchaseSentAt?: string | null;
	createdAt?: string | null; // backfill override for past aanvragen
};

export const TERMS_VERSION = '2026-12-20-v4';

export type QuoteLineItem = {
	description: string;
	qty: number;
	unitPrice: number;
	btwRate: 0 | 9 | 21 | 'none';
	discountPct: number;
};

export type QuoteVersion = {
	id: string;
	version: string;
	label: string;
	kind: 'offerte';
	active: boolean;
	// Keeps an older revision out of the client portal without deleting it, so
	// we retain our own history. Never applies to the active quote — that one is
	// the offer being accepted and is always shown.
	hiddenForClient: boolean;
	createdAt: string;
	date: string;
	eventDate: string;
	validUntil: string;
	amount: number | null;
	recipient: {
		name: string;
		company: string;
		address: string;
	};
	lineItems: QuoteLineItem[];
	discountMode: 'pct' | 'amount';
	discountValue: number;
	costs: number | null;
	timeSpent: Record<string, number>;
	notes: string;
	terms: string;
	footerNote: string;
};

export function normalizeQuoteVersions(value: unknown): QuoteVersion[] {
	if (!Array.isArray(value)) return [];
	const out: QuoteVersion[] = [];
	const seen = new Set<string>();

	for (const raw of value) {
		if (!raw || typeof raw !== 'object') continue;
		const r = raw as Record<string, unknown>;
		const id = String(r.id ?? '')
			.trim()
			.slice(0, 80);
		if (!id || seen.has(id)) continue;
		const lineItems = Array.isArray(r.lineItems)
			? r.lineItems
					.map((item) => {
						const i = item as Record<string, unknown>;
						const rate: QuoteLineItem['btwRate'] =
							i.btwRate === 0 || i.btwRate === 9 || i.btwRate === 21 ? i.btwRate : 'none';
						return {
							description: String(i.description ?? '').slice(0, 500),
							qty: Number(i.qty) || 0,
							unitPrice: Number(i.unitPrice) || 0,
							btwRate: rate,
							discountPct: Number(i.discountPct) || 0
						};
					})
					.filter((item) => item.description || item.qty || item.unitPrice)
			: [];

		out.push({
			id,
			version:
				String(r.version ?? '')
					.trim()
					.slice(0, 40) || `v${out.length + 1}`,
			label:
				String(r.label ?? '')
					.trim()
					.slice(0, 120) || 'Offerte',
			kind: 'offerte',
			active: Boolean(r.active),
			// Absent on versions stored before this field existed → visible, so
			// migrating never silently pulls a quote out from under a client.
			hiddenForClient: r.hiddenForClient === true,
			createdAt: String(r.createdAt ?? new Date().toISOString()),
			date: String(r.date ?? '').slice(0, 10),
			eventDate: String(r.eventDate ?? '').slice(0, 10),
			validUntil: String(r.validUntil ?? '').slice(0, 10),
			amount: r.amount == null ? null : Number(r.amount),
			recipient: {
				name: String((r.recipient as Record<string, unknown> | undefined)?.name ?? '').slice(
					0,
					160
				),
				company: String((r.recipient as Record<string, unknown> | undefined)?.company ?? '').slice(
					0,
					160
				),
				address: String((r.recipient as Record<string, unknown> | undefined)?.address ?? '').slice(
					0,
					1000
				)
			},
			lineItems,
			discountMode: r.discountMode === 'amount' ? 'amount' : 'pct',
			discountValue: Number(r.discountValue) || 0,
			costs: r.costs == null ? null : Number(r.costs),
			timeSpent:
				r.timeSpent && typeof r.timeSpent === 'object'
					? Object.fromEntries(
							Object.entries(r.timeSpent as Record<string, unknown>)
								.map(([key, value]): [string, number] => [key, Number(value) || 0])
								.filter(([, value]) => value > 0)
						)
					: {},
			notes: String(r.notes ?? '').slice(0, 5000),
			terms: String(r.terms ?? '').slice(0, 5000),
			footerNote: String(r.footerNote ?? '').slice(0, 1000)
		});
		seen.add(id);
	}

	return out;
}

/**
 * A factuur saved on the deal and shown in the klantportaal. We keep the whole
 * document as it was when saved, so the portal shows exactly that factuur even
 * if we change our defaults later. Keyed by factuurnummer: saving the same
 * number again replaces it.
 */
export type InvoiceRecord = {
	id: string;
	number: string;
	createdAt: string; // ISO
	amountDue: number; // what this factuur asks the client to pay
	doc: DocumentState;
};

export function normalizeInvoices(value: unknown): InvoiceRecord[] {
	if (!Array.isArray(value)) return [];
	const out: InvoiceRecord[] = [];
	for (const raw of value) {
		if (!raw || typeof raw !== 'object') continue;
		const r = raw as Record<string, unknown>;
		const doc = r.doc as DocumentState | undefined;
		const number = String(r.number ?? '').slice(0, 40);
		if (!number || !doc || typeof doc !== 'object' || !Array.isArray(doc.lineItems)) continue;
		out.push({
			id: String(r.id ?? number).slice(0, 80),
			number,
			createdAt: String(r.createdAt ?? new Date().toISOString()),
			amountDue: Number(r.amountDue) || 0,
			doc: { ...doc, kind: 'factuur' }
		});
	}
	return out;
}

/** Which payment a factuur settles, to show its paid state in the portal. */
export const invoicePaymentStatus = (
	inv: InvoiceRecord,
	d: Pick<Deal, 'depositStatus' | 'finalPaymentStatus'>
) => (inv.doc.invoiceType === 'aanbetaling' ? d.depositStatus : d.finalPaymentStatus);

export function activeQuoteOf(
	deal: Pick<Deal, 'quoteVersions' | 'activeQuoteId'>
): QuoteVersion | null {
	return (
		deal.quoteVersions.find((q) => q.id === deal.activeQuoteId) ??
		deal.quoteVersions.find((q) => q.active) ??
		null
	);
}

/**
 * The versions a client is allowed to see. The active quote always survives the
 * filter — hiding the offer that is being accepted would leave the portal with
 * nothing to accept. Everything else obeys its `hiddenForClient` flag.
 *
 * This has to run server-side: `load` serializes whatever it returns into the
 * page payload, so a version filtered out only in the template would still sit
 * in the HTML with its line items and amounts readable.
 */
export function clientVisibleQuotes(
	deal: Pick<Deal, 'quoteVersions' | 'activeQuoteId'>
): QuoteVersion[] {
	const active = activeQuoteOf(deal);
	return deal.quoteVersions.filter((q) => q.id === active?.id || !q.hiddenForClient);
}

/**
 * Client-facing view of a quote: strips the internal-only fields (our cost
 * basis and logged hours) that must never reach a customer. Everything a
 * SvelteKit `load` returns is serialized into the page payload, so the filter
 * has to happen server-side before the quote leaves the endpoint. Only ever
 * hand a `PublicQuoteVersion` to the public `/offerte/[token]` routes.
 */
export type PublicQuoteVersion = Omit<QuoteVersion, 'costs' | 'timeSpent'>;

export function toPublicQuote(quote: QuoteVersion): PublicQuoteVersion {
	const { costs, timeSpent, ...pub } = quote;
	return pub;
}

export function quoteDealFields(
	quote: QuoteVersion,
	paymentTerm: PaymentTerm = 'aanbetaling'
): Partial<DealInput> {
	const totals = calcTotals(quote.lineItems, {
		mode: quote.discountMode,
		value: quote.discountValue
	});
	const btwAmount = round2(totals.btwGroups.reduce((sum, group) => sum + group.tax, 0));
	const depositAmount = round2(totals.total * 0.5);
	const fields: Partial<DealInput> = {
		offerteAmount: totals.total,
		btwAmount,
		prepaymentAmount: depositAmount,
		depositAmount,
		finalPaymentAmount:
			paymentTerm === 'achteraf' ? totals.total : round2(totals.total - depositAmount)
	};

	if (quote.costs != null && Number.isFinite(quote.costs)) fields.costs = quote.costs;
	if (Object.keys(quote.timeSpent).length > 0) fields.timeSpent = quote.timeSpent;
	if (quote.eventDate) fields.eventDate = quote.eventDate;
	if (quote.validUntil) fields.geldigTot = quote.validUntil;

	return fields;
}

export const PREPAYMENT_STATUSES = ['not_sent', 'sent', 'paid', 'waived'] as const;

export type PrepaymentStatus = (typeof PREPAYMENT_STATUSES)[number];

export const PREPAYMENT_STATUS_LABELS: Record<PrepaymentStatus, string> = {
	not_sent: 'Niet verstuurd',
	sent: 'Verstuurd',
	paid: 'Betaald',
	waived: 'Niet nodig'
};

/**
 * How the client pays. `aanbetaling` is the default: 50% up front and the
 * booking only becomes definitive once we have it. `achteraf` is for the deals
 * where we skip the vooruitbetaling entirely and invoice after the event; the
 * commitment is identical, only the moment of paying moves.
 */
export const PAYMENT_TERMS = ['aanbetaling', 'achteraf'] as const;
export type PaymentTerm = (typeof PAYMENT_TERMS)[number];

export const PAYMENT_TERM_LABELS: Record<PaymentTerm, string> = {
	aanbetaling: 'Aanbetaling vooraf (50%)',
	achteraf: 'Achteraf betalen (geen aanbetaling)'
};

export function normalizePaymentTerm(value: unknown): PaymentTerm {
	const s = String(value ?? '');
	return (PAYMENT_TERMS as readonly string[]).includes(s) ? (s as PaymentTerm) : 'aanbetaling';
}

// A waived deposit also means there is no upfront payment to agree to.
export function portalPaymentTerm(deal: Pick<Deal, 'paymentTerm' | 'depositStatus'>): PaymentTerm {
	return deal.depositStatus === 'waived' ? 'achteraf' : deal.paymentTerm;
}

/**
 * The lines a client ticks the akkoord box for.
 *
 * Single source of truth on purpose: the portal renders exactly these lines and
 * the acceptance snapshot freezes exactly these lines. If the two could drift,
 * our evidence of what someone agreed to would stop matching what they were
 * actually shown, which is the one thing a signature record must never do.
 */
export function termsSummaryFor(paymentTerm: PaymentTerm): string[] {
	return [
		paymentTerm === 'achteraf'
			? 'Ik ga akkoord met de offerte, de algemene voorwaarden en betaling na het feest.'
			: 'Ik ga akkoord met de offerte, de algemene voorwaarden en de aanbetaling van 50%.',
		'Door dit formulier te verzenden plaats ik mijn digitale handtekening.'
	];
}

/**
 * The phrase inside the summary that the portal turns into a link to /terms.
 * Both variants contain it exactly once, which lets the checkbox render as one
 * flowing paragraph with an inline link while still being, character for
 * character, the text `termsSummaryFor` hands the snapshot.
 */
export const TERMS_LINK_PHRASE = 'algemene voorwaarden';

export type OpsQuestion = {
	key: string;
	label: string;
	enabled: boolean;
};

/**
 * One practical-info save from the portal.
 *
 * This is a running log, not a signature. The akkoord is a single legal event
 * with one timestamp, one snapshot and one IP; the practical details behind it
 * stay editable and get touched repeatedly, often by someone else entirely (a
 * ceremoniemeester filling in the venue details weeks later). Keeping the two
 * apart means a later edit can never overwrite, backdate or muddy the evidence
 * of who agreed to what.
 */
export type OpsAuditEntry = {
	savedAt: string; // ISO timestamp
	ip: string;
	userAgent: string;
	keys: string[]; // which questions that particular save submitted
};

// Bounded: the portal link stays live for the whole run-up to an event, and an
// unbounded log would grow the row every time someone tweaks a detail.
export const OPS_AUDIT_LIMIT = 20;

export function normalizeOpsAudit(value: unknown): OpsAuditEntry[] {
	if (!Array.isArray(value)) return [];

	const out: OpsAuditEntry[] = [];
	for (const raw of value) {
		if (!raw || typeof raw !== 'object') continue;
		const r = raw as Record<string, unknown>;
		const savedAt = String(r.savedAt ?? '').slice(0, 40);
		if (!savedAt) continue;
		out.push({
			savedAt,
			ip: String(r.ip ?? '').slice(0, 60),
			userAgent: String(r.userAgent ?? '').slice(0, 400),
			keys: Array.isArray(r.keys) ? r.keys.slice(0, 60).map((k) => String(k).slice(0, 60)) : []
		});
	}

	// Oldest entries fall off the front, so the most recent saves are the ones
	// we keep.
	return out.slice(-OPS_AUDIT_LIMIT);
}

// Five questions, in our own voice. This is the starting point for a new deal,
// not a checklist to work through: per deal you can disable, reword or add
// questions in admin. Keep it short — a portal with seventeen open text fields
// reads like homework and gets abandoned halfway.
export const OPS_QUESTIONS = [
	{
		key: 'dayContact',
		label:
			'Wat zijn de contactgegevens van de ceremoniemeester of contactpersoon voor op de dag zelf?'
	},
	{
		key: 'venueAccess',
		label:
			'Wat is het adres van de locatie en vanaf hoe laat kunnen wij er terecht om op te bouwen?'
	},
	{
		key: 'setupSpot',
		label: 'Is er een plekje en een stroompunt waar wij gebruik van kunnen maken?'
	},
	{
		key: 'servingMoment',
		label:
			'Wat is de gewenste serveertijd en moeten wij ergens rekening mee houden, zoals wachten op een specifieke gast of opbouwen buiten zicht?'
	},
	{
		key: 'guestsDietary',
		label: 'Weet je het definitieve aantal gasten al en zijn er allergieën of dieetwensen?'
	}
] as const;

export const DEFAULT_OPS_QUESTIONS: OpsQuestion[] = OPS_QUESTIONS.map((q) => ({
	...q,
	enabled: true
}));

/**
 * A stored per-deal question list wins outright — we never merge the defaults
 * back in. Merging would silently push newly added default questions into
 * portals that are already live (and re-add ones that were deliberately
 * removed), so a deal's configured list is treated as the complete list. The
 * defaults are only a starting point for deals that have none yet.
 */
export function normalizeOpsQuestions(value: unknown): OpsQuestion[] {
	if (!Array.isArray(value) || value.length === 0) return DEFAULT_OPS_QUESTIONS;

	const out: OpsQuestion[] = [];
	const seen = new Set<string>();

	for (const raw of value) {
		if (!raw || typeof raw !== 'object') continue;
		const r = raw as Record<string, unknown>;
		const key = String(r.key ?? '')
			.trim()
			.replace(/[^a-zA-Z0-9_-]/g, '')
			.slice(0, 60);
		const label = String(r.label ?? '')
			.trim()
			.slice(0, 240);
		if (!key || !label || seen.has(key)) continue;
		out.push({ key, label, enabled: r.enabled !== false });
		seen.add(key);
	}

	return out.length > 0 ? out : DEFAULT_OPS_QUESTIONS;
}

export const isOfferteSent = (d: Pick<Deal, 'status' | 'offerteVerstuurdOp'>) =>
	// Deals we declined ourselves don't belong in the conversion funnel — losing
	// them is our choice (capacity/date), not a failure to convert the client.
	d.status !== 'afgewezen_intern' &&
	(!!d.offerteVerstuurdOp ||
		d.status === 'offerte_verstuurd' ||
		d.status === 'in_optie' ||
		isWon(d));

export const isWon = (d: Pick<Deal, 'status'>) =>
	(WON_STATUSES as readonly string[]).includes(d.status);

// Offerte out, awaiting a final yes/no — counts toward "pending sales".
export const isPending = (d: Pick<Deal, 'status'>) =>
	d.status === 'offerte_verstuurd' || d.status === 'in_optie';

// Shown on the agenda calendar / ICS feed (a provisional hold or a real booking).
export const isCalendarEvent = (d: Pick<Deal, 'status'>) => d.status === 'in_optie' || isWon(d);

// Prefer our corrected attribution bucket; fall back to what the lead said.
export const effectiveSource = (d: Pick<Deal, 'source' | 'attribution'>) =>
	d.attribution.trim() || d.source.trim() || 'Onbekend';

// The phases of one job, in order. Hours are logged per phase per deal so we
// can see where time actually goes and price future offertes accordingly.
export const TIME_PHASES = [
	{ key: 'offerte', label: 'Offerte & contact' },
	{ key: 'inkoop', label: 'Inkoop' },
	{ key: 'voorbereiding', label: 'Voorbereiding' },
	{ key: 'reizen', label: 'Reizen' },
	{ key: 'event', label: 'Op locatie' },
	{ key: 'afhandeling', label: 'Afhandeling' }
] as const;

export const totalHours = (d: Pick<Deal, 'timeSpent'>) =>
	Object.values(d.timeSpent).reduce((sum, h) => sum + (Number(h) || 0), 0);

// Revenue excl. BTW (what we actually keep before costs).
export const revenueExcl = (d: Pick<Deal, 'offerteAmount' | 'btwAmount'>) =>
	(d.offerteAmount ?? 0) - (d.btwAmount ?? 0);

// Take-home = revenue excl. BTW − our costs. The BTW is passed on to the tax
// office, so it's not ours; this is a management view, not a tax calculation.
export const dealTakeHome = (d: Pick<Deal, 'offerteAmount' | 'btwAmount' | 'costs'>) =>
	revenueExcl(d) - (d.costs ?? 0);

export type MonthMetric = {
	month: string; // YYYY-MM
	leads: number;
	offertes: number;
	won: number;
};

export type SourceMetric = {
	source: string;
	leads: number;
	won: number;
};

export type PhaseMetric = {
	phase: string;
	label: string;
	hours: number; // total logged across won deals
	deals: number; // how many won deals logged this phase
	avg: number; // hours / deals (0 if none)
};

export type Metrics = {
	total: number;
	offertes: number;
	won: number;
	lost: number;
	open: number;
	conversionPct: number; // won / offertes
	declinedByUs: number; // deals we turned down (capacity/date) — outside the funnel
	wonValue: number; // sum of offerteAmount for won deals (incl. BTW)
	pendingValue: number; // sum of offerteAmount for offertes still out (incl. in optie)
	pendingTakeHome: number; // potential take-home if all pending offertes land
	optieValue: number; // offerteAmount of deals specifically in optie
	optieTakeHome: number; // take-home of deals specifically in optie
	weightedPendingValue: number; // pendingValue weighted by each deal's kans
	vat: number; // BTW on won sales
	costs: number; // costs on won deals
	takeHome: number; // revenue excl. BTW − costs, over won deals
	hours: number; // hours logged across won deals
	hourly: number | null; // takeHome / hours
	byMonth: MonthMetric[];
	bySource: SourceMetric[];
	byPhase: PhaseMetric[];
};

/**
 * Pure funnel aggregation over a set of deals. Cohort view: a deal is counted
 * in the month its aanvraag came in (createdAt), so "of the X aanvragen this
 * month, Y became offertes and Z were won" reads correctly.
 */
export function computeMetrics(deals: Deal[], monthsBack = 6): Metrics {
	const offertes = deals.filter(isOfferteSent).length;
	const won = deals.filter(isWon).length;
	const lost = deals.filter((d) => d.status === 'afgewezen').length;
	const declinedByUs = deals.filter((d) => d.status === 'afgewezen_intern').length;
	const open = deals.filter(
		(d) => d.status === 'nieuw' || d.status === 'offerte_verstuurd' || d.status === 'in_optie'
	).length;
	const wonValue = deals.filter(isWon).reduce((sum, d) => sum + (d.offerteAmount ?? 0), 0);
	const pendingDeals = deals.filter(isPending);
	const pendingValue = pendingDeals.reduce((sum, d) => sum + (d.offerteAmount ?? 0), 0);
	const pendingTakeHome = pendingDeals.reduce((sum, d) => sum + dealTakeHome(d), 0);
	const optieDeals = deals.filter((d) => d.status === 'in_optie');
	const optieValue = optieDeals.reduce((sum, d) => sum + (d.offerteAmount ?? 0), 0);
	const optieTakeHome = optieDeals.reduce((sum, d) => sum + dealTakeHome(d), 0);
	const weightedPendingValue = pendingDeals.reduce(
		(sum, d) => sum + (d.offerteAmount ?? 0) * KANS_WEIGHTS[kansOf(d)],
		0
	);

	const months = new Map<string, MonthMetric>();
	for (const d of deals) {
		const month = d.createdAt.slice(0, 7);
		if (!month) continue;
		const m = months.get(month) ?? { month, leads: 0, offertes: 0, won: 0 };
		m.leads += 1;
		if (isOfferteSent(d)) m.offertes += 1;
		if (isWon(d)) m.won += 1;
		months.set(month, m);
	}
	const byMonth = [...months.values()]
		.sort((a, b) => b.month.localeCompare(a.month))
		.slice(0, monthsBack);

	const sources = new Map<string, SourceMetric>();
	for (const d of deals) {
		const source = effectiveSource(d);
		const s = sources.get(source) ?? { source, leads: 0, won: 0 };
		s.leads += 1;
		if (isWon(d)) s.won += 1;
		sources.set(source, s);
	}
	const bySource = [...sources.values()].sort((a, b) => b.leads - a.leads);

	// Financial + time analysis is based on won deals (actually executed work).
	const wonDeals = deals.filter(isWon);
	const vat = wonDeals.reduce((sum, d) => sum + (d.btwAmount ?? 0), 0);
	const costs = wonDeals.reduce((sum, d) => sum + (d.costs ?? 0), 0);
	const takeHome = wonDeals.reduce((sum, d) => sum + dealTakeHome(d), 0);
	const hours = wonDeals.reduce((sum, d) => sum + totalHours(d), 0);

	const byPhase: PhaseMetric[] = TIME_PHASES.map((p) => {
		let h = 0;
		let count = 0;
		for (const d of wonDeals) {
			const v = Number(d.timeSpent[p.key]) || 0;
			if (v > 0) {
				h += v;
				count += 1;
			}
		}
		return { phase: p.key, label: p.label, hours: h, deals: count, avg: count ? h / count : 0 };
	});

	return {
		total: deals.length,
		offertes,
		won,
		lost,
		open,
		conversionPct: offertes ? Math.round((won / offertes) * 100) : 0,
		declinedByUs,
		wonValue,
		pendingValue,
		pendingTakeHome,
		optieValue,
		optieTakeHome,
		weightedPendingValue,
		vat,
		costs,
		takeHome,
		hours,
		hourly: hours > 0 ? takeHome / hours : null,
		byMonth,
		bySource,
		byPhase
	};
}

// ---------------------------------------------------------------------------
// Lead-trend significance — "is this dip real, or just small-numbers noise?"
//
// Leads are rare countable events, so instead of eyeballing "6 then 0" we ask:
// if the underlying lead rate were unchanged, how surprising is the split
// between the most-recent window and the one before it? Two equal-length
// windows under H0 (rate unchanged) split the leads 50/50, so this is an exact
// two-sided binomial (sign) test with p=0.5 — no libraries, no distribution
// assumptions beyond equal-length windows. Needs a real baseline to have power:
// a zero-period only clears p<0.05 once the prior window held >~4 leads.
// ---------------------------------------------------------------------------

export type LeadTrend = {
	windowDays: number;
	recent: number; // leads in the most recent window
	prior: number; // leads in the equal window before it
	total: number; // prior + recent
	direction: 'drop' | 'rise' | 'flat';
	pValue: number; // two-sided exact binomial p-value (H0: rate unchanged)
	verdict: 'significant' | 'suggestive' | 'noise' | 'insufficient';
};

/** Two-sided exact binomial p-value for observing `recent` of `n` under p=0.5. */
export function binomialTwoSidedP(recent: number, n: number): number {
	if (n <= 0) return 1;
	const lo = Math.min(recent, n - recent);
	let term = Math.pow(0.5, n); // P(X = 0)
	let cum = 0;
	for (let k = 0; k <= lo; k++) {
		cum += term;
		term = (term * (n - k)) / (k + 1); // advance to P(X = k+1)
	}
	return Math.min(1, 2 * cum);
}

/** Compare two equal-length lead counts and classify the change. */
export function leadDropTest(prior: number, recent: number, windowDays: number): LeadTrend {
	const total = prior + recent;
	const expected = total / 2;
	const direction = recent < expected ? 'drop' : recent > expected ? 'rise' : 'flat';
	const pValue = binomialTwoSidedP(recent, total);
	const verdict: LeadTrend['verdict'] =
		total < 5
			? 'insufficient'
			: pValue < 0.05
				? 'significant'
				: pValue < 0.1
					? 'suggestive'
					: 'noise';
	return { windowDays, recent, prior, total, direction, pValue, verdict };
}

/**
 * Bucket deals into the most-recent `windowDays` vs the equal window before it
 * and test the split. Suspected-spam captures (`contact_form_suspect`) are
 * excluded — they aren't real leads. `nowIso` is injected so this stays pure.
 */
export function periodLeadTrend(deals: Deal[], windowDays: number, nowIso: string): LeadTrend {
	const now = new Date(nowIso).getTime();
	const dayMs = 86_400_000;
	const recentStart = now - windowDays * dayMs;
	const priorStart = now - 2 * windowDays * dayMs;
	let recent = 0;
	let prior = 0;
	for (const d of deals) {
		if (d.origin === 'contact_form_suspect') continue;
		const t = new Date(d.createdAt).getTime();
		if (Number.isNaN(t)) continue;
		if (t >= recentStart && t < now) recent++;
		else if (t >= priorStart && t < recentStart) prior++;
	}
	return leadDropTest(prior, recent, windowDays);
}

/**
 * Returns a clean YYYY-MM-DD string if the input is a valid calendar date,
 * else null. Used to turn the contact form's free-text date field into a real
 * `date` column when possible (and to validate manual/backfill input).
 */
export function toDateOrNull(value: string | null | undefined): string | null {
	if (!value) return null;
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
	if (!m) return null;
	const [, y, mo, d] = m;
	const date = new Date(`${y}-${mo}-${d}T00:00:00Z`);
	if (Number.isNaN(date.getTime())) return null;
	// Reject overflow like 2026-02-31 that Date silently rolls forward.
	if (date.getUTCMonth() + 1 !== Number(mo) || date.getUTCDate() !== Number(d)) {
		return null;
	}
	return `${y}-${mo}-${d}`;
}

export const DATE_HOLD_DAYS = 30;

// The offer price survives the hold. Respect shorter agreed holds and never
// reserve a date beyond the event. Calendar arithmetic avoids DST shifts.
export function dateHoldUntil(
	sentOn: string | null,
	agreedUntil: string | null,
	eventDate: string | null
) {
	const start = toDateOrNull(sentOn);
	let until = toDateOrNull(agreedUntil);
	if (start) {
		const date = new Date(start + 'T00:00:00Z');
		date.setUTCDate(date.getUTCDate() + DATE_HOLD_DAYS);
		const limit = date.toISOString().slice(0, 10);
		if (!until || until > limit) until = limit;
	}
	return until && eventDate && eventDate < until ? eventDate : until;
}

export const PORTAL_DAYS_AFTER_EVENT = 30;

type PortalBooking = Pick<Deal, 'acceptedTermsAt' | 'geaccepteerdOp' | 'status'>;

// Digital signing and processing the booking in admin can happen days apart.
export const hasPortalAccord = (deal: PortalBooking) =>
	Boolean(deal.acceptedTermsAt || deal.geaccepteerdOp || isWon(deal));

export const portalCancelled = (deal: Pick<Deal, 'status'>) =>
	deal.status === 'afgewezen' || deal.status === 'afgewezen_intern';

type PortalDates = PortalBooking & Pick<Deal, 'eventDate' | 'acceptanceExpiresAt'>;

// Enforce the minimum on reads too, including links issued before this rule.
// Without an event date there is no safe cutoff for a booked portal yet.
export function portalExpiry(deal: PortalDates): string | null {
	const { acceptanceExpiresAt } = deal;
	if (!hasPortalAccord(deal)) return acceptanceExpiresAt;
	const eventDate = toDateOrNull(deal.eventDate);
	if (!eventDate) return null;
	const target = new Date(`${eventDate}T23:59:59.999Z`);
	target.setUTCDate(target.getUTCDate() + PORTAL_DAYS_AFTER_EVENT);
	return acceptanceExpiresAt && Date.parse(acceptanceExpiresAt) > target.getTime()
		? acceptanceExpiresAt
		: target.toISOString();
}

export function portalAccessible(
	deal: PortalDates & Pick<Deal, 'acceptanceEnabled'>,
	now = Date.now()
): boolean {
	if (!deal.acceptanceEnabled || portalCancelled(deal)) return false;
	const expiry = portalExpiry(deal);
	return !expiry || Date.parse(expiry) > now;
}

/**
 * When the practical questions open in the klantportaal. 'auto' waits until
 * the booking is firm: aanbetaling paid or not needed, or for achteraf the
 * akkoord. Venue details before a yes make the portal feel like admin.
 */
export const QUESTIONS_MODES = ['auto', 'altijd', 'uit'] as const;
export type QuestionsMode = (typeof QUESTIONS_MODES)[number];

export const QUESTIONS_MODE_LABELS: Record<QuestionsMode, string> = {
	auto: 'Automatisch na aanbetaling',
	altijd: 'Altijd tonen',
	uit: 'Verbergen'
};

export const normalizeQuestionsMode = (v: unknown): QuestionsMode =>
	(QUESTIONS_MODES as readonly unknown[]).includes(v) ? (v as QuestionsMode) : 'auto';

export function questionsOpen(
	d: Pick<Deal, 'portalQuestionsMode' | 'paymentTerm' | 'depositStatus' | 'acceptedTermsAt'>
): boolean {
	if (d.portalQuestionsMode === 'altijd') return true;
	if (d.portalQuestionsMode === 'uit') return false;
	if (d.paymentTerm === 'achteraf') return Boolean(d.acceptedTermsAt);
	return d.depositStatus === 'paid' || d.depositStatus === 'waived';
}
