import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DATASETS, SOURCE_MARKER, WORDBANK_LICENCE } from './sources.js';

describe('attribution', () => {
	it('credits every link in data/README.md', () => {
		const readme = readFileSync('data/README.md', 'utf8');
		const links = [...readme.matchAll(/\]\((https?:[^)]+)\)/g)].map((m) => m[1]);
		expect(links.length).toBeGreaterThan(0);
		const credited = new Set(
			DATASETS.flatMap((d) => [d.url, d.licence.url, ...(d.via ?? []).map((v) => v.url)]).concat(
				WORDBANK_LICENCE.url
			)
		);
		for (const link of links) expect(credited, link).toContain(link);
	});

	it('has an attribution anchor for every example source', () => {
		const anchors = new Set([...DATASETS.map((d) => d.id), 'ai', 'yours']);
		for (const m of Object.values(SOURCE_MARKER)) expect(anchors).toContain(m.anchor);
	});
});
