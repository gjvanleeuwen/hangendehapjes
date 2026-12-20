import { error } from '@sveltejs/kit';
import { getDealByAcceptanceToken } from '$lib/server/deals';
import { invoicePaymentStatus } from '$lib/deals';
import { refreshOpenPayments } from '$lib/server/mollie';
import type { PageServerLoad } from './$types';

const tokenPattern = /^[A-Za-z0-9_-]{24,120}$/;

// One factuur we put in the portal, exactly as it was saved.
export const load: PageServerLoad = async ({ params }) => {
	if (!tokenPattern.test(params.token)) throw error(404, 'Niet gevonden');
	const found = await getDealByAcceptanceToken(params.token);
	if (!found) throw error(404, 'Niet gevonden');
	const deal = await refreshOpenPayments(found);
	const invoice = deal.invoices.find((i) => i.id === params.invoiceId);
	if (!invoice) throw error(404, 'Factuur niet gevonden');
	const status = invoicePaymentStatus(invoice, deal);
	const paid = status === 'paid';
	const payLink =
		invoice.doc.invoiceType === 'aanbetaling' ? deal.depositLink : deal.finalPaymentLink;
	return {
		doc: invoice.doc,
		number: invoice.number,
		paid,
		payLink:
			paid ||
			status === 'waived' ||
			!deal.acceptedTermsAt ||
			(invoice.doc.invoiceType === 'aanbetaling' && deal.paymentTerm === 'achteraf')
				? ''
				: payLink,
		token: params.token
	};
};
