<script lang="ts">
	import { articleImages } from '$lib/images';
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

	// Hub page for "alternatief (voor) bruidstaart" (5 variants, ~90/mo each, weak SERP of
	// inspiration blogs, see docs/_ANALYSIS/seo-update-2026-11-26.md). To avoid
	// cannibalising the product posts, each alternative gets a short summary and links
	// through; prices, process details and the product schema stay on their own page.
	// Copy is borrowed from those posts on purpose, so it stays in Charlotte and Gijs' voice.
	const headline = 'Alternatief voor een bruidstaart: 5 ideeën, van tiramisutaart tot live hapjes';
	const title = 'Alternatief voor een bruidstaart: 5 ideeën | Hangende Hapjes';
	const description =
		'Liever geen klassieke bruidstaart? Kies een tiramisutaart, een Italiaanse millefoglie, een sweettable, of live tiramisu of burrata die we per gast ter plekke opmaken.';

	type Alternative = {
		id: string;
		heading: string;
		text: string;
		image: string;
		imageAlt: string;
		imagePosition?: string;
		href: string;
		linkLabel: string;
	};

	// Kept to two sentences each on purpose: the detail (flavours, process, full price
	// tables) lives on the linked page, so that page keeps ranking for its own product.
	const alternatives: Alternative[] = [
		{
			id: 'tiramisutaart',
			heading: 'Een tiramisutaart',
			text: 'Een grote, ronde open taart die we op locatie opbouwen, stevig genoeg om echt te snijden. Jullie maken hem zelf af met cacao.',
			image: '/images/tiramisutaart-bruiloft-aansnijden.jpg',
			imageAlt:
				'Bruidspaar snijdt samen een tiramisutaart aan als alternatief voor een bruidstaart',
			href: '/blog/tiramisu-bruiloft',
			linkLabel: 'Lees meer over de tiramisutaart'
		},
		{
			id: 'millefoglie',
			heading: 'Een Italiaanse millefoglie',
			text: 'Laag op laag knapperig bladerdeeg, luchtige Zwitserse room en een gulle laag vers rood fruit. Het laatste fruit mogen jullie zelf leggen.',
			image: '/images/millefoglie-bruidstaart-aansnijden.jpg',
			imageAlt:
				'Bruidspaar snijdt samen een Italiaanse millefoglie aan in plaats van een klassieke bruidstaart',
			href: '/blog/italiaanse-bruidstaart',
			linkLabel: 'Lees meer over de millefoglie'
		},
		{
			id: 'sweets',
			heading: 'Een sweettable',
			text: 'Cookies, brownies en tartelettes, naast een kleinere taart of in plaats van de taart. De porties verdeel je zoals jullie willen.',
			image: '/images/sweettable-bruiloft.jpg',
			imageAlt:
				'Sweettable met een kleine bruidstaart, red velvet cookies, brownies, bananencake en merengues',
			href: '/blog/bruidstaart',
			linkLabel: 'Bekijk onze sweets'
		},
		{
			id: 'tiramisu',
			heading: 'Live tiramisu tussen je gasten door',
			text: 'We lopen rond met een dienblad om de nek en bouwen elke portie waar de gast bij staat. Onze favoriet: ruil je midnight snack in voor tiramisu!',
			image: '/images/tiramisu-cacao-strooien-dienblad.jpg',
			imageAlt: 'Gijs met een hangend dienblad vol verse tiramisu tussen de gasten op een bruiloft',
			imagePosition: 'object-[50%_30%]',
			href: '/blog/tiramisu-bruiloft',
			linkLabel: 'Lees meer over live tiramisu'
		},
		{
			id: 'burrata',
			heading: 'Liever hartig: live burrata',
			text: 'Elke gast krijgt een eigen burrata-bowl met verse stracciatella en Italiaanse toppings en saus naar keuze. Perfect als midnight snack, hartig maar niet zwaar.',
			image: '/images/burrata-bowl-live-opmaken.jpg',
			imageAlt: 'Een burrata-bowl met verse stracciatella en Italiaanse toppings',
			href: '/blog/burrata-catering',
			linkLabel: 'Lees meer over de burrata bar'
		}
	];
	const slug = '/blog/alternatief-bruidstaart';
	const canonical = SITE_URL + slug;
	// Reuses the tiramisu OG image until this post has its own crop in scripts/generate-og.ts.
	const ogImage = SITE_URL + '/og-blog-alternatief-bruidstaart.jpg';
	// Photos shown in this post, for Article / Product structured data.
	const ARTICLE_PHOTOS = [
		'/images/tiramisutaart-bruiloft-aansnijden.jpg',
		'/images/millefoglie-bruidstaart-aansnijden.jpg',
		'/images/sweettable-bruiloft.jpg',
		'/images/tiramisu-cacao-strooien-dienblad.jpg',
		'/images/burrata-bowl-live-opmaken.jpg'
	];
	const datePublished = '2026-11-27';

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
		mentions: [
			{ '@id': SITE_URL + '/#service-toetjes' },
			{ '@id': SITE_URL + '/#service-bruidstaart' },
			{ '@id': SITE_URL + '/#service-borrel' }
		]
	};

	const faqList: BlogFaq[] = [
		{
			id: 'alternatief-welke',
			question: 'Wat is een leuk alternatief voor een bruidstaart?',
			answer:
				'Een tiramisutaart, een Italiaanse millefoglie of een sweettable. Wil je helemaal geen taart, kies dan een live dessert of hapje, zoals tiramisu of burrata die we per gast ter plekke opmaken. Wij maken ze alle vijf.'
		},
		{
			id: 'alternatief-aansnijden',
			question: 'Kan je ook met een alternatief nog een aansnij- en fotomoment creëren?',
			answer:
				'Ja. De tiramisutaart is mooi stevig, zodat je echt kan snijden, en jullie maken hem zelf af met cacao. Bij de millefoglie kan je het laatste fruit en een snufje poedersuiker zelf plaatsen. Dat geeft super mooie plaatjes. Zo heb je wel het klassieke taart moment, maar dan toch net anders.'
		},
		{
			id: 'alternatief-proeven',
			question: 'Kunnen we de taarten eerst proeven?',
			answer:
				'Ja! We organiseren geen losse proeverijen per stel, maar we staan vier keer per jaar op de Open Trouwlocatieroute. Daar kun je gewoon langskomen en proeven. Stuur ons een berichtje, dan laten we weten wanneer en waar we de volgende keer staan.'
		},
		{
			id: 'alternatief-schotelgeld',
			question: 'Moeten we schotelgeld betalen aan onze locatie?',
			answer:
				'Meestal niet. Veel locaties rekenen schotelgeld als zij een meegebrachte taart via hun eigen servies en personeel moeten verwerken. Wij leveren de taart als full-service pakket: bezorgen, opbouwen op locatie en aanwezig blijven tot het aansnijmoment. Borden, bestek, servetten of een presentatietafel kunnen we in overleg meenemen als dat kosten bij de locatie scheelt. Check het wel even in je contract: een enkele locatie rekent een vast bedrag voor externe catering, los van hoe het taartmoment wordt geregeld.'
		},
		BLOG_FAQS_NL.leadtime
	];

	const faqJsonLd = buildFaqJsonLd(faqList, { id: canonical + '#faq' });

	const articleJsonLdHtml = jsonLdScript(articleJsonLd);
	const faqJsonLdHtml = jsonLdScript(faqJsonLd);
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
</svelte:head>

<div id="top" class="bg-background text-foreground">
	<Nav t={nl} contactHref="#aanvraag" />
	<main>
		<article class="mx-auto max-w-3xl px-6 py-16 md:py-24">
			<header class="space-y-4">
				<p class="text-sm font-semibold tracking-wider text-(--brand-magenta) uppercase">
					Liever geen klassieke bruidstaart?
				</p>
				<h1 class="font-heading text-3xl tracking-tight md:text-5xl">
					{headline}
				</h1>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Een goed alternatief voor een bruidstaart is een tiramisutaart, een Italiaanse millefoglie
					of een sweettable. Of je slaat de taart over en kiest live tiramisu of burrata, per gast
					ter plekke gemaakt. Zo heb je wel het klassieke taart moment, maar dan toch net anders.
				</p>
			</header>

			<BlogSummary reviews={nl.reviews.items} quotes={2}>
				<li><strong>Tiramisutaart:</strong> vanaf €475 voor 50 personen.</li>
				<li><strong>Italiaanse millefoglie:</strong> vanaf €395 voor 25 gasten.</li>
				<li><strong>Sweettable:</strong> €6 tot €8 per portie, naast of in plaats van de taart.</li>
				<li><strong>Live tiramisu of burrata:</strong> vanaf €425 voor 50 gasten.</li>
			</BlogSummary>

			<BlogTopCta event="bruidstaart_alternatief" />

			{#each alternatives as alt, i (alt.id)}
				<section class="mt-12 flex flex-col gap-5 sm:flex-row sm:items-start">
					<div class="aspect-4/3 overflow-hidden rounded-xl bg-muted sm:w-56 sm:shrink-0">
						<Picture
							src={alt.image}
							alt={alt.imageAlt}
							sizes="(min-width: 640px) 224px, 100vw"
							loading="lazy"
							class="size-full object-cover {alt.imagePosition ?? ''}"
						/>
					</div>
					<div class="space-y-2">
						<h2 class="font-heading text-2xl tracking-tight">{i + 1}. {alt.heading}</h2>
						<p class="text-base leading-relaxed text-muted-foreground md:text-lg">{alt.text}</p>
						<a
							href={alt.href}
							data-umami-event="blog_bruidstaart_alternatief_link_{alt.id}"
							class="inline-block text-base underline hover:text-foreground">{alt.linkLabel}</a
						>
					</div>
				</section>
			{/each}

			<section
				class="mt-12 space-y-4"
				use:trackInView={{ event: 'blog_bruidstaart_alternatief_prices_view' }}
			>
				<h2 class="font-heading text-2xl tracking-tight md:text-3xl">De prijzen op een rij</h2>
				<p class="text-base leading-relaxed text-muted-foreground md:text-lg">
					Dit zijn pakketprijzen, excl. btw. Bezorgen, opbouwen op locatie en dieetwensen zijn
					inbegrepen.
				</p>
				<div class="overflow-x-auto rounded-xl border border-border px-5 py-4">
					<table class="w-full border-collapse text-sm">
						<thead class="text-left text-muted-foreground">
							<tr class="border-b border-border/60">
								<th class="py-2 pr-3 font-medium"></th>
								<th class="py-2 pr-3 text-right font-medium">50 gasten</th>
								<th class="py-2 text-right font-medium">100 gasten</th>
							</tr>
						</thead>
						<tbody class="text-muted-foreground">
							<tr class="border-b border-border/60">
								<td class="py-2 pr-3 text-foreground">Tiramisutaart</td>
								<td class="py-2 pr-3 text-right font-medium text-foreground">€475</td>
								<td class="py-2 text-right font-medium text-foreground">€795</td>
							</tr>
							<tr class="border-b border-border/60">
								<td class="py-2 pr-3 text-foreground">Italiaanse millefoglie</td>
								<td class="py-2 pr-3 text-right font-medium text-foreground">€525</td>
								<td class="py-2 text-right font-medium text-foreground">€845</td>
							</tr>
							<tr class="border-b border-border/60">
								<td class="py-2 pr-3 text-foreground">Live tiramisu</td>
								<td class="py-2 pr-3 text-right font-medium text-foreground">€425</td>
								<td class="py-2 text-right font-medium text-foreground">€650</td>
							</tr>
							<tr class="border-b border-border/60">
								<td class="py-2 pr-3 text-foreground">Live burrata</td>
								<td class="py-2 pr-3 text-right font-medium text-foreground">€450</td>
								<td class="py-2 text-right font-medium text-foreground">€700</td>
							</tr>
							<tr>
								<td class="py-2 pr-3 text-foreground">Sweets</td>
								<td class="py-2 text-right font-medium text-foreground" colspan="2">
									€6 tot €8 per portie
								</td>
							</tr>
						</tbody>
					</table>
					<p class="mt-3 text-xs leading-relaxed text-muted-foreground">
						Reiskosten zijn inbegrepen tot ~30km rondom Hilversum (Het Gooi, Amersfoort, Amsterdam
						en Utrecht). Hierbuiten brengen wij reiskosten in rekening voor de extra kilometers.
					</p>
				</div>
			</section>

			<BlogOtherCakes
				ids={['klassiek']}
				event="bruidstaart_alternatief"
				heading="Toch liever klassiek?"
			>
				Wij maken ook klassieke hoge bruidstaarten in 6 smaken.
			</BlogOtherCakes>

			<BlogContactForm
				event="bruidstaart_alternatief"
				heading="Een andere bruidstaart op jullie dag? Stuur ons je datum."
				intro="Stuur ons je datum, locatie en aantal gasten. Je hoort dezelfde dag nog of we nog vrij zijn, met een voorstel erbij: een tiramisutaart, een millefoglie, sweets, of live tiramisu of burrata."
				preselect="tiramisu-taart"
				cards={[
					'tiramisu-taart',
					'millefeuille',
					'sweettable',
					'tiramisu-live',
					'burrata-live',
					'anders'
				]}
			/>

			<BlogFaqSection
				items={faqList}
				intro="Alles wat je je afvraagt over een alternatief voor de bruidstaart."
			/>
		</article>
	</main>
	<Footer t={nl} />
</div>
