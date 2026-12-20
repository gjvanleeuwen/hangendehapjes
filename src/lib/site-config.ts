export const SITE_URL = 'https://hangendehapjes.nl';
export const SITE_NAME = 'Hangende Hapjes';
export const CONTACT_EMAIL = 'info@hangendehapjes.nl';
export const CONTACT_PHONE = '+31 6 36111564';
/** E.164, for JSON-LD `telephone`. */
export const CONTACT_PHONE_E164 = '+31636111564';
export const WHATSAPP_NUMBER = '31636111564';
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;
export const INSTAGRAM_URL = 'https://instagram.com/hangendehapjes';
export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61588917984227';
export const TIKTOK_URL = 'https://www.tiktok.com/@hangendehapjes';
/** Google Business Profile short link (the review link is this plus `/review`). */
export const GOOGLE_PROFILE_URL = 'https://g.page/r/CYBafahKAvrMEBM';
export const OG_IMAGE_PATH = '/og-image.jpg';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const ALT_DOMAINS = ['detoetjesvrouw.nl', 'deborrelbaas.nl'] as const;

/** Home base, in every listing and JSON-LD node in exactly this form. */
export const BUSINESS_CITY = 'Hilversum';
export const BUSINESS_ADDRESS = {
	streetAddress: 'Hilvertsweg 128',
	postalCode: '1214 JK',
	addressLocality: BUSINESS_CITY,
	addressCountry: 'NL'
} as const;
/** Legal entity behind the trade name, shown in the footer. */
export const LEGAL_ENTITY = {
	name: 'His & Hers Entertainment en Catering B.V.',
	kvk: '42252192',
	address: 'Hoogstraat 25, 1211 JL Hilversum',
	iban: 'NL06 BUNQ 2224 1197 47'
} as const;
/** Photo credits in the footer. */
export const PHOTOGRAPHERS = [
	{ name: 'Dijkstra Fotografie', url: 'http://www.dijkstrafotografie.com/' },
	{ name: 'Jenny Alvarez', url: 'https://jennyalvarez.com/' },
	{ name: 'Nu Fotograferen', url: 'https://www.nufotograferen.nl/' }
] as const;
export const BUSINESS_GEO = { latitude: 52.2292, longitude: 5.1669 } as const;
/** Where we work most; keep in line with the service area on the Google profile. */
export const SERVICE_AREA_PLACES = [
	'Hilversum',
	'Het Gooi',
	'Utrecht',
	'Amsterdam',
	'Amersfoort',
	'Almere'
] as const;
export const SERVICE_AREA_COUNTRIES = ['Netherlands', 'Belgium'] as const;

export const PRODUCT_PRICES_EUR_FROM = {
	toetjes: 425,
	borrel: 450
} as const;

export const PRODUCT_MIN_PORTIONS = 50;

export const ROUTES = {
	nl: '/',
	en: '/en'
} as const;

export const BUILD_DATE: string = __BUILD_DATE__;
