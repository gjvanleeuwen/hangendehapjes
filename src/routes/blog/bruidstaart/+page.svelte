<script lang="ts">
	import { articleImages, imageUrl } from '$lib/images';
	import Nav from '$lib/components/Nav.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import Picture from '$lib/components/Picture.svelte';
	import { businessJsonLdHtml, jsonLdScript } from '$lib/seo';
	import BlogSummary from '$lib/blog/BlogSummary.svelte';
	import BlogOtherCakes from '$lib/blog/BlogOtherCakes.svelte';
	import {
		BUILD_DATE,
		OG_IMAGE_HEIGHT,
		OG_IMAGE_WIDTH,
		SITE_NAME,
		SITE_URL
	} from '$lib/site-config';
	import { nl } from '$lib/i18n/nl';
	import { BLOG_FAQS_NL, buildFaqJsonLd, type BlogFaq } from '$lib/blog/faqs';
	import BlogFaqSection from '$lib/blog/BlogFaqSection.svelte';
	import BlogContactForm from '$lib/blog/BlogContactForm.svelte';
	import BlogTopCta from '$lib/blog/BlogTopCta.svelte';
	import { trackInView } from '$lib/inView';
	import HeartIcon from '@lucide/svelte/icons/heart';

	const headline = 'Klassieke bruidstaart bestellen, helemaal op maat';
	const title = 'Klassieke bruidstaart bestellen: op maat en eerst proeven';
	const description =
		'Een klassieke bruidstaart bestellen? Wij bakken botercrèmetaarten op maat in 6 smaken, met afwerking naar keuze. Eerst proeven, richtprijs €11,50 p.p.';
	const slug = '/blog/bruidstaart';
	const canonical = SITE_URL + slug;
	const ogImage = SITE_URL + '/og-blog-bruidstaart.jpg';
	// Photos shown in this post, for Article / Product structured data.
	const ARTICLE_PHOTOS = [
		'/images/red-velvet-cookies.jpg',
		'/images/chocolade-brownies.jpg',
		'/images/bananencake-karamelcreme.jpg',
		'/images/bruidstaart-aansnijden-rode-rozen.jpg',
		'/images/semi-naked-bruidstaart-verse-bloemen.jpg',
		'/images/bruidstaart-botercreme-orchidee.jpg',
		'/images/bruidstaart-herfst-paddenstoelen.jpg',
		'/images/bruidstaart-botercreme-perzik-rozen.jpg',
		'/images/sweettable-bruiloft.jpg'
	];
	// Own ID: the classic cake is a different product (and price) than the tiramisu.
	const serviceId = SITE_URL + '/#service-bruidstaart-klassiek';
	const PRICE_PER_PERSON_EUR = 11.5;
	const datePublished = '2026-06-29';

	const articleJsonLd = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		'@id': canonical + '#article',
		headline,
		description,
		datePublished,
		dateModified: BUILD_DATE,
		inLanguage: 'nl-NL',
		mainEntityOfPage: canonical,
		image: articleImages(ogImage, ARTICLE_PHOTOS),
		author: [{ '@id': SITE_URL + '/#charlotte' }, { '@id': SITE_URL + '/#gijs' }],
		publisher: { '@id': SITE_URL + '/#localbusiness' },
		about: { '@id': serviceId },
		mentions: [{ '@id': serviceId }]
	};

	// No classic-cake review yet, so no aggregateRating on this product (borrowing the
	// tiramisu rating would be misleading). The summary card shows the business-wide
	// score with short snippets of all reviews and links through.

	const productJsonLd = {
		'@context': 'https://schema.org',
		'@type': ['Service', 'Product'],
		'@id': serviceId,
		name: 'Klassieke bruidstaart op maat',
		description,
		image: [ogImage, ...ARTICLE_PHOTOS.map(imageUrl)],
		brand: { '@type': 'Brand', name: SITE_NAME },
		serviceType: 'Catering',
		provider: { '@id': SITE_URL + '/#localbusiness' },
		areaServed: [
			{ '@type': 'Country', name: 'Netherlands' },
			{ '@type': 'Country', name: 'Belgium' }
		],
		offers: {
			'@type': 'Offer',
			priceCurrency: 'EUR',
			price: PRICE_PER_PERSON_EUR,
			availability: 'https://schema.org/InStock',
			priceSpecification: {
				'@type': 'UnitPriceSpecification',
				price: PRICE_PER_PERSON_EUR,
				priceCurrency: 'EUR',
				valueAddedTaxIncluded: false,
				referenceQuantity: {
					'@type': 'QuantitativeValue',
					value: 1,
					unitText: 'person'
				}
			}
		}
	};

	/** Richtprijs for a guest count, rounded to €5, e.g. 50 → "575", 100 → "1.150". */
	const priceFor = (guests: number) =>
		(Math.round((guests * PRICE_PER_PERSON_EUR) / 5) * 5).toLocaleString('nl-NL');

	const faqList: BlogFaq[] = [
		{
			id: 'bruidstaart-aantal-etages',
			question:
				'Kan het ook een kleine bruidstaart zijn? En hoe groot wordt hij voor 50 of 100 personen?',
			answer:
				'Ja, een kleine bruidstaart kan: we maken klassieke bruidstaarten vanaf 25 personen. Voor 25 tot 40 gasten worden dat meestal twee etages, voor 50 tot 80 personen vaak drie. Voor 100 personen of meer bouwen we hoger en breder, zoals de taart bovenaan voor 120 personen. We passen de breedte en hoogte van de lagen aan op basis van het aantal personen. In ons gesprek bespreken we altijd even de wensen van hoe groot jullie de taart willen hebben. Voor elke laag kan je een andere smaak kiezen. We maken de taart altijd iets groter dan nodig zodat je niet te kort komt bij een ongeluk of snijverlies.'
		},
		{
			id: 'bruidstaart-prijs-per-aantal',
			question: 'Wat kost een bruidstaart voor 30, 50 of 100 personen?',
			answer: `Met onze richtprijs van €11,50 per persoon (excl. btw) kom je ongeveer hierop uit: 25 personen rond de €${priceFor(25)}, 30 personen €${priceFor(30)}, 40 personen €${priceFor(40)}, 50 personen €${priceFor(50)}, 60 personen €${priceFor(60)}, 80 personen €${priceFor(80)} en 100 personen rond de €${priceFor(100)}. Veel bloemen of een bijzondere afwerking maken het wat duurder, een simpele afwerking soms juist goedkoper. Je krijgt altijd een offerte op maat.`
		},
		{
			id: 'bruidstaart-proeven',
			question: 'Kunnen we de bruidstaart of trouwtaart eerst proeven?',
			answer:
				'Ja, proeven hoort bij het bestellen: zo kiezen jullie de smaken. Met het proefdoosje proeven jullie alle zes smaken gewoon thuis, op je gemak, en kiezen jullie per laag wat je wilt. Bestel je daarna de taart, dan zit de proeverij bij de prijs in. Zie je ervan af, dan rekenen we €35.'
		},
		{
			id: 'bruidstaart-sweets',
			question: 'Maken jullie ook sweettables of kunnen we extra gebak bestellen?',
			answer:
				"Ja, wij maken ook verscheidene sweets als tartelletes, cookies, brownies en cupcakes. Je kan de gewenste hoeveelheid porties zelf verdelen tussen de bruidstaart en sweets zoals je zelf wilt. Sommige paren nemen een kleinere taart en vullen die aan met sweets of nemen juist extra zodat elke gast 2 dingen kan proeven. Sweets kosten zo'n €6 tot €8 per portie, afhankelijk van de keuze."
		},
		{
			id: 'bruidstaart-bloemen',
			question: 'Kunnen er verse bloemen op de bruidstaart?',
			answer:
				'Ja, verse bloemen passen heel mooi bij een klassieke bruidstaart. We stemmen de kleuren af op jullie boeket, styling of moodboard. Heb je een eigen bloemist? Dan werken we graag met dezelfde bloemen of kleuren, zodat de taart mooi aansluit op de rest van de dag. Liever zonder bloemen, of met een topper met jullie namen. Dat kan ook!'
		},
		{
			id: 'bruidstaart-hoog-stevig',
			question: 'Blijft een bruidstaart wel stevig staan, ook buiten?',
			answer:
				'Ja. Een klassieke bruidstaart bouwen we op met een stevige interne constructie, zodat de etages elkaar dragen en de taart strak blijft staan. Zelfs met buitentemperaturen van 40 graden hebben wij bruidstaarten geleverd, we got you.'
		},
		{
			id: 'bruidstaart-bezorgen',
			question: 'Bezorgen jullie de taart, of moeten we hem ophalen?',
			answer:
				'Wij bezorgen de taart al volledig gestapeld. Het kan dan bij de locatie in de koeling tot het taartmoment. Het bezorgen zit bij de prijs in, in het Gooi, Amsterdam, Utrecht, Amersfoort en Almere. Daar voorbij rekenen we reiskosten voor de extra kilometers. Het aansnijden en serveren doen jullie zelf of je locatie. Wil je liever dat wij tussen je gasten door serveren? Kijk dan naar onze millefoglie of live tiramisu, of vraag ernaar in je aanvraag.'
		},
		{
			id: 'bruidstaart-allergies',
			question: 'Hebben jullie opties voor allergieën of dieetwensen?',
			answer:
				'Ja, geef allergieën en dieetwensen altijd vooraf door. Een klassieke bruidstaart bevat standaard gluten, lactose en ei. Afhankelijk van de smaak kunnen daar noten, chocolade of fruit bij komen. We kunnen losse alternatieven meenemen voor gasten die vegan eten of een complexe allergie hebben, zoals vegan en glutenvrije carrot cupcakes of glutenvrije merengue schuimpjes. De taart zelf passen we alleen aan als iedereen dezelfde aangepaste receptuur krijgt. Voor strenge allergieën kunnen we geen volledig kruisbesmettingsvrije productie garanderen.'
		},
		BLOG_FAQS_NL.leadtime
	];

	const faqJsonLd = buildFaqJsonLd(faqList, { id: canonical + '#faq' });

	/** Sweets for 2027, ordered per batch. Add-on next to (or partly instead of) the cake. */
	/** A plain flavour, or one with a "favoriet" sticker: whose favourite it is. */
	type FavouriteOf = 'gijs' | 'charlotte' | 'beide';
	type SweetItem = string | { name: string; favourite: FavouriteOf };
	const FAVOURITE_STICKER: Record<FavouriteOf, { label: string; class: string }> = {
		gijs: { label: 'Favoriet van Gijs', class: 'bg-(--brand-teal)' },
		charlotte: { label: 'Favoriet van Charlotte', class: 'bg-(--brand-magenta)' },
		beide: { label: 'Onze favoriet', class: 'bg-(--brand-amaranth)' }
	};
	const SWEETS: { name: string; unit: number; note?: string; items: SweetItem[] }[] = [
		{
			name: 'Cookies',
			unit: 10,
			items: [
				'Nutella churro cookie',
				'Red velvet cookie',
				{ name: 'Mango witte chocolade cookie', favourite: 'gijs' },
				'Triple chocolate cookie'
			]
		},
		{
			name: 'Brownies',
			unit: 20,
			items: [
				{ name: 'Brownie melk en pure chocolade', favourite: 'charlotte' },
				'Blondie witte chocola met pistache en framboos'
			]
		},
		{
			name: 'Cupcakes of plakken',
			unit: 12,
			items: [
				'Carrot cake (vegan en glutenvrij)',
				'Banaan karamel',
				'Of in een van de bruidstaartsmaken hierboven'
			]
		},
		{
			name: 'Crumble bars',
			unit: 15,
			note: 'vegan mogelijk',
			items: [{ name: 'Appel', favourite: 'beide' }, 'Bosvruchten']
		},
		{
			name: 'Merengue schuimpjes',
			unit: 30,
			note: 'glutenvrij',
			items: []
		},
		{
			name: 'Tartelettes',
			unit: 30,
			items: ['Chocolade framboos', 'Citroen merengue']
		}
	];

	const SWEETS_PHOTOS = [
		{
			src: '/images/red-velvet-cookies.jpg',
			alt: 'Red velvet cookies met witte chocolade op een taartplateau',
			caption: 'Red velvet cookies'
		},
		{
			src: '/images/chocolade-brownies.jpg',
			alt: 'Stapel chocolade brownies op een glazen schaal',
			caption: 'Brownies'
		},
		{
			src: '/images/bananencake-karamelcreme.jpg',
			alt: 'Plakken bananencake met karamelcrème op een glazen schaal',
			caption: 'Bananencake met karamel'
		}
	];

	const articleJsonLdHtml = jsonLdScript(articleJsonLd);
	const faqJsonLdHtml = jsonLdScript(faqJsonLd);
	const productJsonLdHtml = jsonLdScript(productJsonLd);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={canonical} />

	<link rel="alternate" hreflang="nl" href={canonical} />
	<link rel="alternate" hreflang="x-default" href={canonical} />

	<meta name="robots" content="index, follow, max-image-preview:large" />

	<meta property="og:type" content="article" />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:image" content={ogImage} />
	<meta property="og:image:width" content={String(OG_IMAGE_WIDTH)} />
	<meta property="og:image:height" content={String(OG_IMAGE_HEIGHT)} />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:locale" content="nl_NL" />

	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={ogImage} />

	{@html businessJsonLdHtml}
	{@html articleJsonLdHtml}
	{@html faqJsonLdHtml}
	{@html productJsonLdHtml}
</svelte:head>

<div id="top" class="bg-background text-foreground">
	<Nav t={nl} contactHref="#aanvraag" />
	<main>
		<article class="mx-auto max-w-3xl px-6 py-16 md:py-24">
			<header class="space-y-4">
				<p class="text-sm font-semibold tracking-wider text-(--brand-magenta) uppercase">
					Klassiek en persoonlijk
				</p>
				<h1 class="font-heading text-3xl tracking-tight md:text-5xl">
					{headline}
				</h1>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Een klassieke hoge bruidstaart, maar dan precies zoals jullie in gedachten hebben. Wij
					bakken hem op maat: elke laag in de smaak die jullie kiezen, botercrème in jullie kleur en
					een afwerking die past bij de bloemen, de jurk of de styling. We laten niks te wensen
					over.
				</p>
			</header>

			<BlogSummary reviews={nl.reviews.items} quotes={2}>
				<li>
					<strong>Op maat:</strong> we bespreken jullie wensen in een videogesprek, zo kunnen we alles
					bakken en afwerken aan de hand van jullie kleuren en stijlkeuzes.
				</li>
				<li>
					<strong>6 smaken:</strong> per laag te kiezen, eerst proeven met een proefdoosje.
				</li>
				<li>
					<strong>Formaat:</strong> vanaf 25 personen, dus ook een kleine bruidstaart, in twee of drie
					etages.
				</li>
				<li>
					<strong>Prijs:</strong> richtprijs €11,50 per persoon, sweets €6 tot €8 per portie (excl. btw).
					Bezorgen is inbegrepen tot 30km vanaf Hilversum.
				</li>
			</BlogSummary>

			<BlogTopCta event="bruidstaart_klassiek" />

			<figure class="relative mt-10 overflow-hidden rounded-xl bg-muted">
				<div class="aspect-3/2">
					<Picture
						src="/images/bruidstaart-aansnijden-rode-rozen.jpg"
						alt="Bruidspaar snijdt de trouwtaart aan, een hoge klassieke bruidstaart met rode rozen, terwijl gasten toekijken"
						sizes="(min-width: 768px) 768px, 100vw"
						loading="lazy"
						class="size-full object-cover"
					/>
				</div>
				<figcaption
					class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
				>
					Deze bruidstaart was voor 120 personen.
				</figcaption>
			</figure>

			<section class="mt-12 space-y-4">
				<h2 class="font-heading text-2xl tracking-tight md:text-3xl">
					Zo verloopt het proces van een custom bruidstaart
				</h2>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Zodra we jullie aanvraag binnenkrijgen plannen we snel een online (video)gesprek in. We
					bespreken jullie ideeen voor de dag en de taart, het thema, de andere styling en komen tot
					een wensenlijst voor jullie trouwtaart. Met wat extra inspiratiefoto's of een moodboard
					maakt Charlotte dan een plan en offerte.
				</p>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Dit kan je allemaal kiezen en bepalen:
				</p>
				<ul
					class="ml-6 list-disc space-y-2 text-base leading-relaxed text-muted-foreground md:text-lg"
				>
					<li>
						<strong>De smaak van elke laag:</strong> Afhankelijk van de grootte kan je zo soms wel 4 smaken
						aan je gasten serveren. Van fris met citroen en blauwe bes tot chocolade hazelnoot karamel
						of kardemom chai.
					</li>
					<li>
						<strong>De afwerking:</strong> botercrème in elke kleur die je wilt, strak afgesmeerd, rustiek,
						met een patroon of semi-naked. Jullie bepalen de look.
					</li>
					<li>
						<strong>De details:</strong> verse bloemen, vers fruit, parels, een pipingtechniek of een
						topper met speciale betekenis. Het wordt helemaal zoals je bedacht hebt.
					</li>
					<li>
						<strong>Het formaat:</strong> Je hebt vrije keuze over het aantal etages en de hoogte en breedte
						van de taart. We helpen graag met advies over wat er goed uit ziet voor jullie aantal gasten.
						We rekenen altijd een snijmarge mee, zodat er genoeg is, ook als er wat grotere stukken worden
						gesneden of er wat taart verloren gaat..
					</li>
				</ul>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					De taart wordt gestapeld afgeleverd bij de locatie zodat deze op tijd klaarstaat voor het
					aansnijmoment. Kort voor de bruiloft hebben we altijd nog even contact om de bezorging en
					de laatste elementen kort te sluiten. Zo weten we zeker dat alles perfect naar wens is.
				</p>
				<div class="mt-6 grid gap-4 sm:grid-cols-2">
					<figure class="relative overflow-hidden rounded-xl bg-muted">
						<div class="aspect-2/3">
							<Picture
								src="/images/semi-naked-bruidstaart-verse-bloemen.jpg"
								alt="Semi-naked bruidstaart met verse bloemen, drie etages in kleurrijke tinten op een boomstamschijf"
								sizes="(min-width: 768px) 376px, (min-width: 640px) 50vw, 100vw"
								loading="lazy"
								class="size-full object-cover"
							/>
						</div>
						<figcaption
							class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
						>
							Voor 50 personen.
						</figcaption>
					</figure>
					<figure class="relative overflow-hidden rounded-xl bg-muted">
						<div class="aspect-2/3">
							<Picture
								src="/images/bruidstaart-botercreme-orchidee.jpg"
								alt="Klassieke hoge bruidstaart in botercrème met witte orchideeën en parels op een houten plak"
								sizes="(min-width: 768px) 376px, (min-width: 640px) 50vw, 100vw"
								loading="lazy"
								class="size-full object-cover"
							/>
						</div>
						<figcaption
							class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
						>
							Voor 85 personen.
						</figcaption>
					</figure>
				</div>
			</section>

			<section class="mt-12 space-y-4">
				<h2 class="font-heading text-2xl tracking-tight md:text-3xl">
					Bruidstaart proeven: zo kiezen jullie de smaken
				</h2>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Welke smaak het wordt kan je het best bepalen door zelf te proeven. De bruidstaart
					proeverij is inbegrepen bij het bestellen van jullie taart: je krijgt een proefdoosje met
					alle zes smaken en kiest daarna voor elke laag de smaak die jullie willen. Zo proeven
					jullie gewoon thuis, samen op de bank. Proeven is gratis maar mocht de taart bestelling
					toch niet doorgaan dan brengen we €35 in rekening.
				</p>
				<h3 class="pt-2 font-heading text-xl tracking-tight md:text-2xl">
					Onze bruidstaart smaken voor 2027
				</h3>
				<ul
					class="ml-6 list-disc space-y-2 text-base leading-relaxed text-muted-foreground md:text-lg"
				>
					<li>
						<strong>Passievrucht witte choco:</strong> vanille witte chocoladecake gevuld met een passievruchtencurd
						en witte chocolade ganache.
					</li>
					<li>
						<strong>Tiramisu:</strong> vanillecake met een koffie-amaretto siroop, gevuld met
						traditionele
						<a href="/blog/tiramisu-bruiloft" class="underline hover:text-foreground"
							>tiramisucrème</a
						>, lange vingers en cacao.
					</li>
					<li>
						<strong>Red velvet:</strong> red velvet cake met een vulling van cream cheese, oreo en witte
						chocolade drops.
					</li>
					<li>
						<strong>Kardemom chai:</strong> kruidige kardemomcake gevuld met een chai spiced witte chocolade
						ganache.
					</li>
					<li>
						<strong>Chocolade hazelnoot karamel:</strong> chocoladecake met hazelnootjes, gevuld met een
						knapperige hazelnootpraline en smeuïge karamelsaus.
					</li>
					<li>
						<strong>Citroen blauwe bes:</strong> citroencake met blauwe bessen, gevuld met een citroen-blauwe
						bes curd.
					</li>
				</ul>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Mooie combinaties of een eigen idee? We denken graag mee.
				</p>
				<div class="mt-6 grid gap-4 sm:grid-cols-2">
					<figure class="relative overflow-hidden rounded-xl bg-muted">
						<div class="aspect-2/3">
							<Picture
								src="/images/bruidstaart-herfst-paddenstoelen.jpg"
								alt="Bruidstaart van drie etages in geribbelde botercrème met herfstdecoratie van paddenstoelen, pompoentjes en dennenappels"
								sizes="(min-width: 768px) 376px, (min-width: 640px) 50vw, 100vw"
								loading="lazy"
								class="size-full object-cover"
							/>
						</div>
						<figcaption
							class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
						>
							Voor 70 personen.
						</figcaption>
					</figure>
					<figure class="relative overflow-hidden rounded-xl bg-muted">
						<div class="aspect-2/3">
							<Picture
								src="/images/bruidstaart-botercreme-perzik-rozen.jpg"
								alt="Hoge bruidstaart in geribbelde witte botercrème met perzikkleurige rozen en een gouden Mr &amp; Mrs topper"
								sizes="(min-width: 768px) 376px, (min-width: 640px) 50vw, 100vw"
								loading="lazy"
								class="size-full object-cover"
							/>
						</div>
						<figcaption
							class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
						>
							Voor 80 personen.
						</figcaption>
					</figure>
				</div>
			</section>

			<BlogOtherCakes
				ids={['italiaans', 'tiramisutaart']}
				event="bruidstaart_klassiek"
				heading="Liever een liveshow?"
				compact
			>
				Ga dan voor onze Italiaanse millefeuille of tiramisutaart. Die bouwen we ter plekke op, waar
				jullie gasten bij staan.
			</BlogOtherCakes>

			<section
				class="mt-12 space-y-4"
				use:trackInView={{ event: 'blog_bruidstaart_klassiek_sweets_view' }}
			>
				<h2 class="font-heading text-2xl tracking-tight md:text-3xl">Maak er een sweettable van</h2>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Naast de bruidstaart maken we ook sweets en gebak, van cookies en brownies tot
					tartelettes. Samen met de taart wordt dat een complete sweet table voor jullie bruiloft.
					De porties verdeel je zoals jullie willen: een kleinere taart met meer sweets, of juist
					extra van allebei zodat niemand misgrijpt. Sweets kosten zo'n €6 tot €8 per portie,
					afhankelijk van wat je kiest. Ook iets hartigs voor de receptie? Kijk bij
					<a href="/catering/bruiloft" class="underline hover:text-foreground"
						>hapjes op je bruiloft</a
					>.
				</p>
				<figure class="relative overflow-hidden rounded-xl bg-muted">
					<div class="aspect-3/2">
						<Picture
							src="/images/sweettable-bruiloft.jpg"
							alt="Sweettable met een bruidstaart met bloemen, red velvet cookies, brownies, bananencake en merengues"
							sizes="(min-width: 768px) 768px, 100vw"
							loading="lazy"
							class="size-full object-cover"
						/>
					</div>
					<figcaption
						class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-4 pt-10 pb-3 text-sm text-white"
					>
						Voor 110 porties.
					</figcaption>
				</figure>
				<div class="grid gap-6 md:grid-cols-[1fr_11rem] md:items-start">
					<ul
						class="ml-6 list-disc space-y-2 text-base leading-relaxed text-muted-foreground md:text-lg"
					>
						{#each SWEETS as group (group.name)}
							<li>
								<strong>{group.name}</strong>
								(per {group.unit}{group.note ? `, ${group.note}` : ''})
								{#if group.items.length}
									<ul class="mt-1 ml-6 list-[circle] space-y-1">
										{#each group.items as item (typeof item === 'string' ? item : item.name)}
											{#if typeof item === 'string'}
												<li>{item}</li>
											{:else}
												<li>
													{item.name}
													<span
														class="ml-1.5 inline-flex -rotate-3 items-center gap-1 rounded-full px-2 py-0.5 align-middle text-xs font-semibold whitespace-nowrap text-white {FAVOURITE_STICKER[
															item.favourite
														].class}"
													>
														<HeartIcon class="size-3 fill-current" aria-hidden="true" />
														{FAVOURITE_STICKER[item.favourite].label}
													</span>
												</li>
											{/if}
										{/each}
									</ul>
								{/if}
							</li>
						{/each}
					</ul>
					<div class="grid grid-cols-3 gap-3 sm:gap-4 md:grid-cols-1">
						{#each SWEETS_PHOTOS as photo (photo.src)}
							<figure class="relative overflow-hidden rounded-xl bg-muted">
								<div class="aspect-square">
									<Picture
										src={photo.src}
										alt={photo.alt}
										sizes="(min-width: 768px) 176px, 33vw"
										loading="lazy"
										class="size-full object-cover"
									/>
								</div>
								<figcaption
									class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-3 pt-6 pb-2 text-xs text-white sm:text-sm"
								>
									{photo.caption}
								</figcaption>
							</figure>
						{/each}
					</div>
				</div>
			</section>

			<section
				class="mt-12 space-y-4"
				use:trackInView={{ event: 'blog_bruidstaart_klassiek_prices_view' }}
			>
				<h2 class="font-heading text-2xl tracking-tight md:text-3xl">
					Wat kost een bruidstaart? Onze prijzen op een rij
				</h2>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Een klassieke bruidstaart maken we helemaal op maat, dus de prijs hangt af van het aantal
					etages, de afwerking, de bloemen en andere extra's die jullie kiezen. Als richtprijs kun
					je uitgaan van zo'n €11,50 per persoon (excl. btw). Een bruidstaart voor 50 personen kost
					dan rond de €575, voor 100 personen rond de €1.150. Wij hanteren vaste prijzen maar je
					krijgt altijd een offerte op maat, op basis van jullie moodboard en ons gesprek. Dit kan
					ook lager uitvallen.
				</p>
				<div class="rounded-xl bg-muted/40 px-5 py-4">
					<div class="flex items-baseline justify-between gap-3 text-sm">
						<span class="text-muted-foreground">Richtprijs, excl. btw</span>
						<span class="font-medium text-foreground">€11,50 per persoon</span>
					</div>
					<div class="mt-1 flex items-baseline justify-between gap-3 text-sm">
						<span class="text-muted-foreground">Sweets erbij, excl. btw</span>
						<span class="font-medium text-foreground">€6 tot €8 per portie</span>
					</div>
					<p class="mt-3 text-xs leading-relaxed text-muted-foreground">
						Bezorgen is inbegrepen. Het serveren wordt gedaan door de locatie.
					</p>
					<p class="mt-2 text-xs leading-relaxed text-muted-foreground">
						Reiskosten zijn inbegrepen tot ~30km rondom Hilversum (Het Gooi, Amersfoort, Amsterdam
						en Utrecht). Hierbuiten brengen wij reiskosten in rekening voor de extra kilometers.
					</p>
				</div>
			</section>

			<BlogContactForm
				event="bruidstaart_klassiek"
				heading="Een klassieke bruidstaart op jullie dag? Stuur ons je datum."
				intro="Stuur ons je datum, locatie en aantal gasten. Je hoort dezelfde dag nog of we nog vrij zijn, met een voorstel erbij: een klassieke bruidstaart, een Italiaanse millefoglie, of de taart samen met live hapjes."
				preselect="bruidstaart"
				cards={['bruidstaart', 'sweettable', 'millefeuille', 'tiramisu-taart', 'anders']}
			/>

			<BlogFaqSection
				items={faqList}
				intro="Alles wat je je afvraagt over een klassieke bruidstaart, van etages en bloemen tot bezorgen."
			/>
		</article>
	</main>
	<Footer t={nl} />
</div>
