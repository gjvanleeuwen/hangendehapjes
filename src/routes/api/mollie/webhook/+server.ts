import { error, text } from '@sveltejs/kit';
import { isPayKind, syncDealPayment } from '$lib/server/mollie';
import { notifyError } from '$lib/server/notify';
import type { RequestHandler } from './$types';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mollie POSTs `id=tr_…` here whenever a payment on one of our links changes.
// We don't trust the body: the deal and payment come from our own query string
// and the paid state is read back from Mollie, so a forged call can't mark
// anything paid. Exempt from the CSRF origin check in hooks.server.ts.
export const POST: RequestHandler = async ({ url }) => {
	const dealId = url.searchParams.get('deal') ?? '';
	const kind = url.searchParams.get('kind');
	// Unknown targets get a 200 so Mollie stops retrying them.
	if (!uuid.test(dealId) || !isPayKind(kind)) return text('ignored');

	try {
		await syncDealPayment(dealId, kind);
	} catch (err) {
		void notifyError(err, { source: 'Mollie webhook', url: url.pathname + url.search });
		// Non-2xx makes Mollie retry later.
		throw error(500, 'sync failed');
	}
	return text('ok');
};
