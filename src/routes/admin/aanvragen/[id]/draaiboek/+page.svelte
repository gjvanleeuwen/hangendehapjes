<script lang="ts">
	import { SvelteMap } from 'svelte/reactivity';
	import { enhance } from '$app/forms';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Textarea } from '$lib/components/ui/textarea';
	import DraaiboekView from '$lib/components/DraaiboekView.svelte';
	import {
		attendanceOptions,
		draaiboekRows,
		formatSheetTime,
		publicDraaiboek,
		sheetTitle
	} from '$lib/draaiboek';

	let { data, form } = $props();
	const deal = $derived(data.deal);
	const sheet = $derived(publicDraaiboek(deal));
	const rows = $derived(sheet ? draaiboekRows(deal) : []);
	let servingTime = $derived(deal.servingTime);
	let guests = $derived(deal.guests);
	let attendance = $derived(deal.draaiboek.attendance);
	const changes = $derived(new SvelteMap(rows.map((row) => [row.key, row.text] as const)));
	let note = $derived(deal.draaiboek.note);
	let saving = $state(false);
	const dirty = $derived(
		servingTime !== deal.servingTime ||
			guests !== deal.guests ||
			attendance !== deal.draaiboek.attendance ||
			note !== deal.draaiboek.note ||
			rows.some((r) => (changes.get(r.key) ?? r.text) !== r.text)
	);
	const preview = $derived(
		sheet && {
			...sheet,
			servingTime,
			guests,
			attendance,
			note,
			rows: rows.map((r) => ({ label: r.label, text: changes.get(r.key) ?? r.text }))
		}
	);
</script>

<svelte:head>
	<title>{preview ? sheetTitle(preview) : 'Draaiboek'}</title>
	<meta name="robots" content="noindex,nofollow" />
</svelte:head>

<div class="grid items-start gap-6 lg:grid-cols-2 print:block">
	<form
		class="min-w-0 space-y-4 border bg-card p-4 print:hidden"
		method="POST"
		action="?/save"
		use:enhance={() => {
			saving = true;
			return async ({ update }) => {
				try {
					await update({ reset: false });
				} finally {
					saving = false;
				}
			};
		}}
	>
		<input type="hidden" name="revision" value={deal.updatedAt} />
		<div class="space-y-2">
			<h1 class="font-heading text-xl">Draaiboek voor de klant</h1>
			{#if preview}
				<p class="text-sm">
					Je wijzigingen staan na het opslaan meteen in het klantportaal. De oorspronkelijke
					antwoorden blijven bewaard.
				</p>
				<p class="text-sm text-muted-foreground">
					Past de klant een antwoord aan? Dan verschijnt de nieuwe tekst in het draaiboek. Je andere
					aanpassingen blijven staan.
				</p>
			{:else}
				<p class="text-sm text-muted-foreground">
					Je kunt alvast invullen wie er komt en een bericht toevoegen. De klant ziet het draaiboek
					zodra de eerste vraag is beantwoord.
				</p>
				<a class="text-sm underline" href="/admin/aanvragen/{deal.id}/portaal"
					>Vragen in het klantportaal beheren</a
				>
			{/if}
			{#if deal.opsCompletedAt}<p class="text-xs">
					Antwoorden van de klant op {formatSheetTime(deal.opsCompletedAt)}
				</p>{/if}
			{#if deal.draaiboek.savedAt}<p class="text-xs">
					Door ons aangepast op {formatSheetTime(deal.draaiboek.savedAt)}
				</p>{/if}
		</div>
		<div class="grid grid-cols-2 gap-3">
			<div class="min-w-0 space-y-1">
				<label for="servingTime" class="text-sm font-semibold">Serveertijd</label>
				<Input
					id="servingTime"
					name="servingTime"
					bind:value={servingTime}
					placeholder="16:00"
					maxlength={20}
					readonly={saving}
				/>
			</div>
			<div class="min-w-0 space-y-1">
				<label for="guests" class="text-sm font-semibold">Gasten</label>
				<Input
					id="guests"
					name="guests"
					bind:value={guests}
					placeholder="50"
					inputmode="numeric"
					maxlength={10}
					readonly={saving}
				/>
			</div>
			<p class="col-span-2 text-xs text-muted-foreground">
				Deze gegevens staan ook in de aanvraag en de agenda. De offerte blijft ongewijzigd.
			</p>
		</div>
		<fieldset disabled={saving} class="border-y py-3">
			<legend class="pr-2 text-sm font-semibold">Wie komt er?</legend>
			<div class="grid gap-2 sm:grid-cols-2">
				{#each Object.entries(attendanceOptions) as [value, label]}
					<label
						class="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-checked:border-primary has-checked:bg-primary/5"
					>
						<input
							type="radio"
							name="attendance"
							{value}
							bind:group={attendance}
							class="accent-primary"
						/>
						{label}
					</label>
				{/each}
			</div>
		</fieldset>
		<div class="space-y-1">
			<label for="note" class="text-sm font-semibold">Van Charlotte en Gijs</label>
			<Textarea
				id="note"
				name="note"
				placeholder="Voeg hier bijvoorbeeld de afgesproken aankomsttijd toe…"
				rows={2}
				maxlength={3000}
				bind:value={note}
				readonly={saving}
			/>
		</div>
		{#each rows as row (row.key)}
			<div class="space-y-1.5 border-t pt-3 [overflow-wrap:anywhere]">
				<label class="text-sm font-semibold" for={'answer-' + row.key}>{row.label}</label>
				<Textarea
					id={'answer-' + row.key}
					name={'answer-' + row.key}
					required
					rows={2}
					maxlength={5000}
					readonly={saving}
					value={changes.get(row.key) ?? row.text}
					oninput={(e) => changes.set(row.key, e.currentTarget.value)}
				/>
				{#if (changes.get(row.key) ?? row.text) !== row.source}
					<p class="text-xs whitespace-pre-wrap text-muted-foreground">
						Antwoord van de klant · {row.source}
					</p>
					<button
						type="button"
						class="text-xs underline"
						disabled={saving}
						onclick={() => changes.set(row.key, row.source)}>Antwoord terugzetten</button
					>
				{/if}
				{#if row.previous}
					<p class="text-xs text-amber-800">
						De klant heeft dit antwoord gewijzigd. Onze vorige tekst was
					</p>
					<p class="text-sm whitespace-pre-wrap">{row.previous}</p>
				{/if}
			</div>
		{/each}
		<div class="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-card py-3">
			<Button type="submit" disabled={saving || !dirty}
				>{saving ? 'Opslaan…' : preview ? 'Opslaan in klantportaal' : 'Opslaan'}</Button
			>
			{#if form?.error}<p class="text-sm text-destructive" role="alert">{form.error}</p>
			{:else if dirty}<span class="text-xs">Nog niet opgeslagen</span>
			{:else if form?.saved}<span class="text-sm" role="status">Opgeslagen</span>{/if}
		</div>
	</form>
	{#if preview}
		<div class="min-w-0 space-y-3 print:space-y-0">
			<div class="flex flex-wrap items-center justify-between gap-2 print:hidden">
				<h2 class="text-sm font-semibold">Voorbeeld voor de klant</h2>
				<Button type="button" variant="outline" onclick={() => window.print()} disabled={dirty}
					>Opslaan als PDF</Button
				>
			</div>
			<DraaiboekView sheet={preview} contacts={data.sheetContacts} />
		</div>
	{/if}
</div>
