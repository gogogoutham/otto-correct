<script lang="ts">
	import RefTable from '#lib/components/RefTable.svelte';
	import { GRID_COLUMNS, adjectiveDeclensions, gridRows } from '#lib/reference/tables.js';
</script>

<svelte:head>
	<title>Adjective endings · Reference · Otto</title>
</svelte:head>

<h1 class="text-xl font-semibold">Adjective endings</h1>
<p class="text-sm text-stone-600">
	Only adjectives before a noun take endings. After <i lang="de">sein</i>,
	<i lang="de">werden</i> or <i lang="de">bleiben</i> they don't: <i lang="de">der Wein ist gut</i>.
</p>

{#each adjectiveDeclensions as d (d.id)}
	<section id={d.id} class="flex flex-col gap-2">
		<h2 class="font-semibold">{d.title}</h2>
		<p class="text-sm text-stone-600">{d.when}</p>
		<RefTable columns={GRID_COLUMNS} rows={gridRows(d.endings, d.examples)} />
	</section>
{/each}
