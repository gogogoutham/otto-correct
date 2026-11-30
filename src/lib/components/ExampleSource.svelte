<!--
	A small marker after an example sentence saying where it came from. Tatoeba sentences
	link to their page on tatoeba.org; the others link to the attribution page.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { SOURCE_MARKER, tatoebaUrl, type ExampleView } from '#lib/sources.js';

	let { example }: { example: Pick<ExampleView, 'source' | 'tatoebaId'> } = $props();

	const marker = $derived(SOURCE_MARKER[example.source]);
	const external = $derived(example.source === 'tatoeba' && example.tatoebaId !== null);
	const href = $derived(
		external ? tatoebaUrl(example.tatoebaId!) : `${resolve('/about')}#${marker.anchor}`
	);
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- external link or resolved above -->
<a
	{href}
	title={external ? `${marker.title} (sentence #${example.tatoebaId})` : marker.title}
	data-source={example.source}
	class={[
		'ml-1 rounded px-1 align-baseline text-[0.7rem] whitespace-nowrap no-underline hover:underline',
		example.source === 'ai' ? 'bg-violet-50 text-violet-700' : 'bg-stone-100 text-stone-500'
	]}
	{...external ? { target: '_blank', rel: 'noopener noreferrer' } : {}}
>
	{marker.label}
</a>
