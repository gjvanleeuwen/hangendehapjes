import { sheetContacts } from '$lib/server/draaiboek-contacts';
import { error } from '@sveltejs/kit';
import { getDealByAcceptanceToken } from '$lib/server/deals';
import { publicDraaiboek } from '$lib/draaiboek';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
	setHeaders({ 'cache-control': 'private, no-store' });
	if (!/^[A-Za-z0-9_-]{24,120}$/.test(params.token)) error(404, 'Niet gevonden');
	const deal = await getDealByAcceptanceToken(params.token);
	const sheet = deal && publicDraaiboek(deal);
	if (!sheet) error(404, 'Draaiboek niet gevonden');
	return { token: params.token, sheet, sheetContacts };
};
