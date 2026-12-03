<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { REFERENCE_PAGES } from '#lib/reference/tables.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const current = $derived(page.url.pathname.split('/')[2] ?? '');
</script>

<main class="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
	{#if current}
		<nav aria-label="Reference tables" class="flex flex-wrap gap-x-4 gap-y-1 text-sm print:hidden">
			<a href={resolve('/reference')} class="text-stone-500 hover:text-stone-900">Reference</a>
			{#each REFERENCE_PAGES as p (p.slug)}
				<a
					href={resolve(`/reference/${p.slug}`)}
					aria-current={current === p.slug ? 'page' : undefined}
					class="text-stone-600 hover:text-stone-900 aria-[current=page]:font-medium aria-[current=page]:text-stone-900"
				>
					{p.title}
				</a>
			{/each}
		</nav>
	{/if}
	{@render children()}
</main>
