<script lang="ts">
	import RefTable from '#lib/components/RefTable.svelte';
	import {
		GRID_COLUMNS,
		definiteArticle,
		gridRows,
		indefiniteArticle,
		negativeArticle
	} from '#lib/reference/tables.js';
</script>

<svelte:head>
	<title>Articles · Reference · Otto</title>
</svelte:head>

<h1 class="text-xl font-semibold">Articles</h1>

<section id="definite" class="flex flex-col gap-2">
	<h2 class="font-semibold">Definite: der, die, das</h2>
	<RefTable columns={GRID_COLUMNS} rows={gridRows(definiteArticle)} />
	<p class="text-sm text-stone-600">
		<i lang="de">dieser, jener, jeder, welcher</i> and <i lang="de">alle</i> follow the same pattern
		(<i lang="de">dieser, diese, dieses, diesen, diesem</i>). Masculine and neuter nouns usually add
		<i lang="de">-(e)s</i>
		in the genitive (<i lang="de">des Tages</i>), and plural nouns add <i lang="de">-n</i> in the
		dative (<i lang="de">den Kindern</i>).
	</p>
</section>

<section id="indefinite" class="flex flex-col gap-2">
	<h2 class="font-semibold">Indefinite: ein</h2>
	<RefTable columns={GRID_COLUMNS} rows={gridRows(indefiniteArticle)} />
	<p class="text-sm text-stone-600">
		<i lang="de">ein</i> has no plural: <i lang="de">ein Kind</i>, but just
		<i lang="de">Kinder</i>.
	</p>
</section>

<section id="negative" class="flex flex-col gap-2">
	<h2 class="font-semibold">Negative: kein</h2>
	<RefTable columns={GRID_COLUMNS} rows={gridRows(negativeArticle)} />
	<p class="text-sm text-stone-600">
		<i lang="de">ein</i> with a <i lang="de">k</i>, plus a plural. The possessives (<i lang="de">
			mein, dein, …
		</i>) take the same endings.
	</p>
</section>
