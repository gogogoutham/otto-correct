<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { BULK_ACTIONS, BULK_LABEL, type BulkAction } from '#lib/bulk.js';
	import type { RowSelection } from '#lib/selection.svelte.js';

	/**
	 * Select-all controls and the bulk action form for a list of meanings. Rows add their
	 * checkbox with `SelectRow`, pointing at this form's `id`. The form posts to `action`,
	 * whose server side calls `runBulkAction`.
	 */
	let {
		selection,
		pageIds,
		total,
		action,
		tags = [],
		id = 'bulk',
		allLabel = 'Select all on this page'
	}: {
		selection: RowSelection;
		/** The rows shown now. */
		pageIds: number[];
		/** Rows the list's filter matches, on all pages. */
		total: number;
		action: string;
		/** Existing tags, for autocomplete. */
		tags?: string[];
		id?: string;
		/** The select-all checkbox's label, for lists that aren't paged. */
		allLabel?: string;
	} = $props();

	let chosen = $state<BulkAction>('known');
	let busy = $state(false);
	const onPage = $derived(selection.pageState(pageIds));
	const count = $derived(selection.count(total));
	const result = $derived(
		(page.form as { bulk?: { message: string; error: boolean } } | null)?.bulk
	);

	// A new page of rows starts with nothing selected.
	$effect(() => {
		void pageIds;
		untrack(() => selection.clear());
	});
</script>

<datalist id="{id}-tag-options">
	{#each tags as tag (tag)}<option value={tag}></option>{/each}
</datalist>

{#if result}
	<p
		class="rounded-lg px-4 py-2 text-sm {result.error
			? 'bg-red-50 text-red-800'
			: 'bg-green-50 text-green-900'}"
		role={result.error ? 'alert' : 'status'}
	>
		{result.message}
	</p>
{/if}

<!-- The result stays when the action empties the list, so only the controls depend on rows. -->
{#if pageIds.length}
	<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
		<label class="flex items-center gap-2">
			<input
				type="checkbox"
				class="size-4"
				checked={onPage === 'all'}
				indeterminate={onPage === 'some'}
				onchange={(e) => selection.setPage(pageIds, e.currentTarget.checked)}
			/>
			{allLabel}
		</label>
		{#if selection.allMatching}
			<span>All {total} selected.</span>
			<button type="button" class="text-blue-700 hover:underline" onclick={() => selection.clear()}>
				Clear
			</button>
		{:else if onPage === 'all' && total > pageIds.length}
			<button
				type="button"
				class="text-blue-700 hover:underline"
				onclick={() => selection.selectAllMatching(pageIds)}
			>
				Select all {total} matching
			</button>
		{/if}
	</div>

	<form
		{id}
		method="POST"
		{action}
		use:enhance={() => {
			busy = true;
			return async ({ result, update }) => {
				busy = false;
				if (result.type === 'success') selection.clear();
				await update({ reset: false });
			};
		}}
		class="sticky bottom-0 z-10 flex flex-wrap items-center gap-2 border-t border-stone-200 bg-white py-2 text-sm {count
			? ''
			: 'hidden'}"
	>
		{#if selection.allMatching}<input type="hidden" name="all" value="1" />{/if}
		<span class="font-medium">{count} selected</span>
		<select
			name="bulk"
			bind:value={chosen}
			aria-label="Bulk action"
			class="rounded-lg border border-stone-300 px-2 py-1"
		>
			{#each BULK_ACTIONS as a (a)}<option value={a}>{BULK_LABEL[a]}</option>{/each}
		</select>
		{#if chosen === 'add_tags' || chosen === 'remove_tags'}
			<input
				name="tags"
				list="{id}-tag-options"
				placeholder="Tags, comma separated"
				aria-label="Tags"
				autocapitalize="none"
				class="min-w-0 flex-1 rounded-lg border border-stone-300 px-2 py-1"
			/>
		{/if}
		<button
			disabled={busy}
			class="rounded-lg bg-stone-900 px-3 py-1 font-medium text-white disabled:bg-stone-400"
		>
			{busy ? 'Working…' : 'Apply'}
		</button>
	</form>
{/if}
