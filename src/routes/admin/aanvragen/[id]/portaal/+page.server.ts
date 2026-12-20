import {
	checkMolliePaymentsAction,
	createMollieLinkAction,
	deleteInvoiceAction,
	deleteQuoteAction,
	extendAcceptanceAction,
	generateAcceptanceAction,
	setQuoteVisibilityAction,
	updateDealAction
} from '$lib/server/admin/deal-actions';
import { isMollieConfigured, mollieMode } from '$lib/server/mollie';
import type { Actions, PageServerLoad } from './$types';

// Data (deal, origin, today, soon) comes from ../+layout.server.ts.
export const load: PageServerLoad = () => ({
	mollie: isMollieConfigured() ? mollieMode() : null
});

export const actions: Actions = {
	update: updateDealAction,
	generateAcceptance: generateAcceptanceAction,
	extendAcceptance: extendAcceptanceAction,
	setQuoteVisibility: setQuoteVisibilityAction,
	deleteQuote: deleteQuoteAction,
	deleteInvoice: deleteInvoiceAction,
	mollieLink: createMollieLinkAction,
	mollieCheck: checkMolliePaymentsAction
};
