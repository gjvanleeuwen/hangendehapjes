import { sheetContacts } from '$lib/server/draaiboek-contacts';
import { fail } from '@sveltejs/kit';
import { draaiboekRows, isAttendance, sheetMeta } from '$lib/draaiboek';
import { getDeal, updateDeal } from '$lib/server/deals';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({ sheetContacts });

export const actions: Actions = {
	save: async ({ request, params }) => {
		const fd = await request.formData();
		const deal = await getDeal(params.id);
		const conflict = () =>
			fail(409, {
				error:
					'De aanvraag is intussen aangepast. Vernieuw de pagina en controleer de laatste antwoorden.'
			});
		if (!deal || fd.get('revision') !== deal.updatedAt) return conflict();
		const servingTime = String(fd.get('servingTime') ?? deal.servingTime).trim();
		const guests = String(fd.get('guests') ?? deal.guests).trim();
		if (servingTime.length > 20 || guests.length > 10 || /[\r\n]/.test(servingTime + guests)) {
			return fail(400, { error: 'Controleer de serveertijd en het aantal gasten.' });
		}
		const attendance = fd.get('attendance') ?? deal.draaiboek.attendance;
		if (!isAttendance(attendance)) return fail(400, { error: 'Kies wie er komt.' });
		const note = String(fd.get('note') ?? '').trim();
		if (note.length > 3000)
			return fail(400, { error: 'Gebruik maximaal 3.000 tekens voor je aanvulling.' });
		const visible = sheetMeta(deal);
		const edits = visible ? [] : deal.draaiboek.edits;
		for (const { key, source } of visible ? draaiboekRows(deal) : []) {
			const text = String(fd.get('answer-' + key) ?? '')
				.trim()
				.replace(/\r\n/g, '\n');
			if (!text || text.length > 5000)
				return fail(400, { error: 'Vul elke regel in met maximaal 5.000 tekens.' });
			if (text !== source.replace(/\r\n/g, '\n')) edits.push({ key, source, text });
		}
		const savedAt = new Date().toISOString();
		const updated = await updateDeal(
			deal.id,
			{ servingTime, guests, draaiboek: { savedAt, attendance, note, edits } },
			{ revision: deal.updatedAt }
		);
		if (!updated) return conflict();
		return { saved: true };
	}
};
