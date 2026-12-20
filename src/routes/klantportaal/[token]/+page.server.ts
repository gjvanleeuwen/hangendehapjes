import { sheetMeta } from '$lib/draaiboek';
import { error, fail } from '@sveltejs/kit';
import { getDealByAcceptanceToken, updateDeal, type DealInput } from '$lib/server/deals';
import {
	OPS_AUDIT_LIMIT,
	TERMS_VERSION,
	activeQuoteOf,
	clientVisibleQuotes,
	invoicePaymentStatus,
	portalExpiry,
	portalPaymentTerm,
	questionsOpen,
	termsSummaryFor,
	toPublicQuote,
	type OpsAuditEntry
} from '$lib/deals';
import { sendPortalAcceptedEmails, sendPortalMessage } from '$lib/server/portal-email';
import { refreshOpenPayments } from '$lib/server/mollie';
import type { Actions, PageServerLoad } from './$types';

const tokenPattern = /^[A-Za-z0-9_-]{24,120}$/;

const str = (fd: FormData, key: string, max = 3000): string =>
	String(fd.get(key) ?? '')
		.trim()
		.slice(0, max);

const todayNL = () =>
	new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam' }).format(new Date());
const recentMessages = new Map<string, number>();
const publicDeal = (deal: Awaited<ReturnType<typeof getDealByAcceptanceToken>>) => {
	if (!deal) throw error(404, 'Niet gevonden');
	const paymentTerm = portalPaymentTerm(deal);
	return {
		name: deal.name,
		revision: deal.updatedAt,
		eventDate: deal.eventDate,
		eventDateText: deal.eventDateText,
		location: deal.location,
		guests: deal.guests,
		serviceType: deal.serviceType,
		choice: deal.choice,
		offerteAmount: deal.offerteAmount,
		geldigTot: deal.geldigTot,
		paymentTerm,
		acceptedTermsAt: deal.acceptedTermsAt,
		acceptedByName: deal.acceptedByName,
		acceptedAtLocation: deal.acceptedAtLocation,
		depositAmount: deal.depositAmount,
		depositLink: deal.acceptedTermsAt && paymentTerm !== 'achteraf' ? deal.depositLink : '',
		depositStatus: deal.depositStatus,
		finalPaymentAmount: deal.finalPaymentAmount,
		finalPaymentLink: deal.acceptedTermsAt ? deal.finalPaymentLink : '',
		finalPaymentStatus: deal.finalPaymentStatus,
		quoteVersions: clientVisibleQuotes(deal).map(toPublicQuote),
		// Facturen we put in the portal: just enough for the list. The full
		// document is on its own page.
		invoices: deal.invoices
			.map((inv) => ({
				id: inv.id,
				number: inv.number,
				date: inv.doc.date,
				invoiceType: inv.doc.invoiceType,
				amountDue: inv.amountDue,
				paid: invoicePaymentStatus(inv, deal) === 'paid'
			}))
			.sort((a, b) => a.date.localeCompare(b.date)),
		activeQuoteId: deal.activeQuoteId,
		questionsOpen: questionsOpen(deal),
		questionsLater: deal.portalQuestionsMode === 'auto' && !questionsOpen(deal),
		// `notes` is internal and deliberately absent here; `portalNote` is the
		// client-facing one. So are the two audit trails — `acceptedIp`,
		// `acceptedUserAgent` and `opsAudit` are evidence we keep, not something
		// to hand back to the browser.
		portalNote: deal.portalNote,
		opsQuestions: deal.opsQuestions.filter((q) => q.enabled),
		opsJson: Object.fromEntries(
			deal.opsQuestions.filter((q) => q.enabled).map((q) => [q.key, deal.opsJson[q.key] ?? ''])
		),
		draaiboek: sheetMeta(deal),
		opsCompletedAt: deal.opsCompletedAt
	};
};

export const load: PageServerLoad = async ({ params }) => {
	if (!tokenPattern.test(params.token)) throw error(404, 'Niet gevonden');
	const found = await getDealByAcceptanceToken(params.token);
	const deal = found ? await refreshOpenPayments(found) : found;
	return {
		today: todayNL(),
		deal: publicDeal(deal),
		termsVersion: TERMS_VERSION,
		token: params.token
	};
};

/**
 * Independent actions on purpose.
 *
 * `accept` is a one-shot legal event: it records who signed, when, from where,
 * and a frozen snapshot of exactly what they agreed to. `saveOps` is ongoing
 * housekeeping that anyone holding the link may repeat any number of times.
 * Sharing one submit between them meant a practical-info edit re-ran the
 * acceptance code path and re-stamped `opsCompletedAt` as if it were a signing
 * timestamp. Split, neither can contaminate the other's record.
 */
export const actions: Actions = {
	message: async ({ params, request }) => {
		if (!tokenPattern.test(params.token)) throw error(404, 'Niet gevonden');
		const deal = await getDealByAcceptanceToken(params.token);
		if (!deal) throw error(404, 'Niet gevonden');
		const message = str(await request.formData(), 'message', 2001);
		if (!message || message.length > 2000)
			return fail(400, { messageError: 'Schrijf een bericht van maximaal 2.000 tekens.', message });
		if (deal.origin === 'portal_demo') return { demoMessage: true };
		const now = Date.now();
		for (const [id, time] of recentMessages) if (now - time > 30000) recentMessages.delete(id);
		if (recentMessages.has(deal.id))
			return fail(429, { messageError: 'Wacht even voordat je nog een bericht stuurt.', message });
		recentMessages.set(deal.id, now);
		if (!(await sendPortalMessage(deal, message))) {
			recentMessages.delete(deal.id);
			return fail(503, {
				messageError:
					'Versturen lukt nu even niet. Probeer het later nog eens of stuur ons een WhatsAppje.',
				message
			});
		}
		return { messageSent: true };
	},
	accept: async ({ params, request, url, getClientAddress }) => {
		if (!tokenPattern.test(params.token)) throw error(404, 'Niet gevonden');
		const deal = await getDealByAcceptanceToken(params.token);
		if (!deal) throw error(404, 'Niet gevonden');

		// The signature is captured exactly once. Anyone who still has the link
		// can re-open the portal, but can no longer rewrite who signed or the
		// recorded evidence.
		if (deal.geldigTot && deal.geldigTot < todayNL())
			return fail(409, {
				error: 'De prijs blijft hetzelfde. Vraag ons even of de datum nog vrij is.'
			});
		if (deal.acceptedTermsAt) {
			return fail(400, { error: 'Er is al akkoord gegeven op deze offerte.' });
		}

		const fd = await request.formData();
		const acceptedByName = str(fd, 'acceptedByName', 160);
		const acceptedAtLocation = str(fd, 'acceptedAtLocation', 160);

		if (str(fd, 'terms', 10) !== 'yes') {
			return fail(400, {
				error: 'Je moet akkoord gaan met de offerte en voorwaarden voordat we dit kunnen opslaan.'
			});
		}
		if (!acceptedByName || !acceptedAtLocation) {
			return fail(400, {
				error: 'Vul je naam en plaats van ondertekening in voor de digitale handtekening.'
			});
		}

		const signedAt = new Date().toISOString();
		const signerIp = getClientAddress();
		const signerUserAgent = request.headers.get('user-agent') ?? '';
		const activeQuote = activeQuoteOf(deal);
		if (
			!activeQuote ||
			fd.get('revision') !== deal.updatedAt ||
			fd.get('termsVersion') !== TERMS_VERSION ||
			fd.get('quoteId') !== activeQuote.id
		) {
			return fail(409, {
				error:
					'Er is iets veranderd. Vernieuw de pagina en bekijk de offerte nog even voor je tekent.'
			});
		}
		// Exactly the lines the portal rendered next to the checkbox, taken from the
		// same helper, so the frozen evidence can never describe different terms
		// than the ones that were on screen.
		const paymentTerm = portalPaymentTerm(deal);
		const termsSummary = termsSummaryFor(paymentTerm);
		const enabledQuestions = questionsOpen(deal)
			? deal.opsQuestions.filter((question) => question.enabled)
			: [];

		const acceptanceSnapshot = {
			signedAt,
			termsVersion: TERMS_VERSION,
			termsUrl: '/terms',
			paymentTerm,
			termsSummary,
			signer: {
				fullName: acceptedByName,
				location: acceptedAtLocation
			},
			request: {
				ip: signerIp,
				userAgent: signerUserAgent
			},
			quote: {
				name: deal.name,
				eventDate: deal.eventDate,
				eventDateText: deal.eventDateText,
				location: deal.location,
				guests: deal.guests,
				serviceType: deal.serviceType,
				choice: deal.choice,
				offerteAmount: deal.offerteAmount,
				geldigTot: deal.geldigTot,
				depositAmount: deal.depositAmount,
				depositStatus: deal.depositStatus,
				finalPaymentAmount: deal.finalPaymentAmount,
				finalPaymentStatus: deal.finalPaymentStatus,
				activeQuoteId: deal.activeQuoteId,
				activeQuote,
				quoteVersions: deal.quoteVersions,
				portalQuestionsEnabled: questionsOpen(deal)
			},
			// The answers as they stood at signing. Later edits go to opsJson and
			// this copy stays put, so we can always show what was agreed to.
			questions: enabledQuestions.map((q) => ({
				key: q.key,
				label: q.label,
				answer: deal.opsJson[q.key] ?? ''
			}))
		};

		// Note what is absent: no opsJson, no opsCompletedAt. Accepting does not
		// touch the practical answers.
		const fields: Partial<DealInput> = {
			acceptedTermsAt: signedAt,
			acceptedTermsVersion: TERMS_VERSION,
			acceptedByName,
			acceptedAtLocation,
			acceptedIp: signerIp,
			acceptedUserAgent: signerUserAgent,
			acceptanceSnapshot
		};
		const until = portalExpiry({ ...deal, acceptedTermsAt: signedAt });
		if (until) fields.acceptanceExpiresAt = until;

		// Compare-and-set on accepted_terms_at: a double submit or a retried
		// request must not overwrite who signed, nor send the mails twice.
		const accepted = await updateDeal(deal.id, fields, {
			onlyIfNotAccepted: true,
			revision: deal.updatedAt
		});
		if (!accepted) {
			return fail(409, {
				error: 'De aanvraag is gewijzigd. Vernieuw de pagina om de laatste gegevens te zien.'
			});
		}

		// Fired after the write succeeds, and awaited-but-never-thrown inside, so
		// a mail outage can't undo an acceptance that is already stored.
		await sendPortalAcceptedEmails(
			{
				name: deal.name,
				email: deal.email,
				payAfterwards: paymentTerm === 'achteraf',
				eventDate: deal.eventDate,
				eventDateText: deal.eventDateText,
				location: deal.location,
				guests: deal.guests,
				offerteAmount: deal.offerteAmount,
				depositAmount: deal.depositAmount,
				acceptedByName,
				acceptedAtLocation
			},
			new URL(`/klantportaal/${params.token}`, url.origin).toString()
		);

		return { accepted: true };
	},

	saveOps: async ({ params, request, getClientAddress }) => {
		if (!tokenPattern.test(params.token)) throw error(404, 'Niet gevonden');
		const deal = await getDealByAcceptanceToken(params.token);
		if (!deal) throw error(404, 'Niet gevonden');

		if (!questionsOpen(deal)) {
			return fail(400, { error: 'De praktische vragen staan nog niet open.' });
		}

		const fd = await request.formData();

		// Merge onto what is already stored instead of rebuilding from scratch: a
		// field that wasn't submitted at all (question disabled since the last
		// save, a partial post) must keep its previous answer rather than be
		// blanked. Keys that are present win, including deliberately cleared ones.
		const opsJson: Record<string, string> = { ...deal.opsJson };
		const submittedKeys: string[] = [];
		for (const q of deal.opsQuestions.filter((question) => question.enabled)) {
			if (!fd.has(q.key)) continue;
			opsJson[q.key] = str(fd, q.key);
			submittedKeys.push(q.key);
		}

		const savedAt = new Date().toISOString();

		// Own trail, own session data. Whoever is filling in venue details weeks
		// after the signature is often not the person who signed.
		const entry: OpsAuditEntry = {
			savedAt,
			ip: getClientAddress(),
			userAgent: request.headers.get('user-agent') ?? '',
			keys: submittedKeys
		};

		await updateDeal(deal.id, {
			opsJson,
			opsCompletedAt: savedAt,
			opsAudit: [...deal.opsAudit, entry].slice(-OPS_AUDIT_LIMIT)
		});

		return { savedOps: true };
	}
};
