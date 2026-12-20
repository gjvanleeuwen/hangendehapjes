<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import DraaiboekView from '$lib/components/DraaiboekView.svelte';
	import { sheetTitle } from '$lib/draaiboek';
	let { data } = $props();
</script>

<svelte:head>
	<title>{sheetTitle(data.sheet)}</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<main class="mx-auto max-w-3xl px-3 py-6 print:p-0">
	<div class="mb-4 flex flex-wrap justify-between gap-2 print:hidden">
		<Button href="/klantportaal/{data.token}" variant="outline">‹ Terug naar je overzicht</Button>
		<Button type="button" onclick={() => window.print()}>Opslaan als PDF</Button>
	</div>
	<DraaiboekView sheet={data.sheet} contacts={data.sheetContacts} />
</main>
