import {
	BUSINESS_ADDRESS,
	BUSINESS_GEO,
	CONTACT_EMAIL,
	CONTACT_PHONE_E164,
	FACEBOOK_URL,
	GOOGLE_PROFILE_URL,
	INSTAGRAM_URL,
	OG_IMAGE_PATH,
	SERVICE_AREA_COUNTRIES,
	SERVICE_AREA_PLACES,
	SITE_NAME,
	SITE_URL,
	TIKTOK_URL
} from '$lib/site-config';

const SCRIPT_END = '</' + 'script>';
const SCRIPT_START_LD = '<' + 'script type="application/ld+json">';

export function jsonLdScript(data: unknown): string {
	const safe = JSON.stringify(data).replaceAll(SCRIPT_END, '<\\/script>');
	return SCRIPT_START_LD + safe + SCRIPT_END;
}

type ReviewInput = {
	name: string;
	rating: number;
	date: string;
	quote: string[];
};

/**
 * Build just the `aggregateRating` fragment for a set of reviews — the overall
 * "business profile style" score + count, with no individual review nodes.
 * Returns `{}` when there are none so it can be spread unconditionally.
 */
export function aggregateRatingJsonLd(items: ReviewInput[]) {
	if (items.length === 0) return {};
	const ratings = items.map((review) => review.rating);
	return {
		aggregateRating: {
			'@type': 'AggregateRating',
			ratingValue: (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1),
			reviewCount: ratings.length,
			bestRating: 5,
			worstRating: 1
		}
	};
}

/**
 * Build the `aggregateRating` + individual `review` JSON-LD fragment for a set of
 * reviews, to be spread into a Product/Service node. Returns `{}` when there are
 * none. Only attach this to a node on a page where the review text is actually
 * visible to users (Google requires that).
 */
export function reviewsJsonLd(items: ReviewInput[]) {
	if (items.length === 0) return {};
	return {
		...aggregateRatingJsonLd(items),
		review: items.map((review) => ({
			'@type': 'Review',
			author: { '@type': 'Organization', name: review.name },
			datePublished: review.date,
			reviewRating: {
				'@type': 'Rating',
				ratingValue: review.rating,
				bestRating: 5,
				worstRating: 1
			},
			reviewBody: review.quote.join('\n\n')
		}))
	};
}

export const BUSINESS_ID = SITE_URL + '/#localbusiness';

/**
 * The `LocalBusiness` node: name, address, phone and profile links in one
 * canonical form. Google does not follow an `@id` to another page, so every
 * page that points at `BUSINESS_ID` (as `provider` or `publisher`) has to carry
 * this node itself. The homepage adds description, founders and the rating.
 */
export function localBusinessNode() {
	return {
		'@type': 'LocalBusiness',
		'@id': BUSINESS_ID,
		name: SITE_NAME,
		url: SITE_URL + '/',
		image: SITE_URL + OG_IMAGE_PATH,
		email: CONTACT_EMAIL,
		telephone: CONTACT_PHONE_E164,
		address: { '@type': 'PostalAddress', ...BUSINESS_ADDRESS },
		geo: { '@type': 'GeoCoordinates', ...BUSINESS_GEO },
		areaServed: [
			...SERVICE_AREA_PLACES.map((name) => ({ '@type': 'AdministrativeArea', name })),
			...SERVICE_AREA_COUNTRIES.map((name) => ({ '@type': 'Country', name }))
		],
		sameAs: [GOOGLE_PROFILE_URL, INSTAGRAM_URL, FACEBOOK_URL, TIKTOK_URL],
		hasMap: GOOGLE_PROFILE_URL,
		priceRange: '€€'
	};
}

/** Ready-to-render script tag with the business node, for non-homepage pages. */
export const businessJsonLdHtml = jsonLdScript({
	'@context': 'https://schema.org',
	...localBusinessNode()
});
