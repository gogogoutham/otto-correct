<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import BulkActions from '#lib/components/BulkActions.svelte';
	import PosLabel from '#lib/components/PosLabel.svelte';
	import SelectRow from '#lib/components/SelectRow.svelte';
	import {
		collectionQuery,
		DECK_STATUSES,
		STATUS_LABEL,
		type CollectionParams
	} from '#lib/collection-params.js';
	import { PARTS_OF_SPEECH } from '#lib/grammar.js';
	import { RowSelection } from '#lib/selection.svelte.js';
	import { actionUrl } from '#lib/url.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const p = $derived(data.params);
	const selection = new RowSelection();
	const pageIds = $derived(data.rows.map((r) => r.meaningId));
	const filtered = $derived(
		p.tags.length > 0 ||
			p.pos !== null ||
			p.flagged !== null ||
			collectionQuery(p).includes('status')
	);

	/** The list's query string with some params changed (back to page 1 unless given). */
	const query = (change: Partial<CollectionParams>) =>
		collectionQuery({ ...p, page: 1, ...change });

	const STATUS_STYLE = {
		studying: 'bg-blue-50 text-blue-800',
		known: 'bg-green-50 text-green-800',
		not_in_deck: 'bg-stone-100 text-stone-500'
	};
</script>

<svelte:head>
	<title>Collection · Otto</title>
</svelte:head>

<main class="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
	<h1 class="text-xl font-semibold">Collection</h1>

	<form method="GET" class="flex flex-col gap-3 rounded-xl border border-stone-200 p-4 text-sm">
		<fieldset class="flex flex-wrap gap-x-4 gap-y-1">
			<legend class="mb-1 text-stone-500">Deck status</legend>
			{#each DECK_STATUSES as s (s)}
				<label class="flex items-center gap-1">
					<input type="checkbox" name="status" value={s} checked={p.statuses.includes(s)} />
					{STATUS_LABEL[s]}
				</label>
			{/each}
		</fieldset>
		<div class="flex flex-wrap gap-x-4 gap-y-2">
			<label class="flex items-center gap-2">
				<span class="text-stone-500">Part of speech</span>
				<select name="pos" class="rounded-lg border border-stone-300 px-2 py-1">
					<option value="">any</option>
					{#each PARTS_OF_SPEECH as pos (pos)}
						<option value={pos} selected={p.pos === pos}>{pos}</option>
					{/each}
				</select>
			</label>
			<label class="flex items-center gap-2">
				<span class="text-stone-500">Flagged</span>
				<select name="flagged" class="rounded-lg border border-stone-300 px-2 py-1">
					<option value="">any</option>
					<option value="1" selected={p.flagged === true}>flagged</option>
					<option value="0" selected={p.flagged === false}>not flagged</option>
				</select>
			</label>
		</div>
		{#if data.allTags.length}
			<details open={p.tags.length > 0}>
				<summary class="cursor-pointer text-stone-500">
					Tags (any){p.tags.length ? `: ${p.tags.join(', ')}` : ''}
				</summary>
				<div class="mt-2 flex flex-wrap gap-x-3 gap-y-1">
					{#each data.allTags as tag (tag)}
						<label class="flex items-center gap-1">
							<input type="checkbox" name="tag" value={tag} checked={p.tags.includes(tag)} />
							{tag}
						</label>
					{/each}
				</div>
			</details>
		{/if}
		<div class="flex flex-wrap gap-x-4 gap-y-2">
			<label class="flex items-center gap-2">
				<span class="text-stone-500">Sort by</span>
				<select name="sort" class="rounded-lg border border-stone-300 px-2 py-1">
					<option value="added" selected={p.sort === 'added'}>date added</option>
					<option value="reviewed" selected={p.sort === 'reviewed'}>last reviewed</option>
				</select>
			</label>
			<select
				name="dir"
				aria-label="Sort direction"
				class="rounded-lg border border-stone-300 px-2 py-1"
			>
				<option value="desc" selected={p.dir === 'desc'}>newest first</option>
				<option value="asc" selected={p.dir === 'asc'}>oldest first</option>
			</select>
		</div>
		<div class="flex items-center gap-3">
			<button class="rounded-lg bg-stone-900 px-3 py-1.5 font-medium text-white">Show</button>
			{#if filtered}
				<a href={resolve('/collection')} class="text-blue-700 hover:underline">Clear filters</a>
			{/if}
		</div>
	</form>

	<p class="text-sm text-stone-600">
		{data.total}
		{data.total === 1 ? 'meaning' : 'meanings'}{#if p.sort === 'reviewed'}; never-reviewed meanings
			come last{/if}.
	</p>

	<BulkActions
		{selection}
		{pageIds}
		total={data.total}
		action={actionUrl(page.url.search, 'bulk')}
		tags={data.allTags}
	/>

	{#if data.rows.length}
		<ul class="flex flex-col divide-y divide-stone-100 border-y border-stone-100">
			{#each data.rows as r (r.meaningId)}
				<li class="flex items-start gap-3 py-3">
					<span class="pt-1">
						<SelectRow
							{selection}
							id={r.meaningId}
							form="bulk"
							label="{r.headword}: {r.glosses[0]}"
						/>
					</span>
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<a href={resolve('/words/[id]', { id: String(r.wordId) })} class="hover:underline">
							<PosLabel headword={r.headword} pos={r.pos} grammar={r.wordGrammar} />
						</a>
						<p class="break-words">
							{r.glosses.join('; ')}
							{#if r.contextLabel}<span class="text-sm text-stone-500">
									({r.contextLabel})
								</span>{/if}
						</p>
						<p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
							<span class="rounded px-1.5 py-0.5 {STATUS_STYLE[r.deckStatus]}">
								{STATUS_LABEL[r.deckStatus]}
							</span>
							{#if r.flagged}<span class="rounded bg-amber-50 px-1.5 py-0.5 text-amber-800">
									Flagged
								</span>{/if}
							{#each r.tags as t (t)}
								<a
									href={resolve(`/collection?${query({ tags: [t] })}`)}
									class="rounded bg-stone-100 px-1.5 py-0.5 hover:bg-stone-200"
								>
									{t}
								</a>
							{/each}
							<span>Added {r.addedDay}</span>
							<span>
								{r.lastReviewedDay ? `Reviewed ${r.lastReviewedDay}` : 'Never reviewed'}
							</span>
						</p>
					</div>
				</li>
			{/each}
		</ul>

		{#if data.pages > 1}
			<nav class="flex items-center justify-between text-sm" aria-label="Pages">
				{#if p.page > 1}
					<a
						href={resolve(`/collection?${query({ page: p.page - 1 })}`)}
						class="text-blue-700 hover:underline"
					>
						← Previous
					</a>
				{:else}<span></span>{/if}
				<span class="text-stone-500">Page {p.page} of {data.pages}</span>
				{#if p.page < data.pages}
					<a
						href={resolve(`/collection?${query({ page: p.page + 1 })}`)}
						class="text-blue-700 hover:underline"
					>
						Next →
					</a>
				{:else}<span></span>{/if}
			</nav>
		{/if}
	{:else}
		<p class="text-stone-600">
			{#if filtered}
				No meanings match these filters.
			{:else}
				Nothing in your deck yet. <a
					href={resolve('/search')}
					class="text-blue-700 hover:underline"
				>
					Search for a word
				</a> to add one.
			{/if}
		</p>
	{/if}
</main>
