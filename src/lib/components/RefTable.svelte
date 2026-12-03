<!--
	A read-only reference table. Scrolls sideways inside itself on narrow screens, with the
	row headings kept in view.
-->
<script lang="ts">
	import type { TableRow } from '#lib/reference/tables.js';

	let {
		caption,
		corner = '',
		columns,
		rows,
		subGerman = true
	}: {
		caption?: string;
		corner?: string;
		columns: string[];
		rows: TableRow[];
		/** Whether the smaller lines under cells are German examples (or English notes). */
		subGerman?: boolean;
	} = $props();
</script>

<div class="max-w-full overflow-x-auto rounded-lg border border-stone-200 print:overflow-visible">
	<table class="w-full border-collapse text-sm">
		{#if caption}
			<caption class="px-3 pt-2 text-left text-xs text-stone-500">{caption}</caption>
		{/if}
		<thead>
			<tr class="border-b border-stone-200">
				<th
					scope="col"
					class="sticky left-0 bg-white px-3 py-2 text-left font-medium text-stone-500"
				>
					{corner}
				</th>
				{#each columns as col (col)}
					<th scope="col" class="px-3 py-2 text-left font-medium whitespace-nowrap text-stone-500">
						{col}
					</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows as row (row.head)}
				<tr class="border-b border-stone-100 last:border-0">
					<th
						scope="row"
						class="sticky left-0 bg-white px-3 py-1.5 text-left font-medium whitespace-nowrap text-stone-600"
					>
						{row.head}
					</th>
					{#each row.cells as cell, i (i)}
						<td class="px-3 py-1.5 align-top whitespace-nowrap">
							{#if cell === null}
								<span class="text-stone-500" aria-label="no form">—</span>
							{:else}
								<span lang="de">{cell}</span>
							{/if}
							{#if row.sub?.[i]}
								<span
									class={[
										'block text-xs text-stone-500',
										subGerman ? 'italic' : 'whitespace-normal'
									]}
									lang={subGerman ? 'de' : undefined}
								>
									{row.sub[i]}
								</span>
							{/if}
						</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
</div>
