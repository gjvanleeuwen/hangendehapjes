// What the client is about to book, for the top of the klantportaal: the same
// photo and name as on the site, plus a link to the page about it. The
// deal only stores the choice as the label the contact form sent ("Tiramisu",
// "Klassieke bruidstaart", or the client's own words), so we match on that.
import { nl } from '$lib/i18n/nl';

export type PortalProduct = {
	name: string;
	kicker: string;
	pitch: string;
	image: string;
	imageAlt: string;
	/** Tailwind object-position for the crop, like the contact cards use. */
	position?: string;
	href: string;
	linkLabel: string;
	planningText: string;
	eventText: string;
};

const stylingText =
	'Hebben jullie al kleuren, bloemen of een bepaalde stijl in gedachten? Stuur ons gerust jullie ideeën. De smaken en afwerking kunnen we samen nog aanpassen.';
const hapjesTimeline = {
	toetjes: {
		planningText:
			'Wanneer zullen we met de tiramisu rondgaan? Laat ons ook gerust weten of je graag een alcoholvrije variant wilt.',
		eventText:
			'We lopen met ons hangende dienblad tussen je gasten door en maken voor iedereen een vers schaaltje tiramisu.'
	},
	borrel: {
		planningText:
			'Welke toppings en sauzen lijken je lekker bij de burrata? Samen kiezen we wat we meenemen.',
		eventText:
			'We gaan met ons hangende dienblad rond. Iedere gast kiest zelf de toppings en saus voor z’n schaaltje burrata.'
	}
};

const cakeTimeline = {
	klassiek: {
		planningText: stylingText,
		eventText:
			'We bezorgen jullie taart al helemaal gestapeld op de feestlocatie. Dan hoeven jullie hem alleen nog samen aan te snijden.'
	},
	italiaans: {
		planningText:
			'We stemmen het formaat af op het aantal gasten. Liever wat meer aardbeien of juist frambozen? Vertel ons welk fruit jullie lekker vinden.',
		eventText:
			'Vlak voor het aansnijden bouwen we de millefoglie ter plekke op met Zwitserse room en vers fruit. Als jullie willen, maken jullie hem samen af met het laatste fruit en wat poedersuiker.'
	},
	tiramisutaart: {
		planningText:
			'Samen kiezen we het formaat van de taart. Voor de cacao hebben we een sjabloon met ‘Just Married’. Liever jullie namen of trouwdatum? Vraag ons gerust naar de mogelijkheden.',
		eventText:
			'We bouwen de tiramisutaart ter plekke op. Jullie gasten kunnen meekijken en als jullie willen, strooien jullie samen de laatste laag cacao.'
	}
};

const products = nl.products.items;
const cakes = nl.products.cakes?.items ?? [];

function fromItem(id: keyof typeof hapjesTimeline): PortalProduct | null {
	const p = products.find((i) => i.id === id);
	if (!p) return null;
	return {
		name: p.name,
		kicker: p.kicker,
		pitch: p.pitch,
		image: p.image,
		imageAlt: p.imageAlt,
		href: p.article?.href ?? '/',
		linkLabel: p.article?.label ?? 'Bekijk wat we doen',
		...hapjesTimeline[id]
	};
}

function fromCake(id: keyof typeof cakeTimeline): PortalProduct | null {
	const c = cakes.find((i) => i.id === id);
	if (!c) return null;
	return {
		name: c.name,
		kicker: c.kicker,
		pitch: c.pitch,
		image: c.image,
		imageAlt: c.imageAlt,
		position: id === 'italiaans' ? 'object-[50%_83%]' : c.position,
		href: c.href,
		linkLabel:
			id === 'italiaans'
				? 'Lees meer over de millefoglie'
				: `Lees meer over de ${c.name.toLowerCase()}`,
		...cakeTimeline[id]
	};
}

const SWEETTABLE: PortalProduct = {
	name: 'Sweettable',
	kicker: 'Zoet · naast de taart',
	pitch: 'Cookies, brownies en tartelettes, naast een kleinere taart of in plaats van de taart.',
	image: '/images/sweettable-bruiloft.jpg',
	imageAlt: 'Sweettable op een bruiloft',
	href: '/blog/alternatief-bruidstaart',
	linkLabel: 'Lees meer over taart en sweettable',
	planningText: stylingText,
	eventText:
		'We brengen de sweettable naar jullie feestlocatie op het moment dat we samen hebben afgesproken.'
};

// Both hapjes: Charlotte with tiramisu and Gijs with burrata, zoet én hartig.
const MIX: PortalProduct = {
	name: 'Tiramisu en burrata',
	kicker: 'Zoet én hartig · met z’n tweeën',
	pitch: 'Live tiramisu of burrata die we per gast ter plekke opmaken.',
	image: '/images/charlotte-gijs-hangende-hapjes.jpg',
	imageAlt: 'Charlotte en Gijs van Hangende Hapjes samen met hun hangende dienblad',
	href: '/',
	linkLabel: 'Bekijk allebei op de site',
	planningText:
		'Wanneer zullen we met de burrata rondgaan en wanneer met de tiramisu? We denken graag mee over wat past bij je feest.',
	eventText:
		'We lopen met onze hangende dienbladen tussen je gasten door en maken de burrata en tiramisu per gast klaar.'
};

const GENERAL: PortalProduct = {
	name: 'Hangende Hapjes',
	kicker: 'Live hapjes · tussen je gasten door',
	pitch: nl.footer.tagline,
	image: '/images/charlotte-hangend-dienblad-tussen-gasten.jpg',
	imageAlt: 'Charlotte met het hangende dienblad tussen de gasten',
	href: '/',
	linkLabel: 'Bekijk wat we doen',
	planningText:
		'Nog iets aanpassen? Vertel ons wat je lekker vindt en hoe je het feest voor je ziet. Samen stemmen we de smaken en presentatie af.',
	eventText:
		'We lopen met ons hangende dienblad tussen je gasten door en maken elk hapje ter plekke.'
};

export function portalProduct(choice: string, serviceType: string): PortalProduct {
	const c = choice.toLowerCase();
	const hit =
		(/tiramisu[ -]?(taart|cake)/.test(c) || (serviceType === 'taart' && c.includes('tiramisu'))
			? fromCake('tiramisutaart')
			: null) ??
		(/mille[ -]?(feuille|foglie)/.test(c) || c.includes('italiaans')
			? fromCake('italiaans')
			: null) ??
		(c.includes('bruidstaart') || c.includes('klassiek') ? fromCake('klassiek') : null) ??
		(c.includes('sweettable') || c.includes('sweet table') ? SWEETTABLE : null) ??
		(c.includes('burrata') && c.includes('tiramisu') ? MIX : null) ??
		(c.includes('burrata') ? fromItem('borrel') : null) ??
		(c.includes('tiramisu') ? fromItem('toetjes') : null) ??
		(serviceType === 'taart' ? fromCake('klassiek') : null);
	return hit ?? GENERAL;
}
