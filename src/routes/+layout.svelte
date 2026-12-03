<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import UmlautBar from '#lib/components/UmlautBar.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	const q = $derived(page.url.pathname === '/search' ? (page.url.searchParams.get('q') ?? '') : '');
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if data.user}
	<header class="border-b border-stone-200 print:hidden">
		<nav
			class="mx-auto flex max-w-3xl flex-wrap items-center gap-x-2.5 gap-y-2 px-4 py-3 sm:gap-x-3"
		>
			<a href={resolve('/')} class="font-semibold">Otto</a>
			<form
				method="GET"
				action={resolve('/search')}
				class="order-last w-full min-w-0 sm:order-none sm:w-auto sm:flex-1"
				role="search"
			>
				<input
					name="q"
					type="search"
					value={q}
					placeholder="Search or add a word"
					aria-label="Search"
					autocapitalize="none"
					autocomplete="off"
					spellcheck="false"
					data-german
					class="w-full rounded-lg border border-stone-300 px-3 py-1.5"
				/>
			</form>
			<a href={resolve('/collection')} class="text-sm text-stone-600 hover:text-stone-900">
				Collection
			</a>
			<a href={resolve('/review')} class="text-sm text-stone-600 hover:text-stone-900">Review</a>
			<a href={resolve('/groups')} class="text-sm text-stone-600 hover:text-stone-900">Groups</a>
			<a
				href={resolve('/reference')}
				class="hidden text-sm text-stone-600 hover:text-stone-900 sm:inline"
			>
				Reference
			</a>
			<a href={resolve('/settings')} class="text-sm text-stone-600 hover:text-stone-900">
				Settings
			</a>
			<form method="POST" action="/logout" class="ml-auto sm:ml-0">
				<button class="text-sm text-stone-600 hover:text-stone-900">Log out</button>
			</form>
		</nav>
	</header>
	<UmlautBar />
{/if}

{@render children()}

{#if data.user}
	<footer class="mx-auto flex max-w-3xl gap-4 px-4 pt-2 pb-6 text-xs text-stone-500 print:hidden">
		<a href={resolve('/reference')} class="hover:text-stone-900">Reference tables</a>
		<a href={resolve('/about')} class="hover:text-stone-900">Sources and licences</a>
	</footer>
{/if}
