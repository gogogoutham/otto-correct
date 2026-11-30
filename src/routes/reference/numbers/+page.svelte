<script lang="ts">
	import RefTable from '#lib/components/RefTable.svelte';
	import {
		cardinals,
		compounds,
		largeNumbers,
		numberNotes,
		ordinals,
		tens,
		type NumberWord
	} from '#lib/reference/tables.js';

	const SECTIONS: { id: string; title: string; numbers: NumberWord[] }[] = [
		{ id: 'zero-to-twenty', title: '0 to 20', numbers: cardinals },
		{ id: 'tens', title: 'Tens', numbers: tens },
		{ id: 'hundreds', title: 'Hundreds and up', numbers: largeNumbers },
		{ id: 'compounds', title: 'Compounds', numbers: compounds },
		{ id: 'ordinals', title: 'Ordinals', numbers: ordinals }
	];
	const rows = (numbers: NumberWord[]) =>
		numbers.map((n) => ({ head: n.value, cells: [n.german], sub: [n.note ?? null] }));
</script>

<svelte:head>
	<title>Numbers · Reference · Otto</title>
</svelte:head>

<h1 class="text-xl font-semibold">Numbers</h1>

{#each SECTIONS as s (s.id)}
	<section id={s.id} class="flex flex-col gap-2">
		<h2 class="font-semibold">{s.title}</h2>
		<RefTable columns={['German']} rows={rows(s.numbers)} subGerman={false} />
	</section>
{/each}

<section id="notes" class="flex flex-col gap-2">
	<h2 class="font-semibold">Notes</h2>
	<ul class="flex list-disc flex-col gap-1 pl-5 text-sm text-stone-700">
		{#each numberNotes as note (note)}
			<li>{note}</li>
		{/each}
	</ul>
</section>
