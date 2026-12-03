<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { resolve } from '$app/paths';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import UmlautBar from '#lib/components/UmlautBar.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));

	const links = [
		{ href: resolve('/collection'), label: 'Collection' },
		{ href: resolve('/review'), label: 'Review' },
		{ href: resolve('/groups'), label: 'Groups' },
		{ href: resolve('/reference'), label: 'Reference' },
		{ href: resolve('/settings'), label: 'Settings' }
	];
	const current = (href: string) =>
		page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	function closeOnEscape(e: KeyboardEvent) {
		if (e.key === 'Escape') menuOpen = false;
	}
	const q = $derived(page.url.pathname === '/search' ? (page.url.searchParams.get('q') ?? '') : '');
</script>

<svelte:window onkeydown={closeOnEscape} />

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if data.user}
	<header class="border-b border-stone-200 print:hidden">
		<nav
			aria-label="Main"
			class="mx-auto flex max-w-3xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 md:py-3"
		>
			<a href={resolve('/')} class="flex min-h-11 items-center font-semibold md:min-h-0">Otto</a>
			<form
				method="GET"
				action={resolve('/search')}
				class="min-w-0 flex-1 md:min-w-40"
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
					class="w-full rounded-lg border border-stone-300 px-3 py-2 md:py-1.5"
				/>
			</form>
			<button
				type="button"
				class="-mr-2 flex size-11 items-center justify-center rounded-lg text-stone-700 hover:bg-stone-100 md:hidden"
				aria-label="Menu"
				aria-expanded={menuOpen}
				aria-controls="main-menu"
				onclick={() => (menuOpen = !menuOpen)}
			>
				<svg
					viewBox="0 0 24 24"
					class="size-6"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
				>
					{#if menuOpen}
						<path d="M6 6l12 12M18 6L6 18" />
					{:else}
						<path d="M4 7h16M4 12h16M4 17h16" />
					{/if}
				</svg>
			</button>
			<ul
				id="main-menu"
				class={[
					'w-full flex-col pb-2 text-stone-700 md:flex md:w-auto md:flex-row md:items-center md:gap-3 md:pb-0 md:text-sm md:text-stone-600',
					menuOpen ? 'flex' : 'hidden'
				]}
			>
				{#each links as link (link.href)}
					<li>
						<a
							href={link.href}
							aria-current={current(link.href) ? 'page' : undefined}
							class="-mx-2 flex min-h-11 items-center rounded-lg px-2 hover:bg-stone-100 hover:text-stone-900 aria-[current=page]:font-medium aria-[current=page]:text-stone-900 md:mx-0 md:min-h-0 md:px-0 md:hover:bg-transparent"
						>
							{link.label}
						</a>
					</li>
				{/each}
				<li class="mt-1 border-t border-stone-200 pt-1 md:mt-0 md:border-0 md:pt-0">
					<form method="POST" action="/logout">
						<button
							class="-mx-2 flex min-h-11 w-full items-center rounded-lg px-2 hover:bg-stone-100 hover:text-stone-900 md:mx-0 md:min-h-0 md:px-0 md:hover:bg-transparent"
						>
							Log out
						</button>
					</form>
				</li>
			</ul>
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
