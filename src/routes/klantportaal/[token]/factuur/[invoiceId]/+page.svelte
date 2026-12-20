<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import DocumentView from '$lib/admin/DocumentView.svelte';

	// A factuur in the klantportaal: the same document we made in the admin,
	// plus a clear note when it's already paid.
	let { data } = $props();
	let width = $state(0);
	const scale = $derived(width ? Math.min(1, width / 560) : 1);
</script>

<svelte:head>
	<title>Factuur {data.number} - Hangende Hapjes</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<main class="mx-auto max-w-3xl px-4 py-6 print:p-0">
	<div class="mb-4 flex flex-wrap items-center gap-3 print:hidden">
		<Button href="/klantportaal/{data.token}" variant="outline">‹ Terug naar je boeking</Button>
		<Button
			type="button"
			variant={data.payLink ? 'outline' : 'default'}
			onclick={() => window.print()}
		>
			Download / opslaan als PDF
		</Button>
		{#if data.payLink}
			<Button href={data.payLink} target="_blank" rel="noopener noreferrer">Betaal nu</Button>
		{/if}
		{#if data.paid}
			<span class="border border-primary/30 bg-primary/10 px-2 py-1 text-sm">
				Betaald, dankjewel!
			</span>
		{/if}
	</div>

	<div bind:clientWidth={width} class="bg-white text-black shadow-sm print:shadow-none">
		<div class="invoice" style:zoom={scale}>
			<DocumentView doc={data.doc} paid={data.paid} />
		</div>
	</div>
</main>

<style>
	.invoice {
		min-width: 560px;
	}
	@media print {
		.invoice {
			zoom: 1 !important;
			min-width: 0;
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
