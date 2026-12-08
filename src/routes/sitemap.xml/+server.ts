import { BUILD_DATE, ROUTES, SITE_URL } from '$lib/site-config';
import { imageUrl } from '$lib/images';
import { getLocation } from '$lib/catering/content';
import { nl } from '$lib/i18n/nl';
import { en } from '$lib/i18n/en';
import type { Locale } from '$lib/i18n/types';
import type { RequestHandler } from './$types';

export const prerender = true;

const altUrlNl = SITE_URL + ROUTES.nl;
const altUrlEn = SITE_URL + ROUTES.en;

const lastmod = BUILD_DATE.slice(0, 10);

type UrlEntry = {
	loc: string;
	priority: string;
	/** When set, emit hreflang alternates pointing at this nl/en pair. */
	alternates?: { nl: string; en: string };
	/** Source paths (`/images/...`) of the photos shown on the page. */
	images?: string[];
};

const IMAGE_PATH = /\/images\/[a-z0-9-]+\.jpg/g;

/** Every `/images/...` path found anywhere in a content object, in order, deduped. */
function imagesIn(value: unknown, found = new Set<string>()): string[] {
	if (typeof value === 'string') {
		for (const match of value.match(IMAGE_PATH) ?? []) found.add(match);
	} else if (value && typeof value === 'object') {
		for (const child of Object.values(value)) imagesIn(child, found);
	}
	return [...found];
}

const translations = { nl, en };

// Blog posts keep their photos inline in the page component, so read them from the
// source. That way a photo added to a post lands in the sitemap without a second list.
const blogSources = import.meta.glob('/src/routes/blog/*/+page.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const blogImages = (slug: string) => imagesIn(blogSources[`/src/routes/blog/${slug}/+page.svelte`]);

const cateringImages = (locale: Locale, slug: string) =>
	imagesIn([translations[locale].products.items, getLocation(locale, slug)]);

const cateringPages = ['hilversum', 'bruiloft', 'bedrijfsfeest'].flatMap((slug): UrlEntry[] => {
	const nl = `${SITE_URL}/catering/${slug}`;
	const en = `${SITE_URL}/en/catering/${slug}`;
	return [
		{ loc: nl, priority: '0.8', alternates: { nl, en }, images: cateringImages('nl', slug) },
		{ loc: en, priority: '0.7', alternates: { nl, en }, images: cateringImages('en', slug) }
	];
});

const urls: UrlEntry[] = [
	{
		loc: altUrlNl,
		priority: '1.0',
		alternates: { nl: altUrlNl, en: altUrlEn },
		images: imagesIn(nl)
	},
	{
		loc: altUrlEn,
		priority: '0.8',
		alternates: { nl: altUrlNl, en: altUrlEn },
		images: imagesIn(en)
	},
	...cateringPages,
	...[
		'hoeveel-hapjes-per-persoon',
		'tiramisu-bruiloft',
		'burrata-catering',
		'italiaanse-bruidstaart',
		'bruidstaart',
		'alternatief-bruidstaart'
	].map(
		(slug): UrlEntry => ({
			loc: `${SITE_URL}/blog/${slug}`,
			priority: '0.7',
			images: blogImages(slug)
		})
	),
	{ loc: SITE_URL + '/terms', priority: '0.3' }
];

export const GET: RequestHandler = async () => {
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
	.map(
		({ loc, priority, alternates, images = [] }) => `  <url>
    <loc>${loc}</loc>${
			alternates
				? `
    <xhtml:link rel="alternate" hreflang="nl" href="${alternates.nl}" />
    <xhtml:link rel="alternate" hreflang="en" href="${alternates.en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${alternates.nl}" />`
				: ''
		}${images
			.map(
				(src) => `
    <image:image>
      <image:loc>${imageUrl(src)}</image:loc>
    </image:image>`
			)
			.join('')}
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${priority}</priority>
  </url>`
	)
	.join('\n')}
</urlset>
`;

	return new Response(body, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'max-age=0, s-maxage=3600'
		}
	});
};
