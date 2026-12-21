<script lang="ts">
	import { formatSheetTime } from '$lib/draaiboek';
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import {
		calcTotals,
		formatDateNL,
		formatEUR,
		lineNet,
		round2,
		type Totals
	} from '$lib/admin/calc';
	import { TERMS_LINK_PHRASE, termsSummaryFor, type PublicQuoteVersion } from '$lib/deals';
	import Picture from '$lib/components/Picture.svelte';
	import { portalProduct } from '$lib/portal-product';
	import WhatsAppIcon from '$lib/components/WhatsAppIcon.svelte';
	import { WHATSAPP_URL } from '$lib/site-config';
	import Check from '@lucide/svelte/icons/check';
	import Lock from '@lucide/svelte/icons/lock';
	import FileText from '@lucide/svelte/icons/file-text';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Calendar from '@lucide/svelte/icons/calendar-days';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Users from '@lucide/svelte/icons/users';
	import { tick } from 'svelte';

	let { data, form } = $props();

	const d = $derived(data.deal);
	const product = $derived(portalProduct(d.choice, d.serviceType));
	const payAfterwards = $derived(d.paymentTerm === 'achteraf');

	// One flowing paragraph, split around "algemene voorwaarden" so that phrase
	// can be a link without the copy living in two places. Joining the summary
	// keeps the rendered text identical to what the acceptance snapshot stores.
	const termsText = $derived(termsSummaryFor(d.paymentTerm).join(' '));
	const termsLinkAt = $derived(termsText.indexOf(TERMS_LINK_PHRASE));
	const termsBefore = $derived(termsLinkAt < 0 ? termsText : termsText.slice(0, termsLinkAt));
	const termsAfter = $derived(
		termsLinkAt < 0 ? '' : termsText.slice(termsLinkAt + TERMS_LINK_PHRASE.length)
	);

	const signed = $derived(Boolean(d.acceptedTermsAt || form?.accepted));
	const eventDate = $derived(
		d.eventDate ? formatDateNL(d.eventDate) : d.eventDateText || 'Datum nog af te stemmen'
	);

	const depositPaid = $derived(d.depositStatus === 'paid' || d.depositStatus === 'waived');
	const finalPaid = $derived(d.finalPaymentStatus === 'paid');
	const paymentReceived = $derived(d.depositStatus === 'paid' || finalPaid);
	// Payment unlocks on the akkoord, not on a practical-info save.
	const canPayDeposit = $derived(!payAfterwards && signed && !!d.depositLink && !depositPaid);
	const canPayFinal = $derived(
		signed && !!d.finalPaymentLink && !finalPaid && d.finalPaymentStatus !== 'waived'
	);

	const finalInvoice = $derived(d.invoices.findLast((inv) => inv.invoiceType === 'eind'));

	const activeQuote = $derived(
		d.quoteVersions.find((q) => q.id === d.activeQuoteId) ?? d.quoteVersions.find((q) => q.active)
	);
	const otherQuotes = $derived(d.quoteVersions.filter((q) => q.id !== activeQuote?.id));
	const quoteTotals = (quote: PublicQuoteVersion) =>
		calcTotals(quote.lineItems, { mode: quote.discountMode, value: quote.discountValue });
	const totals = $derived(activeQuote ? quoteTotals(activeQuote) : null);
	const total = $derived(totals?.total ?? d.offerteAmount);

	// Same 14 days as the offerte terms and the FAQ: final numbers, dieetwensen
	// and the practical details at the latest two weeks before the event.
	const OPS_DAYS_BEFORE = 14;
	const opsDeadline = $derived.by(() => {
		if (!d.eventDate) return '';
		const noon = Date.parse(`${d.eventDate}T12:00:00Z`);
		return new Date(noon - OPS_DAYS_BEFORE * 86_400_000).toISOString().slice(0, 10);
	});
	// Done when every question has an answer, not on the first save: a client
	// who filled in one field still has the rest to do before the deadline.
	const answered = $derived(d.opsQuestions.filter((q) => d.opsJson[q.key]?.trim()).length);
	const opsDone = $derived(d.opsQuestions.length > 0 && answered === d.opsQuestions.length);
	const eventPassed = $derived(Boolean(d.eventDate && d.eventDate < data.today));

	const ask = $derived(d.questionsOpen && d.opsQuestions.length > 0);
	const needsInfo = $derived(ask && !opsDone && !eventPassed);
	const needsDeposit = $derived(!payAfterwards && !depositPaid);
	const hasQuestions = $derived((ask || d.questionsLater) && d.opsQuestions.length > 0);
	const deadlineText = $derived(
		opsDeadline
			? `uiterlijk ${formatDateNL(opsDeadline)}`
			: `uiterlijk ${OPS_DAYS_BEFORE} dagen voor het feest`
	);
	const booked = $derived(signed && !needsDeposit);
	const currentStep = $derived(!signed ? 1 : eventPassed ? 5 : !booked ? 1 : opsDone ? 4 : 3);
	const steps = $derived([
		{
			title: 'Akkoord geven',
			body: payAfterwards
				? 'Als je tekent, staat je datum vast. Je betaalt pas na het feest.'
				: 'Je tekent de offerte en betaalt 50% aan. Zodra de aanbetaling binnen is, staat je datum vast.'
		},
		{
			title: 'Samen de details afstemmen',
			body: product.planningText
		},
		{
			title: 'Het definitieve draaiboek',
			body: `Geef ons uiterlijk ${OPS_DAYS_BEFORE} dagen voor het feest${opsDeadline ? ` (${formatDateNL(opsDeadline)})` : ''} de tijden, het definitieve aantal gasten en eventuele dieetwensen en allergieën door.`
		},
		{
			title: 'Het feest',
			body: product.eventText
		},
		{
			title: payAfterwards ? 'Factuur' : 'Eindfactuur',
			body: payAfterwards
				? 'Na het feest betaal je in één keer.'
				: 'Na het feest krijg je de factuur. Je aanbetaling gaat er natuurlijk af.'
		}
	]);
	const stepText = $derived.by(() => {
		if (needsDeposit)
			return canPayDeposit
				? 'We hebben je akkoord! Met de aanbetaling zet je je datum vast.'
				: 'We hebben je akkoord! We zetten de betaallink hier voor je klaar.';
		if (canPayFinal) return 'Je factuur staat klaar. Dankjewel voor het feest!';
		if (needsInfo && opsDeadline && opsDeadline < data.today)
			return 'Het feest komt dichtbij! Geef je de laatste details nog even door?';
		if (needsInfo)
			return `Je datum staat vast! We stemmen de details samen af. Geef je de definitieve gegevens ${deadlineText} door?`;
		if (eventPassed)
			return finalPaid
				? 'Alles is betaald. Dankjewel dat we erbij mochten zijn!'
				: 'Dankjewel voor het feest! Je vindt je factuur hier zodra die klaar is.';
		return opsDone
			? 'Dankjewel voor alle gegevens! Verandert er nog iets? Laat het ons even weten.'
			: 'Je datum staat vast! We stemmen de details samen af.';
	});
	let message = $state('');
	const whatsappHref = $derived(
		message.trim() ? `${WHATSAPP_URL}?text=${encodeURIComponent(message.trim())}` : WHATSAPP_URL
	);
	let sending = $state(false);
	let signing = $state(false);
	let submitting = $state(false);
	let messageField = $state<HTMLTextAreaElement | null>(null);
	let suggestedMessage = '';
	async function requestOption(label: string) {
		const suggestion = `Hoi Charlotte en Gijs, we gaan graag voor “${label}”. Kunnen jullie de offerte aanpassen?`;
		if (!message.trim() || message === suggestedMessage) {
			message = suggestion;
			suggestedMessage = suggestion;
		}
		await compose();
	}
	async function compose() {
		await tick();
		messageField?.focus();
		messageField?.scrollIntoView({ block: 'center' });
	}
	const faqLabel = 'Veelgestelde vragen';
	const invoiceLabel = (type: string) =>
		type === 'aanbetaling' ? 'Aanbetalingsfactuur' : type === 'eind' ? 'Eindfactuur' : 'Factuur';
	const btnClass =
		'flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-3 py-2 text-center text-sm font-semibold text-white hover:bg-(--brand-amaranth)';
</script>

<svelte:head>
	<title>{signed ? 'Jouw boeking' : 'Jouw offerte'} · Hangende Hapjes</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

{#snippet breakdown(quote: PublicQuoteVersion, figures: Totals)}
	{#if quote.notes}<p class="mt-3 text-sm whitespace-pre-line">
			{quote.notes}
		</p>{/if}
	<div class="mt-4 grid gap-2 border-t pt-4 text-sm tabular-nums">
		{#each quote.lineItems as line, i (i)}
			<div class="flex justify-between gap-3">
				<span class="text-muted-foreground">
					{line.description || 'Offerteregel'}
					{#if line.qty > 1 && line.unitPrice > 0 && !line.description.includes('€')}
						<span class="text-xs">({line.qty} × {formatEUR(line.unitPrice)})</span>
					{/if}
				</span>
				<span class="shrink-0">{lineNet(line) !== 0 ? formatEUR(lineNet(line)) : 'inbegrepen'}</span
				>
			</div>
		{/each}
		{#if figures.totalDiscount > 0}
			<div class="flex justify-between gap-3">
				<span class="text-muted-foreground">Korting</span>
				<span>-{formatEUR(figures.totalDiscount)}</span>
			</div>
		{/if}
		<div class="mt-2 grid gap-1 border-t pt-3">
			{#if figures.btwGroups.length}
				<div class="flex justify-between gap-3 text-muted-foreground">
					<span>Subtotaal excl. btw</span>
					<span>{formatEUR(figures.subtotal)}</span>
				</div>
				{#each figures.btwGroups as g (g.rate)}
					<div class="flex justify-between gap-3 text-muted-foreground">
						<span>Btw ({g.rate}%)</span>
						<span>{formatEUR(g.tax)}</span>
					</div>
				{/each}
			{/if}
			<div class="flex items-baseline justify-between gap-3">
				<span>
					<b>Totaal</b> <span class="text-xs text-muted-foreground">incl. btw</span>
				</span>
				<b class="font-heading text-2xl whitespace-nowrap">{formatEUR(figures.total)}</b>
			</div>
		</div>
	</div>
{/snippet}

{#snippet payLine(label: string, amount: number | null, paid: boolean, note: string)}
	{#if paid}
		<div class="paid-line flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
			<h2 class="flex items-center gap-2 font-heading text-xl font-semibold">
				<Check class="size-5 shrink-0" />
				{label} betaald
			</h2>
			{#if amount != null}<strong
					class="ml-auto text-lg whitespace-nowrap text-(--brand-teal) tabular-nums"
					>{formatEUR(amount)}</strong
				>{/if}
		</div>
		{#if note}<p class="ml-7 text-sm text-muted-foreground">{note}</p>{/if}
	{:else}
		<div class="flex items-baseline justify-between gap-3">
			<span
				>{label}
				{#if note}<span class="block text-xs text-muted-foreground">{note}</span>{/if}
			</span>
			{#if amount != null}<span class="whitespace-nowrap tabular-nums">{formatEUR(amount)}</span
				>{/if}
		</div>
	{/if}
{/snippet}

{#snippet timeline()}
	<section id="stappen" class="scroll-mt-4 p-4 max-md:order-8">
		<h2 class="font-heading text-xl font-semibold">
			{signed ? 'Je boeking stap voor stap' : 'Hoe gaat het verder?'}
		</h2>
		<ol class="timeline mt-4">
			{#each steps as step, i (step.title)}
				{@const done = i + 1 < currentStep || (i === 4 && finalPaid)}
				<li aria-current={!done && i + 1 === currentStep ? 'step' : undefined}>
					<span class:done
						>{#if done}<Check class="size-4" aria-label="Afgerond" />{:else}{i + 1}{/if}</span
					>
					<div>
						<h3 class="font-semibold">{step.title}</h3>
						<p class="mt-0.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
					</div>
				</li>
			{/each}
		</ol>
	</section>
{/snippet}

<main class="mx-auto max-w-[1040px] px-3.5 pb-14 [overflow-wrap:anywhere] sm:px-7">
	<header class="py-4 sm:py-5">
		<a
			href="/"
			class="font-wordmark text-sm font-bold tracking-[0.08em] whitespace-nowrap text-(--brand-teal) uppercase sm:text-lg"
			target="_blank"
			rel="noreferrer">Hangende Hapjes</a
		>
	</header>
	{#if form?.error}
		<p role="alert" class="mb-4 border border-destructive/40 bg-destructive/5 p-3 text-destructive">
			{form.error}
		</p>
	{:else if form?.accepted}
		<p role="status" class="mb-4 bg-card p-3">
			Dankjewel, je akkoord is binnen! Je krijgt een bevestiging per mail.
		</p>
	{/if}

	<section class="hero panel">
		<div class="photo">
			<Picture
				src={product.image}
				alt={product.imageAlt}
				sizes="(max-width: 700px) 90px, 210px"
				loading="eager"
				fetchpriority="high"
				class="absolute inset-0 size-full object-cover {product.position ?? ''}"
			/>
		</div>
		<div class="intro">
			{#if signed}<div class="eyebrow">Jouw boeking</div>{/if}
			<h1 class="font-heading font-semibold tracking-tight">
				<a
					class="product-link"
					href={product.href}
					target="_blank"
					rel="noreferrer"
					title={product.linkLabel}
				>
					{product.name}&nbsp;<ExternalLink
						class="inline size-[0.62em] align-baseline"
						aria-hidden="true"
					/>
					<span class="sr-only">(opent in een nieuw tabblad)</span>
				</a>
			</h1>
		</div>
		<div class="story">
			<p>{signed ? stepText : product.pitch}</p>
		</div>
		<div class="event">
			<span><Calendar />{eventDate}</span>
			{#if d.guests}<span><Users />{d.guests} gasten</span>{/if}
			{#if d.location}<span><MapPin />{d.location}</span>{/if}
		</div>
		{#if !signed && activeQuote && total != null}
			<a href="#voorstel" class="jump"
				><span>Bekijk je offerte</span><strong>{formatEUR(total)}</strong><ChevronDown
					class="size-4"
				/></a
			>
		{/if}
	</section>
	<div class="columns mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
		<div class="grid min-w-0 gap-4 max-md:contents">
			<section id="contact" class="panel max-md:order-1">
				<div class="flex items-center gap-3">
					<div class="size-11 shrink-0 overflow-hidden rounded-full">
						<Picture
							src="/images/charlotte-gijs-hangende-hapjes.jpg"
							alt=""
							sizes="56px"
							class="size-full object-cover"
						/>
					</div>
					<h2 class="font-heading text-xl font-semibold">Van Charlotte en Gijs</h2>
				</div>
				<p class="mt-3 text-[0.925rem] leading-relaxed whitespace-pre-line">
					{d.portalNote ||
						(signed
							? 'Nog een vraag of iets vergeten? Ook na je akkoord kun je ons gewoon een berichtje sturen. We denken graag mee!'
							: 'Wat leuk dat je aan ons denkt! Kijk rustig of dit bij jullie feest past. Nog aan het twijfelen over de smaken of het aantal gasten? Vertel het ons, we denken graag mee.')}
				</p>
				<form
					class="mt-4 grid gap-2"
					method="POST"
					action="?/message"
					use:enhance={() => {
						sending = true;
						return async ({ update, result }) => {
							try {
								await update({ reset: false, invalidateAll: false });
								if (result.type === 'success') message = '';
							} finally {
								sending = false;
							}
						};
					}}
				>
					<Textarea
						bind:ref={messageField}
						bind:value={message}
						class="max-h-48 w-full min-w-0 bg-white break-words"
						id="message"
						name="message"
						aria-label="Stel een vraag"
						placeholder="Stel een vraag of deel je wensen…"
						rows={2}
						required
						readonly={sending}
						maxlength={2000}
					/>
					{#if form?.messageError}<p class="text-sm text-destructive" role="alert">
							{form.messageError}
						</p>{/if}

					<div class="flex flex-wrap items-center gap-2">
						<a
							class="link faq mr-auto"
							href={product.href + '#faq'}
							aria-label={faqLabel}
							title={faqLabel}
							target="_blank"
							rel="noreferrer"
						>
							<span class="short">FAQ</span><span class="full text-balance">{faqLabel}</span>
							<ArrowUpRight class="size-3 shrink-0" />
						</a>
						<Button
							type="submit"
							size="lg"
							class="h-11 px-2.5 font-semibold hover:bg-primary/85"
							disabled={sending || !message.trim()}
						>
							{sending ? 'Bezig…' : 'Versturen'}
						</Button>
						<span class="or text-sm text-muted-foreground">of</span>
						<Button
							href={whatsappHref}
							variant="outline"
							size="lg"
							class="h-11 gap-1.5 px-2.5"
							target="_blank"
							rel="noopener noreferrer"
						>
							<WhatsAppIcon />WhatsApp
						</Button>
					</div>
					{#if !message && (form?.messageSent || form?.demoMessage)}
						<p role="status" class="text-sm font-semibold">
							{form.demoMessage
								? 'Demo: je bericht is niet verstuurd.'
								: 'Dankjewel! Je bericht is verstuurd. We mailen je terug.'}
						</p>
					{/if}
				</form>
			</section>
			{#if ask}
				<section id="praktisch" class="panel scroll-mt-6 max-md:order-4">
					<h2 class="mb-3 font-heading text-xl font-semibold">Draaiboek</h2>
					<!--
						`update({ reset: false })` is load-bearing. SvelteKit's default enhance
						resets the form on success, which snaps every textarea back to its
						mount-time defaultValue (empty) even though the answers saved fine. The
						client then sees blank fields and the next save posts those blanks over
						the stored answers.
					-->
					<form
						method="POST"
						action="?/saveOps"
						use:enhance={() =>
							async ({ update }) => {
								await update({ reset: false });
							}}
					>
						<p class="text-sm text-muted-foreground">
							{#if eventPassed}
								Dit zijn de gegevens van het feest.
							{:else if opsDeadline && opsDeadline < data.today}
								{#if opsDone}Dankjewel! Is er nog iets veranderd? Neem dan even contact met ons op.
								{:else}Geef de laatste details zo snel mogelijk door. Lukt dat niet? App of mail ons
									even.{/if}
							{:else}
								{opsDone
									? 'Dankjewel! Je kunt je antwoorden nog aanpassen.'
									: 'Vul alvast in wat je weet. Je kunt later nog iets aanpassen.'}
								We ontvangen de definitieve gegevens graag
								<b class="text-foreground">{deadlineText}</b>{#if opsDeadline}, {OPS_DAYS_BEFORE} dagen
									voor het feest{/if}.
							{/if}
						</p>
						<div class="mt-5 grid gap-5">
							{#each d.opsQuestions as q (q.key)}
								<!--
									`min-w-0` is required: the textarea uses `field-sizing: content`, and a
									grid item defaults to `min-width: auto`, so one long unbroken token (an
									email address, a URL) makes the field grow past the viewport and drags
									the whole page wide with it.
								-->
								<div class="min-w-0 space-y-1.5">
									<Label for={q.key} class="text-sm leading-snug">{q.label}</Label>
									{#if q.key === 'servingMoment'}
										<p class="text-xs text-muted-foreground">
											Heb je al een draaiboek? Je kunt hier ook de link delen.
										</p>
									{/if}
									<Textarea
										id={q.key}
										name={q.key}
										rows={2}
										value={d.opsJson[q.key] ?? ''}
										maxlength={3000}
										class="w-full max-w-full text-base break-words"
									/>
								</div>
							{/each}
						</div>
						<div class="mt-4 flex flex-wrap items-center gap-3">
							<Button type="submit" class="h-11 rounded-full px-6">Opslaan</Button
							>{#if form?.savedOps}
								<span role="status">Opgeslagen!</span>
								{#if d.draaiboek}
									<a
										class="link"
										href="/klantportaal/{data.token}/draaiboek"
										target="_blank"
										rel="noreferrer">Bekijk draaiboek<ArrowUpRight class="size-3.5" /></a
									>
								{/if}
							{/if}
							{#if d.opsCompletedAt}
								<span class="text-xs text-muted-foreground">
									Laatst opgeslagen op {formatSheetTime(d.opsCompletedAt)}
								</span>
							{/if}
						</div>
					</form>
				</section>
			{:else if signed && d.questionsLater && hasQuestions}
				<section class="panel flex items-start gap-2 text-sm max-md:order-5">
					<Lock class="mt-0.5 size-4 shrink-0 text-muted-foreground" />
					<span>
						<b class="block">Draaiboek</b>
						<span class="text-muted-foreground">
							Na de aanbetaling kun je hier de tijden, het aantal gasten en dieetwensen invullen. We
							ontvangen ze graag {deadlineText}.
						</span>
					</span>
				</section>
			{/if}

			{#if !ask}{@render timeline()}{/if}
		</div>
		<div class="grid min-w-0 gap-4 max-md:contents">
			<section
				id="voorstel"
				class="panel scroll-mt-4 {signed && ask && !needsDeposit && !canPayFinal
					? 'max-md:order-6'
					: 'max-md:order-2'}"
			>
				{#if activeQuote}
					<h2 class="font-heading text-xl font-semibold">Offerte</h2>
					{#if totals}{@render breakdown(activeQuote, totals)}{/if}
					{#if !signed}
						{#if payAfterwards}
							<p class="mt-3 text-sm text-muted-foreground">
								Je datum staat vast zodra je tekent. Je betaalt in één keer na het feest.
							</p>
						{:else}
							<details class="mt-1 text-sm text-muted-foreground">
								<summary
									class="flex min-h-11 cursor-pointer items-center gap-1.5 hover:text-foreground"
								>
									We werken met een aanbetaling van 50%. <ChevronDown class="size-4 shrink-0" />
								</summary>
								<div class="grid gap-1.5 pb-2 tabular-nums">
									<div class="flex justify-between gap-2">
										<span>Na je akkoord</span>
										<span class="whitespace-nowrap"
											>{d.depositAmount == null ? '50%' : formatEUR(d.depositAmount)}</span
										>
									</div>
									<p>
										Zodra de aanbetaling binnen is, staat je datum vast. Na het feest verrekenen we
										de aanbetaling op de eindfactuur.
									</p>
								</div>
							</details>
						{/if}
						{#if otherQuotes.length && totals}
							<div class="my-4 grid gap-2 text-sm">
								<h3 class="font-semibold">
									{otherQuotes.length === 1 ? 'Andere optie' : 'Andere opties'}
								</h3>
								{#each otherQuotes as q (q.id)}
									{@const figures = quoteTotals(q)}
									{@const difference = round2(figures.total - totals.total)}
									<details class="option rounded-xl border">
										<summary class="flex cursor-pointer items-center justify-between gap-2 p-3">
											<span class="grid gap-1">
												<span class="font-semibold text-(--brand-teal)">{q.label}</span>
												<span class="text-muted-foreground"
													><strong class="text-foreground">{formatEUR(figures.total)}</strong> · {difference ===
													0
														? 'dezelfde prijs'
														: formatEUR(Math.abs(difference)) +
															(difference > 0 ? ' meer' : ' minder')}</span
												>
											</span>
											<ChevronDown class="size-4 shrink-0" />
										</summary>
										<div class="px-3 pb-3">
											{#if q.eventDate && q.eventDate !== d.eventDate}<p>
													Voor {formatDateNL(q.eventDate)}
												</p>{/if}
											{@render breakdown(q, figures)}
											<p class="mt-3 text-muted-foreground">
												Liever deze optie? Stuur ons een berichtje, dan passen we de offerte aan.
											</p>
											<div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
												<button
													class="contact px-3"
													type="button"
													onclick={() => requestOption(q.label)}>Vraag deze optie aan</button
												>
												<a
													class="link"
													href="/klantportaal/{data.token}/offerte/{q.id}"
													target="_blank"
													rel="noreferrer"><FileText class="size-4" />Bekijk document</a
												>
											</div>
										</div>
									</details>
								{/each}
							</div>
						{/if}
						<p class="mt-2 mb-4 text-sm">
							{#if d.geldigTot && d.geldigTot < data.today}
								Je optie liep t/m <strong>{formatDateNL(d.geldigTot)}</strong>. We houden je datum
								nog even vast, maar komt er een andere aanvraag voor dezelfde dag, dan kunnen we hem
								vrijgeven. Dat laten we je altijd eerst weten. De prijs blijft hetzelfde.
							{:else if d.geldigTot}
								Je datum staat t/m <strong>{formatDateNL(d.geldigTot)}</strong> voor je in optie. Daarna
								kunnen we hem vrijgeven als er een andere aanvraag binnenkomt, maar dat laten we je altijd
								eerst weten. De prijs blijft hetzelfde.
							{:else}
								We houden je datum 30 dagen voor je in optie. Daarna kunnen we hem vrijgeven als er
								een andere aanvraag binnenkomt, maar dat laten we je altijd eerst weten. De prijs
								blijft hetzelfde.
							{/if}
						</p>
						<a href="#stappen" class="mb-3 block text-sm underline underline-offset-4 md:hidden"
							>Hoe gaat het verder?</a
						>
						<details id="akkoord" bind:open={signing}>
							<summary class={btnClass + ' cursor-pointer gap-2'}
								>{#if signing}Terug naar de offerte{:else if otherQuotes.length && total != null}Bekijk
									en onderteken · {formatEUR(total)}{:else}Bekijk en onderteken{/if}<ChevronDown
									class="size-4"
								/></summary
							>
							<div class="pt-5">
								<form
									method="POST"
									action="?/accept"
									use:enhance={() => {
										submitting = true;
										return async ({ update }) => {
											try {
												await update();
												await tick();
												window.scrollTo(0, 0);
											} finally {
												submitting = false;
											}
										};
									}}
								>
									<h2 class="font-heading text-xl font-semibold">Je offerte ondertekenen</h2>
									<p class="mt-2 text-sm">
										Je kiest voor <b>{activeQuote.label}</b> ({eventDate}) {#if total != null}
											voor <b>{formatEUR(total)}</b> inclusief btw{/if}.
									</p>
									<input type="hidden" name="quoteId" value={activeQuote.id} />
									<input type="hidden" name="revision" value={d.revision} />
									<div class="mt-3 grid gap-3 sm:grid-cols-2">
										<div class="min-w-0 space-y-1.5">
											<Label for="acceptedByName" class="text-sm">Naam</Label>
											<Input
												id="acceptedByName"
												name="acceptedByName"
												required
												maxlength={160}
												value={d.acceptedByName || (d.name.startsWith('[Demo]') ? '' : d.name)}
												class="w-full max-w-full text-base"
											/>
										</div>
										<div class="min-w-0 space-y-1.5">
											<Label for="acceptedAtLocation" class="text-sm"
												>Plaats van ondertekening</Label
											>
											<Input
												id="acceptedAtLocation"
												name="acceptedAtLocation"
												required
												maxlength={160}
												value={d.acceptedAtLocation}
												placeholder="Bijv. Hilversum"
												class="w-full max-w-full text-base"
											/>
										</div>
									</div>
									<!--
								Rendered from termsSummaryFor(), the same helper the acceptance
								snapshot freezes. Whatever a client reads here is literally what
								gets stored as the thing they agreed to.
							-->
									<label class="mt-4 flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
										<input
											type="checkbox"
											name="terms"
											value="yes"
											required
											class="mt-0.5 size-4 shrink-0"
										/>
										<span>
											{termsBefore}<a
												href="/terms"
												class="underline"
												target="_blank"
												rel="noreferrer">{TERMS_LINK_PHRASE}</a
											>{termsAfter}
										</span>
									</label>
									<input type="hidden" name="termsVersion" value={data.termsVersion} />
									<Button
										type="submit"
										disabled={submitting}
										class="mt-4 min-h-11 w-full rounded-full whitespace-normal"
										>Ondertekenen en akkoord geven</Button
									>
								</form>
							</div>
						</details>
					{:else}
						<details class="receipt mt-4 border-t pt-2" open={!paymentReceived}>
							<summary
								class="flex min-h-11 cursor-pointer items-center gap-2 font-heading font-semibold text-(--brand-teal) {paymentReceived
									? 'text-sm'
									: 'text-xl'}"
							>
								<Check class={paymentReceived ? 'size-4' : 'size-5'} /> Akkoord gegeven
								<ChevronDown class="ml-auto size-4" />
							</summary>
							<p class="mt-1 text-sm text-muted-foreground">
								{#if d.acceptedTermsAt}
									Getekend door {d.acceptedByName} te {d.acceptedAtLocation} op {formatDateNL(
										d.acceptedTermsAt
									)}.
								{:else}
									Net getekend. Dankjewel!
								{/if}
							</p>
						</details>
					{/if}
				{:else}
					<p>We zetten je offerte hier zo snel mogelijk klaar.</p>
				{/if}
				{#if signed || d.depositStatus === 'paid' || finalPaid}
					<div
						id="betaling"
						class="scroll-mt-4 border-t pt-4 text-sm {paymentReceived ? 'mt-1' : 'mt-4'}"
					>
						<div class="grid gap-2">
							{#if payAfterwards}
								{@render payLine(
									'Factuur',
									d.finalPaymentAmount ?? total,
									finalPaid,
									finalPaid ? '' : 'Na het feest'
								)}
							{:else}
								{@render payLine(
									'Aanbetaling',
									d.depositAmount,
									depositPaid,
									depositPaid ? 'Verrekend op de eindfactuur' : 'Zet je datum vast'
								)}
								{#if finalInvoice || canPayFinal || finalPaid}
									{@render payLine(
										'Eindfactuur',
										d.finalPaymentLink ? d.finalPaymentAmount : (finalInvoice?.amountDue ?? null),
										finalPaid,
										''
									)}
								{/if}
							{/if}
							{#if canPayDeposit}
								<a href={d.depositLink} rel="noopener noreferrer" class={btnClass}>
									Aanbetaling betalen {#if d.depositAmount != null}
										· {formatEUR(d.depositAmount)}{/if}
								</a>
							{/if}
							{#if canPayFinal}
								<a href={d.finalPaymentLink} rel="noopener noreferrer" class={btnClass}>
									{payAfterwards ? 'Factuur betalen' : 'Eindbetaling betalen'}
								</a>
							{/if}
							{#if canPayDeposit || canPayFinal}
								<p class="text-xs text-muted-foreground">
									Via Mollie. Na het betalen kom je hier terug.
								</p>
							{:else if !payAfterwards && !depositPaid}
								<p class="text-xs text-muted-foreground">De betaallink zetten we hier klaar.</p>
							{/if}
						</div>
					</div>
				{/if}
			</section>
			{#if activeQuote || d.invoices.length > 0 || d.draaiboek}
				<section id="documenten" class="panel scroll-mt-6 text-sm max-md:order-7">
					<h2 class="mb-2 font-semibold">Documenten</h2>
					<ul class="grid gap-3">
						{#if activeQuote}
							<li>
								<a
									class="inline-flex items-center gap-1.5 hover:underline"
									href="/klantportaal/{data.token}/offerte/{activeQuote.id}"
									target="_blank"
									rel="noreferrer"
								>
									<FileText class="size-3.5 text-muted-foreground" /> Offerte bekijken en opslaan
								</a>
							</li>
						{/if}
						{#if d.draaiboek}
							<li>
								<a
									class="inline-flex items-start gap-1.5 hover:underline"
									href="/klantportaal/{data.token}/draaiboek"
									target="_blank"
									rel="noreferrer"
								>
									<FileText class="mt-1 size-3.5 shrink-0 text-muted-foreground" />
									<span
										>Draaiboek bekijken en opslaan
										{#if d.draaiboek.updatedAt}<span class="block text-xs text-muted-foreground"
												>Laatst gewijzigd op {formatSheetTime(d.draaiboek.updatedAt)}</span
											>{/if}
									</span>
								</a>
							</li>
						{/if}
						{#each d.invoices as inv (inv.id)}
							<li class="flex items-center justify-between gap-2">
								<a
									class="inline-flex items-center gap-1.5 hover:underline"
									href="/klantportaal/{data.token}/factuur/{inv.id}"
									target="_blank"
									rel="noreferrer"
								>
									<FileText class="size-3.5 text-muted-foreground" />
									{invoiceLabel(inv.invoiceType)}
									{inv.number}
								</a>
								<span class="text-xs {inv.paid ? 'text-(--brand-teal)' : 'text-muted-foreground'}">
									{inv.paid ? 'Betaald' : 'Open'}
								</span>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
			{#if ask}{@render timeline()}{/if}
		</div>
	</div>
</main>

<style>
	main {
		--radius: 0.6rem;
		--border: #e3dfd5;
		--primary: #b0244e;
		--primary-foreground: white;
		--muted-foreground: #52605b;
		color: #1e302d;
	}
	.panel {
		background: var(--card);
		border: 1px solid var(--border);
		border-radius: 1.125rem;
		padding: 1.35rem;
		min-width: 0;
	}
	.hero {
		display: grid;
		grid-template-columns: 21% minmax(0, 1fr) 26%;
		grid-template-areas: 'photo intro event' 'photo story event';
		align-items: center;
		column-gap: 1.5rem;
		padding: 0.9rem;
	}
	.photo {
		grid-area: photo;
		position: relative;
		align-self: stretch;
		min-height: 145px;
		border-radius: 0.75rem;
		overflow: hidden;
	}
	.intro {
		grid-area: intro;
		align-self: end;
	}
	h1 {
		font-size: clamp(1.7rem, 3vw, 2.1rem);
		line-height: 1.1;
		margin: 0.3rem 0 0.45rem;
	}
	h1,
	h2 {
		color: var(--brand-teal);
	}
	.story {
		grid-area: story;
		align-self: start;
		font-size: 0.925rem;
		line-height: 1.55;
	}
	.product-link:hover,
	.product-link:focus-visible {
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 0.15em;
	}
	.event {
		grid-area: event;
		display: flex;
		flex-direction: column;
		gap: 0.8rem;
		border-left: 1px solid var(--border);
		padding: 0.6rem 0 0.6rem 1.4rem;
		font-size: 0.875rem;
		font-weight: 550;
	}
	.event span {
		display: flex;
		gap: 0.6rem;
		align-items: flex-start;
	}
	.event :global(svg) {
		width: 1rem;
		height: 1rem;
		margin-top: 0.16rem;
		flex: none;
		color: var(--brand-teal);
		stroke-width: 1.65;
	}
	.jump {
		grid-area: jump;
		display: none;
	}
	.eyebrow {
		font-size: 0.69rem;
		color: var(--brand-amaranth);
		font-weight: 700;
		letter-spacing: 0.13em;
		text-transform: uppercase;
	}
	.contact,
	.link,
	.jump {
		align-items: center;
		gap: 0.35rem;
		cursor: pointer;
		font-size: 0.875rem;
		font-weight: 650;
	}
	.contact,
	.link {
		display: inline-flex;
	}
	.contact {
		justify-content: center;
		padding: 0.5rem 0.25rem;
		min-height: 44px;
		border-radius: 2rem;
		color: var(--brand-teal);
		background: #e5ede8;
	}
	.contact:hover {
		background: var(--brand-teal);
		color: white;
	}
	.link {
		color: var(--brand-teal);
		text-decoration: underline;
		text-decoration-color: #9caca6;
		text-underline-offset: 4px;
		padding-block: 0.5rem;
	}
	.link:hover {
		text-decoration-color: currentColor;
	}

	#contact form {
		container-type: inline-size;
	}
	.link.faq {
		flex: 1;
		min-height: 44px;
		padding-block: 0;
		font-size: 0.75rem;
		line-height: 1.35;
		gap: 0.2rem;
		color: var(--muted-foreground);
	}
	.faq .short {
		display: none;
	}
	@container (width < 25rem) {
		.faq .short {
			display: inline;
		}
		.faq .full {
			display: none;
		}
	}
	@container (width < 18rem) {
		.or {
			display: none;
		}
	}
	.option .contact {
		padding-inline: 0.9rem;
	}
	.option summary:hover,
	.option[open] summary {
		background: var(--muted);
		border-radius: 0.7rem;
	}
	.option[open] summary {
		border-radius: 0.7rem 0.7rem 0 0;
	}
	.option[open] summary + div {
		padding-top: 0.25rem;
	}
	#voorstel strong,
	#voorstel b {
		font-family: var(--font-heading);
		font-weight: 600;
	}
	#praktisch :global(textarea),
	#akkoord :global(input:not([type='checkbox'])) {
		background: white;
		border-radius: 0.65rem;
	}
	#akkoord :global(input:not([type='checkbox'])) {
		min-height: 44px;
	}
	#akkoord input[type='checkbox'] {
		accent-color: var(--primary);
	}
	.receipt[open] {
		padding-bottom: 0.5rem;
	}
	#betaling {
		container-type: inline-size;
	}
	@container (width < 20rem) {
		.paid-line h2,
		.paid-line strong {
			font-size: 1rem;
		}
	}
	.timeline li {
		position: relative;
		display: flex;
		gap: 0.9rem;
		padding-bottom: 1.15rem;
	}
	.timeline li:not(:last-child)::before {
		content: '';
		position: absolute;
		left: 14px;
		top: 28px;
		height: calc(100% - 28px);
		border-left: 1px dashed var(--border);
	}
	.timeline li > span {
		display: grid;
		place-items: center;
		flex: none;
		width: 29px;
		height: 29px;
		border: 1px solid var(--border);
		border-radius: 50%;
		font: 600 0.85rem var(--font-heading);
	}
	.timeline li[aria-current='step'] > span {
		border-color: var(--brand-teal);
		color: var(--brand-teal);
		background: #e5ede8;
	}
	.timeline .done {
		background: var(--brand-teal);
		color: white;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	#akkoord[open] summary {
		background: var(--muted);
		color: var(--foreground);
	}
	details[open] summary :global(svg:last-child) {
		transform: rotate(180deg);
	}

	@media (max-width: 900px) {
		.hero {
			column-gap: 1rem;
		}
		.event {
			padding-left: 1rem;
		}
	}
	@media (max-width: 767px) {
		.panel {
			padding: 1rem;
			border-radius: 1rem;
		}
		.hero {
			grid-template-columns: clamp(4.5rem, 22vw, 6.25rem) minmax(0, 1fr);
			grid-template-areas: 'photo intro' 'event event' 'story story' 'jump jump';
			gap: 0 0.9rem;
		}
		.photo {
			min-height: 0;
			aspect-ratio: 1;
			align-self: center;
		}
		.intro {
			align-self: center;
		}
		h1 {
			font-size: clamp(1.35rem, 6.2vw, 1.75rem);
			margin-bottom: 0;
			text-wrap: balance;
		}
		.event {
			flex-flow: row wrap;
			gap: 0.45rem 1rem;
			margin: 0.9rem 0 0.65rem;
			padding: 0;
			border-left: none;
			font-size: 0.84rem;
		}
		.event span {
			gap: 0.4rem;
		}
		.story {
			font-size: 0.875rem;
		}
		.jump {
			display: flex;
			margin-top: 0.55rem;
			padding-top: 0.7rem;
			min-height: 44px;
			border-top: 1px solid var(--border);
			color: var(--brand-teal);
		}
		.jump strong {
			font: 600 1.05rem var(--font-heading);
			margin-left: auto;
		}
		.columns {
			margin-top: 0.75rem;
			gap: 0.75rem;
		}
		#contact h2 {
			font-size: 1.1rem;
		}
		#contact p {
			font-size: 0.875rem;
		}
	}
	@media (max-width: 359px) {
		.panel {
			padding: 0.875rem;
		}
	}
</style>
