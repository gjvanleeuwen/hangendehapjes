import { redirect, type Handle, type HandleServerError } from '@sveltejs/kit';
import { notifyError } from '$lib/server/notify';
import { ADMIN_COOKIE, verifyToken } from '$lib/server/admin-auth';
import { RENAMED_IMAGES } from '$lib/server/image-redirects';
import { fallbackSrc } from '$lib/images';
import { dev } from '$app/environment';

const FORM_TYPES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
/** Server-to-server form POSTs that carry no Origin header. */
const CSRF_EXEMPT = new Set(['/api/mollie/webhook']);

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;

	// SvelteKit's own CSRF check, moved here so CSRF_EXEMPT can skip it
	// (svelte.config.js trusts all origins for that reason). Same rule: a
	// cross-site form submission is refused. Like SvelteKit, not in dev.
	if (!dev && UNSAFE_METHODS.has(event.request.method) && !CSRF_EXEMPT.has(path)) {
		const type = event.request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
		const origin = event.request.headers.get('origin');
		if (type && FORM_TYPES.includes(type) && origin !== event.url.origin) {
			return new Response(`Cross-site ${event.request.method} form submissions are forbidden`, {
				status: 403
			});
		}
	}

	if (path === '/blog/burrata-bruiloft') {
		throw redirect(301, '/blog/burrata-catering');
	}

	if (path.startsWith('/admin')) {
		const isLogin = path === '/admin/login';
		// The ICS calendar feed is token-gated in its own handler — calendar apps
		// can't send the admin cookie, so it must bypass the cookie auth gate.
		const isCalendarFeed = path === '/admin/calendar.ics';
		const token = event.cookies.get(ADMIN_COOKIE);
		const authed = await verifyToken(token);
		event.locals.adminAuthed = authed;
		if (!authed && !isLogin && !isCalendarFeed) {
			const next = encodeURIComponent(path + event.url.search);
			throw redirect(303, `/admin/login?next=${next}`);
		}
	}

	// Renamed photos: 301 the old /images/<name> URL to the current JPEG rendition.
	// Files that still exist in static/ are served before this hook ever runs.
	if (path.startsWith('/images/') && !path.startsWith('/images/optimized/')) {
		const renamed = RENAMED_IMAGES[decodeURIComponent(path.slice('/images/'.length))];
		if (renamed) throw redirect(301, fallbackSrc(`/images/${renamed}`));
	}

	const lang = path.startsWith('/en') ? 'en' : 'nl';
	const response = await resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', lang)
	});

	if (path.startsWith('/images/optimized/')) {
		response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
	}

	return response;
};

const SILENT_STATUSES = new Set([404, 405]);

export const handleError: HandleServerError = ({ error, event, status, message }) => {
	if (!SILENT_STATUSES.has(status)) {
		void notifyError(error, {
			source: 'unhandled server error',
			url: event.url.pathname + event.url.search,
			method: event.request.method,
			status
		});
	}
	return { message };
};
