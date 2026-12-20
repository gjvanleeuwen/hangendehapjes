<script lang="ts">
	import Picture from '$lib/components/Picture.svelte';
	import WhatsAppIcon from '$lib/components/WhatsAppIcon.svelte';
	import { SITE_NAME } from '$lib/site-config';
	import { formatDateNL } from '$lib/admin/calc';
	import { attendanceOptions, formatSheetTime, type Draaiboek } from '$lib/draaiboek';
	let {
		sheet,
		contacts
	}: {
		sheet: Draaiboek;
		contacts: { name: string; phone: string; tel: string; whatsapp: string }[];
	} = $props();
</script>

<article
	class="min-w-0 rounded-2xl border bg-white p-5 [overflow-wrap:anywhere] text-[#1e302d] sm:p-9 print:rounded-none print:border-none print:p-0"
>
	<header>
		<div class="flex items-center justify-between gap-2">
			<div
				class="wordmark font-wordmark text-sm font-bold tracking-wider text-(--brand-teal) uppercase"
			>
				{SITE_NAME}
			</div>
			{#if sheet.updatedAt}
				<time datetime={sheet.updatedAt} class="text-right text-xs text-muted-foreground">
					<span>Laatst gewijzigd op</span>
					{formatSheetTime(sheet.updatedAt)}
				</time>
			{/if}
		</div>
		<div class="overview">
			<div>
				<h1 class="font-heading text-3xl font-semibold">Draaiboek</h1>
				<p class="mt-1 font-semibold">{[sheet.name, sheet.choice].filter(Boolean).join(' · ')}</p>
				<p class="mt-1 text-sm">
					{[sheet.eventDate ? formatDateNL(sheet.eventDate) : sheet.eventDateText, sheet.location]
						.filter(Boolean)
						.join(' · ')}
				</p>
				{#if sheet.attendance}
					<p class="mt-2 text-sm text-balance text-(--brand-teal)">
						Jullie evenement wordt verzorgd door
						<strong>{attendanceOptions[sheet.attendance]}</strong>
					</p>
				{/if}
			</div>
			<dl class="facts">
				<div>
					<dt>Serveertijd</dt>
					<dd>{sheet.servingTime || 'Volgt'}</dd>
				</div>
				<div>
					<dt>Gasten</dt>
					<dd>{sheet.guests || 'Volgt'}</dd>
				</div>
			</dl>
		</div>
	</header>
	{#if sheet.note}
		<aside class="note break-inside-avoid" aria-label="Bericht van Charlotte en Gijs">
			<div class="portrait">
				<Picture
					src="/images/charlotte-gijs-hangende-hapjes.jpg"
					alt=""
					sizes="44px"
					loading="eager"
					class="size-full rounded-full object-cover"
				/>
			</div>
			<p class="text-sm leading-relaxed whitespace-pre-wrap">{sheet.note}</p>
		</aside>
	{/if}
	<div class="divide-y border-b {sheet.note ? 'mt-1' : 'mt-6 border-t'}">
		{#each sheet.rows as row}
			<section class="break-inside-avoid py-4">
				<h2 class="font-heading text-lg font-semibold text-(--brand-teal)">{row.label}</h2>
				<p class="mt-1 text-sm leading-relaxed whitespace-pre-wrap">{row.text}</p>
			</section>
		{/each}
	</div>
	<footer class="mt-4 break-inside-avoid text-center text-xs leading-relaxed text-muted-foreground">
		<p class="text-balance">
			Loopt de planning anders? Ook de ceremoniemeester of de locatie kan ons bellen of appen.
		</p>
		<address class="mt-2 flex items-center justify-center divide-x text-(--brand-teal) not-italic">
			{#each contacts as contact (contact.name)}
				<div class="contact">
					<a
						class="phone"
						href="tel:{contact.tel}"
						aria-label="Bel {contact.name} op {contact.phone}"
					>
						<strong class="font-heading text-sm font-semibold">{contact.name}</strong>
						<span>{contact.phone}</span>
					</a>
					<a
						class="whatsapp"
						href={contact.whatsapp}
						target="_blank"
						rel="noreferrer"
						aria-label="WhatsApp {contact.name}"
						title="WhatsApp {contact.name}"
					>
						<WhatsAppIcon />
					</a>
				</div>
			{/each}
		</address>
	</footer>
</article>

<style>
	article,
	header,
	footer {
		container-type: inline-size;
	}
	.note {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 0.85rem;
		align-items: center;
		margin-top: 1.25rem;
		padding: 1rem 1.125rem;
		border-radius: 0.9rem;
		background: #f7f4ed;
	}
	.portrait {
		width: 2.75rem;
		height: 2.75rem;
	}
	.overview {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(8.5rem, 26%);
		gap: 1.25rem;
		align-items: center;
		margin-top: 1.25rem;
	}
	.facts {
		display: grid;
		gap: 0.6rem;
		padding-left: 1.25rem;
		border-left: 1px solid var(--border);
	}
	.facts dt {
		font-size: 0.8rem;
		font-weight: 600;
	}
	.facts dd {
		font: 600 1.35rem/1.2 var(--font-heading);
		color: var(--brand-teal);
		font-variant-numeric: tabular-nums;
	}
	@container (width < 27rem) {
		time span {
			display: block;
		}
		.wordmark {
			font-size: 0.75rem;
			white-space: nowrap;
		}
		time {
			font-size: 0.6875rem;
		}
		.note {
			padding: 0.85rem;
			gap: 0.65rem;
			align-items: start;
		}
		.portrait {
			width: 2.125rem;
			height: 2.125rem;
		}
		.overview {
			grid-template-columns: minmax(0, 1fr);
			gap: 0.9rem;
		}
		.facts {
			grid-template-columns: 1fr 1fr;
			border-left: none;
			padding-left: 0;
		}
	}
	.contact,
	.phone,
	.whatsapp {
		display: flex;
		align-items: center;
		justify-content: center;
	}
	.contact {
		flex: 1;
		max-width: 17rem;
	}
	.phone {
		gap: 0.6rem;
		min-height: 2.75rem;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.phone:hover span {
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.whatsapp {
		width: 2.75rem;
		height: 2.75rem;
	}
	.whatsapp :global(svg) {
		width: 1.15rem;
		height: 1.15rem;
		color: #158257;
	}
	@container (width < 29rem) {
		.phone {
			flex-direction: column;
			align-items: flex-start;
			gap: 0;
		}
		.whatsapp {
			width: 2.25rem;
		}
	}
	@container (width < 17rem) {
		.contact {
			flex-direction: column;
		}
		.phone {
			align-items: center;
		}
	}
	@media print {
		.note {
			margin-top: 0.65rem;
			padding: 0.6rem 0.8rem;
			border: 1px solid #e3dfd5;
		}
		.note p {
			line-height: 1.4;
		}
		.overview {
			margin-top: 0.4rem;
		}
		header + div,
		footer {
			margin-top: 0.65rem;
		}
		section {
			padding-block: 0.45rem;
		}
		section h2 {
			font-size: 1rem;
			line-height: 1.3;
		}
		section p {
			line-height: 1.4;
		}
		footer {
			line-height: 1.4;
		}
		.phone {
			min-height: 1.5rem;
		}
		.whatsapp {
			display: none;
		}
		:global(body) {
			background: white;
		}
	}
	@page {
		size: A4;
		margin: 18mm;
	}
</style>
