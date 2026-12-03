import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ExampleSource from './ExampleSource.svelte';
import type { ExampleView } from '#lib/sources.js';

const html = (example: Pick<ExampleView, 'source' | 'tatoebaId'>) =>
	render(ExampleSource, { props: { example } }).body;

describe('ExampleSource', () => {
	it.each([
		['dictionary', 'Wiktionary', '/about#wiktionary'],
		['ai', 'AI', '/about#ai'],
		['manual', 'yours', '/about#yours']
	] as const)('marks %s examples and links to the attribution page', (source, label, href) => {
		const out = html({ source, tatoebaId: null });
		expect(out).toContain(`>${label}</a>`);
		expect(out).toContain(`href="${href}"`);
		expect(out).toContain(`data-source="${source}"`);
	});

	it('links a Tatoeba example to its sentence', () => {
		const out = html({ source: 'tatoeba', tatoebaId: 6158 });
		expect(out).toContain('>Tatoeba</a>');
		expect(out).toContain('href="https://tatoeba.org/en/sentences/show/6158"');
		expect(out).toContain('target="_blank"');
	});

	it('falls back to the attribution page for a Tatoeba example without an id', () => {
		expect(html({ source: 'tatoeba', tatoebaId: null })).toContain('href="/about#tatoeba"');
	});
});
