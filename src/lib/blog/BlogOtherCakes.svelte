<script lang="ts">
	import type { Snippet } from 'svelte';
	import Picture from '$lib/components/Picture.svelte';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import { nl } from '$lib/i18n/nl';

	type Props = {
		/** Cake ids from `nl.products.cakes.items` to show as cards. */
		ids: string[];
		/** Umami event prefix, e.g. `tiramisu` → `blog_tiramisu_andere_taart_<id>`. */
		event: string;
		heading?: string;
		/** Short intro line above the cards. */
		children?: Snippet;
		/** Slim strip: text left, two photo tiles (name only) to click on the right. */
		compact?: boolean;
	};
	let {
		ids,
		event,
		heading = 'Liever een andere bruidstaart?',
		children,
		compact = false
	}: Props = $props();

	// Same cake entries as the homepage product cards, so name/price/image stay in sync.
	// Kept in the order of `ids`, so each page decides which cake comes first.
	const cakes = $derived(
		ids.flatMap((id) => (nl.products.cakes?.items ?? []).filter((cake) => cake.id === id))
	);
</script>

{#if compact}
	<aside
		class="mt-12 flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5"
	>
		<div class="min-w-0 flex-1">
			<p class="font-heading text-xl tracking-tight">{heading}</p>
			{#if children}
				<p class="mt-1 text-sm leading-relaxed text-muted-foreground md:text-base">
					{@render children()}
				</p>
			{/if}
		</div>
		<div class="grid shrink-0 grid-cols-2 gap-3 sm:w-72">
			{#each cakes as cake (cake.id)}
				<a
					href={cake.href}
					data-umami-event="blog_{event}_andere_taart_{cake.id}"
					class="group relative block aspect-square overflow-hidden rounded-lg bg-muted"
				>
					<Picture
						src={cake.image}
						alt=""
						sizes="(min-width: 640px) 140px, 50vw"
						loading="lazy"
						class="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-105 {cake.position ??
							''}"
					/>
					<div
						class="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent px-2.5 pt-8 pb-2 text-white"
					>
						<p class="flex items-center gap-1 text-sm leading-snug font-medium">
							{cake.name}
							<ArrowRight
								class="size-3.5 shrink-0 transition-transform group-hover:translate-x-0.5"
								aria-hidden="true"
							/>
						</p>
					</div>
				</a>
			{/each}
		</div>
	</aside>
{:else}
	<section class="mt-12 space-y-3 rounded-xl border border-border px-6 py-5">
		<h2 class="font-heading text-xl tracking-tight">{heading}</h2>
		{#if children}
			<p class="text-base leading-relaxed text-muted-foreground">
				{@render children()}
			</p>
		{/if}
		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			{#each cakes as cake (cake.id)}
				<a
					href={cake.href}
					data-umami-event="blog_{event}_andere_taart_{cake.id}"
					class="flex items-center overflow-hidden rounded-lg border border-input bg-card text-left transition-colors hover:border-primary/50"
				>
					<div class="relative aspect-square w-16 shrink-0 overflow-hidden bg-muted">
						<Picture
							src={cake.image}
							alt=""
							sizes="64px"
							loading="lazy"
							class="absolute inset-0 size-full object-cover {cake.position ?? ''}"
						/>
					</div>
					<div class="min-w-0 px-3 py-2">
						<p class="text-sm leading-snug font-medium text-foreground">{cake.name}</p>
						<p class="text-xs leading-snug text-muted-foreground">
							{cake.priceFrom}
							{cake.priceNote}
						</p>
					</div>
				</a>
			{/each}
		</div>
	</section>
{/if}
