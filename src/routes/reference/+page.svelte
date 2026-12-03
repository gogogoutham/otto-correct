<script lang="ts">
	import { resolve } from '$app/paths';
	import { REFERENCE_PAGES } from '#lib/reference/tables.js';
</script>

<svelte:head>
	<title>Reference · Otto</title>
</svelte:head>

<h1 class="text-xl font-semibold">Reference</h1>
<p class="text-sm text-stone-600">
	Tables to look things up in. They aren't cards and aren't reviewed.
</p>
<ul class="flex flex-col divide-y divide-stone-200 rounded-lg border border-stone-200">
	{#each REFERENCE_PAGES as p (p.slug)}
		<li>
			<a href={resolve(`/reference/${p.slug}`)} class="flex flex-col px-4 py-3 hover:bg-stone-50">
				<span class="font-medium">{p.title}</span>
				<span class="text-sm text-stone-500">{p.blurb}</span>
			</a>
		</li>
	{/each}
</ul>
