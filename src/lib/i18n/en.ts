import type { Translations } from './types';

const HERO_IMAGE = '/images/charlotte-hangend-dienblad-tussen-gasten.jpg';
const HERO_CAKE_IMAGE = '/images/tiramisutaart-bruiloft-aansnijden.jpg';
const TOETJES_IMAGE = '/images/tiramisu-hangend-dienblad.jpg';
const BORREL_IMAGE = '/images/burrata-bowl-live-opmaken.jpg';

export const en: Translations = {
	meta: {
		title: 'Live bites catering and wedding cakes | Hangende Hapjes',
		description:
			'Fresh tiramisu, burrata bowls and wedding cakes, made on the spot for your guests. Catering for weddings, receptions and corporate events. From €425.'
	},
	nav: {
		about: 'About',
		products: 'Products',
		photos: 'Photos',
		contact: 'Contact',
		homeHref: '/en',
		switchLabel: 'NL',
		switchHref: '/',
		otherLabel: 'Nederlands'
	},
	hero: {
		eyebrow: 'Entertaining Food',
		title: 'Bites your guests will remember.',
		subtitle:
			'Right in the middle of your guests, we make the tastiest bites live, with a chat and a smile. We even build wedding cakes on location, so everything is just perfect.',
		secondaryCta: 'See our concepts',
		image: HERO_IMAGE,
		imageAlt: 'Charlotte of Hangende Hapjes with the hanging tray around her neck among the guests',
		cakeImage: HERO_CAKE_IMAGE,
		cakeImageAlt: 'A newlywed couple cutting a big tiramisu cake together'
	},
	about: {
		heading: 'Who do the bites hang from?',
		body: [
			'That’s Charlotte and Gijs. Almost one year married and 12 years together, and if there’s one thing that genuinely makes us happy, it’s putting on food for other people. We’re bringing the experience of countless parties and dinners at home into our first catering concept.',
			'But if there’s one thing we don’t see eye to eye on, it’s food. Charlotte has a real sweet tooth and loves baking, but is also a fan of "hearty" and "classic" food. Gijs on the other hand loves everything new and different, and savoury cooking is more his passion.',
			'Lucky for you, that only works in your favour! Two really fun concepts, savoury and sweet, for your wedding, drinks, reception, walking dinner or corporate event.'
		],
		photo: {
			src: '/images/charlotte-gijs-hangende-hapjes.jpg',
			alt: 'Charlotte and Gijs of Hangende Hapjes together with their hanging tray'
		}
	},
	products: {
		heading: 'Fresh from the tray, or as a cake',
		intro:
			'Tiramisu or burrata, built live for each guest as we walk between your guests. Or a wedding cake by Charlotte as the showstopper. Pick one, or just combine them.',
		items: [
			{
				id: 'toetjes',
				kicker: 'Sweet · classic',
				name: 'Tiramisu',
				pitch: 'Fresh tiramisu built live for each guest while serving.',
				priceFrom: 'From €425',
				priceNote: 'for 50 guests',
				bullets: [
					'Two ladyfingers, drenched with espresso and liqueur',
					'Classic mascarpone cream with pasteurised eggs',
					'And of course a nice layer of cocoa',
					'Homemade by Charlotte',
					'From €425 for 50 portions · €650 for 100 · larger events on request'
				],
				image: TOETJES_IMAGE,
				imageAlt: 'Gijs dusting cocoa over a fresh portion of tiramisu above the hanging tray'
			},
			{
				id: 'borrel',
				kicker: 'Savoury · new & different',
				name: 'Burrata',
				pitch: 'Burrata bowl with your choice of toppings and dips.',
				priceFrom: 'From €450',
				priceNote: 'for 50 guests',
				bullets: [
					'Stracciatella — the creamy inside of a burrata',
					'Scrocchi toasts to dip with',
					{
						label: '2 toppings of your choice',
						options: [
							'crispy prosciutto',
							'tomato salsa',
							'pine nuts',
							'figs',
							'grilled peach',
							'spicy nduja',
							'pistachios',
							'parmigiano flakes'
						]
					},
					{
						label: '1 sauce of your choice',
						options: ['olive oil', 'balsamic', 'truffle oil', 'pesto', 'spicy honey']
					},
					'From €450 for 50 portions · €700 for 100 · larger events on request'
				],
				image: BORREL_IMAGE,
				imageAlt: 'A burrata bowl being built on the spot above the hanging tray'
			}
		],
		hapjesHeading: 'Hanging bites',
		cakes: {
			heading: 'Wedding cakes',
			items: [
				{
					id: 'tiramisutaart',
					kicker: 'Sweet · built on the spot',
					name: 'Tiramisu cake',
					pitch: 'A big tiramisu cake we build on location. You finish it yourselves with cocoa.',
					priceFrom: 'From €475',
					priceNote: 'for 50 guests',
					href: '/blog/tiramisu-bruiloft',
					image: '/images/tiramisutaart-bruiloft-punt.jpg',
					imageAlt: 'A newlywed couple serving a slice of tiramisu cake onto a plate',
					position: 'object-[30%_50%]'
				},
				{
					id: 'klassiek',
					kicker: 'Classic · made to order',
					name: 'Classic wedding cake',
					pitch: 'Buttercream cake in 6 flavours, with the finish and flowers of your choice.',
					priceFrom: 'From €11.50',
					priceNote: 'per person',
					href: '/blog/bruidstaart',
					image: '/images/bruidstaart-aansnijden-rode-rozen.jpg',
					imageAlt: 'A couple cutting a tall classic wedding cake'
				},
				{
					id: 'italiaans',
					kicker: 'Italian · fresh fruit',
					name: 'Italian wedding cake',
					pitch: 'Millefoglie with thin layers of puff pastry, light cream and fresh red fruit.',
					priceFrom: 'From €525',
					priceNote: 'for 50 guests',
					href: '/blog/italiaanse-bruidstaart',
					image: '/images/millefoglie-bruidstaart-aansnijden.jpg',
					imageAlt: 'A couple cutting an Italian millefoglie wedding cake together'
				}
			]
		},
		priceFooter: 'Prices exclude VAT · Travel included across the Gooi, Amsterdam and Utrecht.',
		priceCta: 'Request a quote'
	},
	faq: {
		eyebrow: 'Why Hangende Hapjes',
		why: [
			{
				heading: 'Food as Entertainment',
				body: 'Nobody forgets a bite that’s plated up live in front of them. We love dancing and chatting along with your guests while they get an experience to remember the event by.'
			},
			{
				heading: 'Personal & seriously tasty',
				body: 'It’s always Charlotte or Gijs, every email and every bite. We’re happy to adapt our clothing, bite choices and timing so it’s exactly what you’re looking for. And homemade tastes best, of course.'
			},
			{
				heading: 'Unique Wedding Cakes',
				body: 'Whether it’s a custom classic cake with the best flavours or a modern Italian cake, everything is just the way you want it. Spectacle guaranteed, especially when we build it live and you add the finishing touch yourselves.'
			}
		],
		srHeading: 'Frequently asked questions',
		items: [
			{
				id: 'occasions',
				question: 'What kind of events do you serve?',
				answer:
					'Weddings, receptions, drinks parties and corporate events. Our bites work just as well as a walking dinner, a “grazing” moment during drinks, or a midnight snack late in the night. Drop us a line and we’ll think along.'
			},
			{
				id: 'booking',
				question: 'How does booking work and how far in advance?',
				answer:
					'Fill in the contact form with your date, location and number of guests. You’ll hear from us the same day, with a tailored proposal. Sound good? Then the booking is set. We can often turn things around quickly, sometimes even same-day, but to be safe we recommend booking at least 2 to 3 months ahead.'
			},
			{
				id: 'travel',
				question: 'Do you charge travel costs?',
				answer:
					'Travel is included for the Gooi region, Amsterdam, Utrecht, Amersfoort and Almere. Beyond that, we charge travel costs for the extra kilometres.'
			},
			{
				id: 'combine',
				question: 'Can I book both concepts, and who comes to serve?',
				answer:
					'Sure, you can book both concepts separately or together at the same party. Some hosts pick the burrata during the drinks/reception and the tiramisu for dessert. Combine both at one event and you get €125 off, because we only have to travel out and set up once. Both Gijs and Charlotte make delicious tiramisu and burrata bowls — who comes depends on availability and isn’t tied to which concept you pick.'
			},
			{
				id: 'portion',
				question: 'How big is a portion?',
				answer:
					'A portion is about the same size as 2 or 3 standard bites (crostini, bar snacks etc.). Guests get a tidy little dish that’s well-filled with something tasty. We go for quality and you see it in how we present the bites and how they taste.'
			},
			{
				id: 'diet',
				question: 'Do you cater for allergies or dietary preferences?',
				answer:
					'Yes, we’re happy to think along. The tiramisu can be made alcohol-free and caffeine-free, and we can bring a lactose- and gluten-free tiramisu as an alternative. Unfortunately we don’t have a vegan tiramisu, so for vegan guests we bring a different cake instead. The burrata bowl is vegetarian and can also be made gluten-free. Let us know in your request and we’ll see what works.'
			},
			{
				id: 'pace',
				question: 'How fast do you serve?',
				answer:
					'About 50 portions per hour per person. Want it faster? Then we bring an extra server along, at additional cost.'
			},
			{
				id: 'wear',
				question: 'What do you wear?',
				answer:
					'We match our clothing to the theme or dress code of your party. Just let us know in your request.'
			},
			{
				id: 'guests-change',
				question: 'What if the guest count still changes?',
				answer:
					'That’s fine, it almost always does. Up to 14 days before your party we simply adjust the number of portions and settle on the new count. We bring a bit extra anyway, so a few more guests on the day itself is no problem either.'
			},
			{
				id: 'space',
				question: 'How much space do you need?',
				answer:
					'A corner of about two by two metres, a socket and a tap nearby. We bring the table and cooling ourselves. Beyond that we walk around, so we don’t take up a fixed spot in the room.'
			}
		]
	},
	reviews: {
		heading: 'What guests are saying',
		empty:
			'Hangende Hapjes has just started, quotes and reviews are coming here soon. Already tasted the bites? Feel free to send us a note.',
		items: [
			{
				name: 'Michael Demeulemeester',
				rating: 5,
				date: '2026-08-18',
				productId: 'toetjes',
				quote: [
					'Great service! Sorted out quickly, a lovely show, and everyone thought the tiramisu was really tasty. Gluten free, lactose free and alcohol free are all possible too! Brilliant!'
				]
			},
			{
				name: 'Stip Hilversum',
				rating: 5,
				date: '2026-06-11',
				productId: 'borrel',
				avatar:
					'https://lh3.googleusercontent.com/a-/ALV-UjV6dVUTj84XE0qV3PZrYxq7J4LroeRxqpwC99z7kGh-43-jYN4=w144-h144-p-rp-mo-br100',
				quote: [
					'For the opening of our new Stip office we brought in "Hangende Hapjes" for the catering, and that was an excellent choice. All afternoon they walked around with delicious Burrata Bowls, which went down a treat with our guests. There was plenty of choice between different toppings and sauces, so everyone could put together their own favourite combination.',
					'Beyond the excellent quality of the food, "Hangende Hapjes" also stands out for their personal and welcoming approach. They are always up for a chat or an explanation of the dishes and make sure guests feel welcome. The friendly service, professional look and tasteful dishes made our opening complete.',
					'We look back on a very successful collaboration and can wholeheartedly recommend "Hangende Hapjes" for any event.'
				]
			}
		],
		reviewNoun: { one: 'review', other: 'reviews' },
		sourceLabel: 'on Google',
		readAll: 'Read all our reviews',
		cta: {
			text: 'Tasted our bites? Tell us how good they were.',
			button: 'Write a review',
			href: 'https://g.page/r/CYBafahKAvrMEBM/review'
		}
	},
	photos: {
		heading: 'In action',
		intro: 'The latest moments from our events are on Instagram.',
		cta: 'View Instagram',
		blockedTitle: 'The Instagram posts couldn’t load',
		blockedBody:
			'Your browser or an extension (like a tracker or cookie blocker) is blocking the embeds. No worries, you can find all our footage directly on Instagram.'
	},
	contact: {
		heading: 'Book us for your party',
		intro: 'Tell us briefly what you’re planning and you’ll hear from us the same day.',
		labels: {
			name: 'Name',
			email: 'Email',
			phone: 'Phone number',
			eventDate: 'Date',
			location: 'Location',
			guests: 'Number of guests',
			serviceType: 'What would you like?',
			choice: 'What do you have in mind?',
			dagdeel: 'When should we serve?',
			servingTime: 'Or a time',
			referral: 'How did you hear about us?',
			message: 'Message'
		},
		options: {
			tiramisuLive: 'Tiramisu',
			burrataLive: 'Burrata',
			bruidstaart: 'Classic wedding cake',
			millefeuille: 'Italian millefeuille',
			tiramisuTaart: 'Tiramisu cake',
			sweettable: 'Sweet table',
			anders: 'Something else',
			andersNote: 'Made to measure'
		},
		dagdelen: {
			placeholder: 'Pick a moment',
			taartmoment: 'Cake cutting',
			receptie: 'Reception/drinks',
			feest: 'Party',
			dessert: 'Dessert',
			voorgerecht: 'Starter/walking dinner'
		},
		whatsapp: {
			cta: 'Message us on WhatsApp',
			or: 'or',
			prefill: {
				greeting: 'Hi! I have a question about Hangende Hapjes 👋',
				choice: 'Interested in',
				name: 'Name',
				email: 'Email',
				phone: 'Phone',
				date: 'Date',
				guests: 'Number of guests',
				location: 'Location'
			}
		},
		nav: {
			next: 'Next',
			back: 'Back'
		},
		placeholders: {
			name: 'E.g. Charlotte de Vries',
			email: 'e.g. you@email.com',
			phone: 'e.g. 06 12 34 56 78',
			guests: 'e.g. 75',
			location: 'E.g. De Vorstin, Hilversum',
			message: 'Tell us about your party, the vibe, venue, any wishes and more.',
			referral: 'E.g. via Instagram, a friend, Google…',
			choice: 'Tell us briefly what you’re after'
		},
		metaConsent: {
			label:
				'You may tell Meta (Instagram) that I came via an ad, and whether it turned into a booking.',
			hint: 'Meta then gets a hash of your email address and phone number, plus the ad click, your IP address and browser, what you asked for and later the booking amount. That tells us which ads work. No cookies. Optional.'
		},
		optional: 'optional',
		submit: 'Send',
		submitting: 'Sending…',
		successTitle: 'Thanks!',
		successBody: 'We usually reply the same day.',
		errorTitle: 'Sending failed',
		errorBody:
			'Something went wrong. Try again in a bit, or email us directly at info@hangendehapjes.nl.',
		errorRateTitle: 'Just a moment',
		errorRateBody: 'You just submitted something. Try again in a minute.'
	},
	footer: {
		tagline: 'Live bites, deliciously entertaining food.',
		instagram: 'Instagram',
		facebook: 'Facebook',
		tiktok: 'TikTok',
		whatsapp: 'WhatsApp',
		emailLabel: 'Email',
		photoCredit: 'Photography by',
		resourceLinks: [
			{
				label: 'Catering in Hilversum',
				href: '/en/catering/hilversum'
			},
			{
				label: 'Wedding catering',
				href: '/en/catering/bruiloft'
			},
			{
				label: 'Company party catering',
				href: '/en/catering/bedrijfsfeest'
			}
		]
	}
};
