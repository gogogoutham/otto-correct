<script lang="ts">
	import { resolve } from '$app/paths';
	import { DATASETS, WORDBANK_LICENCE } from '#lib/sources.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const AND = ' and ';
</script>

<svelte:head>
	<title>Sources and licences · Otto</title>
</svelte:head>

<main class="mx-auto flex max-w-xl flex-col gap-6 px-4 py-6">
	<h1 class="text-xl font-semibold">Sources and licences</h1>
	<p class="text-sm text-stone-600">
		Otto is built on open data. Each example sentence carries a small marker saying where it came
		from, and links here.
	</p>

	{#each DATASETS as d (d.id)}
		<section id={d.id} class="flex scroll-mt-4 flex-col gap-1">
			<h2 class="font-semibold">
				<a href={d.url} class="hover:underline" rel="external">{d.name}</a>
			</h2>
			{#if d.via}
				<p class="text-sm text-stone-600">
					Via
					{#each d.via as v, i (v.url)}{#if i}{AND}{/if}<a
							href={v.url}
							class="underline"
							rel="external"
						>
							{v.name}
						</a>{/each}.
				</p>
			{/if}
			<p class="text-sm">{d.usedFor}</p>
			<p class="text-sm text-stone-600">
				Licence: <a href={d.licence.url} class="underline" rel="external license">
					{d.licence.name}
				</a>
			</p>
		</section>
	{/each}

	<section id="ai" class="flex scroll-mt-4 flex-col gap-1">
		<h2 class="font-semibold">AI-generated examples</h2>
		<p class="text-sm">
			When a meaning has no example from a dataset, you can ask for one. These are drafted by
			Claude, a model made by <a href="https://www.anthropic.com" class="underline" rel="external">
				Anthropic
			</a>, and are marked “AI”. They aren't checked by a native speaker, so treat them with care.
		</p>
	</section>

	<section id="yours" class="flex scroll-mt-4 flex-col gap-1">
		<h2 class="font-semibold">Your own examples</h2>
		<p class="text-sm">Sentences you add yourself are marked “yours”.</p>
	</section>

	<section id="wordbank" class="flex scroll-mt-4 flex-col gap-1">
		<h2 class="font-semibold">The word bank</h2>
		<p class="text-sm">
			The built-in word bank combines the datasets above and is shared under
			<a href={WORDBANK_LICENCE.url} class="underline" rel="external license">
				{WORDBANK_LICENCE.name}
			</a>.
		</p>
	</section>

	{#if !data.user}
		<p class="text-sm"><a href={resolve('/login')} class="underline">Log in</a></p>
	{/if}
</main>
