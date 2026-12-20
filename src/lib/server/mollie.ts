// Mollie betaallinks voor de aanbetaling en de eindbetaling van een deal.
//
// We gebruiken de Payment Links API en niet de Payments API: een gewone
// checkout verloopt na een kwartier, een betaallink blijft geldig tot hij
// betaald is, dus hij kan gewoon in een factuur of mail staan.
//
// Betaald of niet lezen we altijd zelf terug bij Mollie (paidAt op de link).
// De webhook is alleen een seintje om dat te doen, dus een nagemaakte webhook
// kan niets op betaald zetten.
import { env } from '$env/dynamic/private';
import { formatEUR } from '$lib/admin/calc';
import { getDeal, updateDeal, type Deal, type DealInput } from '$lib/server/deals';
import { escapeHtml, notifyInfo } from '$lib/server/notify';

const API = 'https://api.mollie.com/v2';

export const PAY_KINDS = ['deposit', 'final'] as const;
export type PayKind = (typeof PAY_KINDS)[number];

export const isPayKind = (v: unknown): v is PayKind =>
	(PAY_KINDS as readonly unknown[]).includes(v);

const KIND_LABEL: Record<PayKind, string> = { deposit: 'aanbetaling', final: 'eindbetaling' };

const FIELDS = {
	deposit: { link: 'depositLink', id: 'depositMollieId', status: 'depositStatus' },
	final: { link: 'finalPaymentLink', id: 'finalPaymentMollieId', status: 'finalPaymentStatus' }
} as const satisfies Record<PayKind, Record<string, keyof Deal & keyof DealInput>>;

function apiKey(): string | null {
	const key = env.MOLLIE_API_KEY;
	return key && !key.startsWith('replace-with') ? key : null;
}

export const isMollieConfigured = () => apiKey() !== null;

/** 'test' with a test_ key: links work, but no real money moves. */
export const mollieMode = (): 'test' | 'live' | null => {
	const key = apiKey();
	return key ? (key.startsWith('test_') ? 'test' : 'live') : null;
};

type MolliePaymentLink = {
	id: string;
	paidAt?: string | null;
	archived?: boolean;
	_links: { paymentLink: { href: string } };
};

async function mollie<T>(
	method: 'GET' | 'POST' | 'PATCH',
	path: string,
	body?: object
): Promise<T> {
	const key = apiKey();
	if (!key) throw new Error('MOLLIE_API_KEY ontbreekt.');
	const res = await fetch(`${API}${path}`, {
		method,
		headers: {
			Authorization: `Bearer ${key}`,
			...(body ? { 'Content-Type': 'application/json' } : {})
		},
		body: body ? JSON.stringify(body) : undefined,
		// The portal waits on this; a slow Mollie must not hang the page.
		signal: AbortSignal.timeout(5000)
	});
	if (!res.ok) {
		// Mollie errors are application/hal+json with a readable `detail`.
		let detail = `${res.status} ${res.statusText}`;
		try {
			const err = (await res.json()) as { detail?: string; field?: string };
			if (err.detail) detail = err.field ? `${err.detail} (${err.field})` : err.detail;
		} catch {
			/* keep the status line */
		}
		throw new Error(`Mollie: ${detail}`);
	}
	return (await res.json()) as T;
}

/** Mollie can't reach localhost, so only hand it a webhook on a public https origin. */
function publicOrigin(origin: string): boolean {
	try {
		const u = new URL(origin);
		return u.protocol === 'https:' && u.hostname !== 'localhost' && !u.hostname.endsWith('.local');
	} catch {
		return false;
	}
}

/** The newest factuur in the portal that this payment settles, for the description. */
function invoiceNumberFor(deal: Deal, kind: PayKind): string {
	const matching = deal.invoices.filter((i) =>
		kind === 'deposit' ? i.doc.invoiceType === 'aanbetaling' : i.doc.invoiceType !== 'aanbetaling'
	);
	matching.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
	return matching[0]?.number ?? '';
}

function describe(deal: Deal, kind: PayKind): string {
	const invoice = invoiceNumberFor(deal, kind);
	const parts = [`Hangende Hapjes ${KIND_LABEL[kind]}`];
	if (invoice) parts.push(`factuur ${invoice}`);
	else if (deal.name) parts.push(deal.name);
	return parts.join(', ').slice(0, 255);
}

/**
 * Makes a fresh Mollie link for this payment and stores it on the deal, so the
 * klantportaal shows the pay button. An older unpaid Mollie link for the same
 * payment is archived first, so the client can't pay twice.
 */
export async function createDealPaymentLink(
	deal: Deal,
	kind: PayKind,
	amount: number,
	origin: string
): Promise<Deal | null> {
	const f = FIELDS[kind];
	if (deal[f.status] === 'paid') throw new Error(`De ${KIND_LABEL[kind]} staat al op betaald.`);
	if (!(amount > 0)) throw new Error(`Vul eerst een bedrag in voor de ${KIND_LABEL[kind]}.`);

	const oldId = deal[f.id];
	if (oldId) {
		const old = await mollie<MolliePaymentLink>(
			'GET',
			`/payment-links/${encodeURIComponent(oldId)}`
		);
		if (old.paidAt) {
			await markPaid(deal, kind);
			throw new Error(`De vorige Mollie-link voor de ${KIND_LABEL[kind]} is al betaald.`);
		}
		await mollie('PATCH', `/payment-links/${encodeURIComponent(oldId)}`, { archived: true }).catch(
			() => {
				/* best effort: an archived or deleted link is fine too */
			}
		);
	}

	const webhook = new URL('/api/mollie/webhook', origin);
	webhook.searchParams.set('deal', deal.id);
	webhook.searchParams.set('kind', kind);

	const link = await mollie<MolliePaymentLink>('POST', '/payment-links', {
		description: describe(deal, kind),
		amount: { currency: 'EUR', value: amount.toFixed(2) },
		redirectUrl: deal.acceptanceToken
			? new URL(`/klantportaal/${deal.acceptanceToken}`, origin).href
			: new URL('/', origin).href,
		...(publicOrigin(origin) ? { webhookUrl: webhook.href } : {})
	});

	const amountField = kind === 'deposit' ? 'depositAmount' : 'finalPaymentAmount';
	return updateDeal(deal.id, {
		[f.link]: link._links.paymentLink.href,
		[f.id]: link.id,
		[amountField]: amount
	});
}

async function markPaid(deal: Deal, kind: PayKind): Promise<Deal | null> {
	const f = FIELDS[kind];
	if (deal[f.status] === 'paid') return deal;
	const updated = await updateDeal(deal.id, { [f.status]: 'paid' });
	const amount = kind === 'deposit' ? deal.depositAmount : deal.finalPaymentAmount;
	void notifyInfo(
		[
			`<b>💶 Betaald via Mollie: ${KIND_LABEL[kind]}</b>`,
			`${escapeHtml(deal.name || 'Onbekend')}${amount ? `, ${escapeHtml(formatEUR(amount))}` : ''}`,
			mollieMode() === 'test' ? '<i>(testmodus, geen echt geld)</i>' : null
		]
			.filter(Boolean)
			.join('\n')
	);
	return updated;
}

/**
 * Asks Mollie whether the stored link for this payment is paid, and if so marks
 * it paid on the deal. Returns what Mollie says, or 'none' without a Mollie link.
 */
export async function syncDealPayment(
	dealId: string,
	kind: PayKind
): Promise<'paid' | 'open' | 'none'> {
	const deal = await getDeal(dealId);
	if (!deal) return 'none';
	const id = deal[FIELDS[kind].id];
	if (!id) return 'none';
	const link = await mollie<MolliePaymentLink>('GET', `/payment-links/${encodeURIComponent(id)}`);
	if (!link.paidAt) return 'open';
	await markPaid(deal, kind);
	return 'paid';
}

/**
 * For the klantportaal: the client often lands back on the portal straight from
 * the Mollie checkout, before the webhook arrives. Asking Mollie on load means
 * they see "betaald" right away. Only runs for an unpaid Mollie link, never
 * throws, and returns the fresh deal when something changed.
 */
export async function refreshOpenPayments(deal: Deal): Promise<Deal> {
	if (!isMollieConfigured()) return deal;
	const open = PAY_KINDS.filter((k) => deal[FIELDS[k].id] && deal[FIELDS[k].status] !== 'paid');
	if (open.length === 0) return deal;
	try {
		const results = await Promise.all(open.map((k) => syncDealPayment(deal.id, k)));
		if (!results.includes('paid')) return deal;
		return (await getDeal(deal.id)) ?? deal;
	} catch {
		return deal; // the webhook or the next visit will catch up
	}
}
