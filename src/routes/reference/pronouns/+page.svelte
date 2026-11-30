<script lang="ts">
	import RefTable from '#lib/components/RefTable.svelte';
	import {
		CASES,
		CASE_LABEL,
		GRID_COLUMNS,
		gridRows,
		personalPronouns,
		possessiveExample,
		possessiveStems,
		reflexivePronouns,
		relativePronouns
	} from '#lib/reference/tables.js';
</script>

<svelte:head>
	<title>Pronouns · Reference · Otto</title>
</svelte:head>

<h1 class="text-xl font-semibold">Pronouns</h1>

<section id="personal" class="flex flex-col gap-2">
	<h2 class="font-semibold">Personal pronouns</h2>
	<RefTable
		columns={CASES.map((c) => CASE_LABEL[c])}
		rows={personalPronouns.map((p) => ({
			head: p.person,
			cells: CASES.map((c) => p[c])
		}))}
	/>
	<p class="text-sm text-stone-600">
		The genitive forms are rare and mostly found after a few verbs and prepositions (<i lang="de">
			statt meiner
		</i>). For “my”, “your”, … use the possessives below.
	</p>
</section>

<section id="possessive" class="flex flex-col gap-2">
	<h2 class="font-semibold">Possessive pronouns</h2>
	<RefTable
		corner="owner"
		columns={['stem', 'with an ending']}
		rows={possessiveStems.map((p) => ({
			head: `${p.pronoun} (${p.person})`,
			cells: [p.stem, `${p.inflectedStem ?? p.stem}e`]
		}))}
	/>
	<p class="text-sm text-stone-600">
		Possessives decline like <i lang="de">ein</i> / <i lang="de">kein</i>: they take the endings
		below, and an adjective after them takes mixed endings. <i lang="de">euer</i> drops its second
		<i lang="de">e</i>
		before an ending: <i lang="de">eure, euren, eurem</i>.
	</p>
	<RefTable caption="mein, by case" columns={GRID_COLUMNS} rows={gridRows(possessiveExample)} />
</section>

<section id="reflexive" class="flex flex-col gap-2">
	<h2 class="font-semibold">Reflexive pronouns</h2>
	<RefTable
		columns={['Akk', 'Dat']}
		rows={reflexivePronouns.map((p) => ({ head: p.person, cells: [p.accusative, p.dative] }))}
	/>
	<p class="text-sm text-stone-600">
		Dative when the verb already has an accusative object: <i lang="de">ich wasche mich</i>, but
		<i lang="de">ich wasche mir die Hände</i>. Only <i lang="de">ich</i> and
		<i lang="de">du</i> have a separate dative form; everything in the third person is
		<i lang="de">sich</i>.
	</p>
</section>

<section id="relative" class="flex flex-col gap-2">
	<h2 class="font-semibold">Relative pronouns</h2>
	<RefTable columns={GRID_COLUMNS} rows={gridRows(relativePronouns)} />
	<p class="text-sm text-stone-600">
		Like the definite article, except in the genitive (<i lang="de">dessen, deren</i>) and the
		dative plural (<i lang="de">denen</i>). Gender and number come from the noun it refers to; the
		case comes from its role in the relative clause:
		<i lang="de">der Mann, dem ich helfe</i>.
	</p>
</section>
