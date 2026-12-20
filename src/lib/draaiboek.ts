import { OPS_QUESTIONS, questionsOpen, type Deal } from '$lib/deals';

type Edit = { key: string; source: string; text: string };
export const attendanceOptions = {
	'': 'Nog niet bekend',
	charlotte: 'Charlotte',
	gijs: 'Gijs',
	both: 'Charlotte en Gijs'
} as const;
export type Attendance = keyof typeof attendanceOptions;
export const isAttendance = (value: unknown): value is Attendance =>
	typeof value === 'string' && Object.hasOwn(attendanceOptions, value);

export type DraaiboekEdits = {
	attendance: Attendance;
	savedAt: string;
	note: string;
	edits: Edit[];
};

export function parseDraaiboek(value: Record<string, unknown>): DraaiboekEdits {
	return {
		attendance: isAttendance(value.attendance) ? value.attendance : '',
		savedAt:
			typeof value.savedAt === 'string' && Number.isFinite(Date.parse(value.savedAt))
				? value.savedAt
				: '',
		note: typeof value.note === 'string' ? value.note : '',
		edits: Array.isArray(value.edits)
			? value.edits.filter(
					(e) =>
						e &&
						typeof e.key === 'string' &&
						typeof e.source === 'string' &&
						typeof e.text === 'string'
				)
			: []
	};
}

type Source = Pick<Deal, 'opsQuestions' | 'opsJson' | 'opsCompletedAt' | 'draaiboek'>;

const headings: Record<string, string> = {
	dayContact: 'Contact op de dag zelf',
	venueAccess: 'Locatie en opbouwtijd',
	setupSpot: 'Opbouwplek en stroom',
	servingMoment: 'Tijdstip en draaiboek',
	guestsDietary: 'Gasten, allergieën en dieetwensen'
};

// Only shorten standard questions. Custom questions keep their own wording.
export function draaiboekRows(deal: Source) {
	return deal.opsQuestions
		.filter((q) => q.enabled)
		.flatMap(({ key, label }) => {
			const source = Object.hasOwn(deal.opsJson, key) ? deal.opsJson[key].trim() : '';
			if (!source) return [];
			const edit = deal.draaiboek.edits.find((e) => e.key === key);
			const standard = OPS_QUESTIONS.some((q) => q.key === key && q.label === label);
			return [
				{
					key,
					label: standard ? headings[key] : label,
					source,
					text: edit?.source === source ? edit.text : source,
					previous: edit && edit.source !== source ? edit.text : ''
				}
			];
		});
}

export function sheetMeta(deal: Source & Parameters<typeof questionsOpen>[0]) {
	if (
		!questionsOpen(deal) ||
		!deal.opsQuestions.some(
			(q) => q.enabled && Object.hasOwn(deal.opsJson, q.key) && deal.opsJson[q.key].trim()
		)
	)
		return null;
	const updatedAt = [deal.opsCompletedAt ?? '', deal.draaiboek.savedAt].sort().pop() ?? '';
	return { updatedAt };
}

// Deliberate allowlist. Neither the internal event sheet nor superseded edits
// and disabled answers may be sent down the client link.
export function publicDraaiboek(
	deal: Parameters<typeof sheetMeta>[0] &
		Pick<
			Deal,
			'name' | 'choice' | 'location' | 'eventDate' | 'eventDateText' | 'servingTime' | 'guests'
		>
) {
	const meta = sheetMeta(deal);
	if (!meta) return null;
	return {
		...meta,
		name: deal.name,
		choice: deal.choice,
		location: deal.location,
		servingTime: deal.servingTime,
		guests: deal.guests,
		eventDate: deal.eventDate,
		eventDateText: deal.eventDateText,
		attendance: deal.draaiboek.attendance,
		note: deal.draaiboek.note,
		rows: draaiboekRows(deal).map(({ label, text }) => ({ label, text }))
	};
}

export type Draaiboek = NonNullable<ReturnType<typeof publicDraaiboek>>;

const timeZone = 'Europe/Amsterdam';
export function formatSheetTime(iso: string) {
	return new Intl.DateTimeFormat('nl-NL', {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone
	}).format(new Date(iso));
}

export function sheetTitle(sheet: Draaiboek) {
	const stamp = sheet.updatedAt
		? new Intl.DateTimeFormat('sv-SE', {
				timeZone,
				year: 'numeric',
				month: '2-digit',
				day: '2-digit',
				hour: '2-digit',
				minute: '2-digit'
			})
				.format(new Date(sheet.updatedAt))
				.replace(':', '.')
		: '';
	return ['Draaiboek', sheet.name, stamp].filter(Boolean).join(' - ');
}
