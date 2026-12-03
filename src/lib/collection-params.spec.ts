import { describe, expect, it } from 'vitest';
import { collectionQuery, parseCollectionParams } from './collection-params.js';

const parse = (q: string) => parseCollectionParams(new URLSearchParams(q));

describe('collection params', () => {
	it('defaults to in-deck meanings, newest first, page 1', () => {
		expect(parse('')).toEqual({
			tags: [],
			pos: null,
			statuses: ['studying', 'known'],
			flagged: null,
			sort: 'added',
			dir: 'desc',
			page: 1
		});
	});

	it('reads every filter and ignores unknown values', () => {
		const p = parse(
			'tag=food&tag=travel&tag=food&pos=noun&status=known&status=bogus&flagged=1&sort=reviewed&dir=asc&page=3'
		);
		expect(p).toEqual({
			tags: ['food', 'travel'],
			pos: 'noun',
			statuses: ['known'],
			flagged: true,
			sort: 'reviewed',
			dir: 'asc',
			page: 3
		});
		expect(parse('pos=thing&flagged=x&sort=x&dir=x&page=-2')).toMatchObject({
			pos: null,
			flagged: null,
			sort: 'added',
			dir: 'desc',
			page: 1
		});
		expect(parse('flagged=0').flagged).toBe(false);
	});

	it('round-trips through the query string, leaving defaults out', () => {
		expect(collectionQuery(parse(''))).toBe('');
		expect(collectionQuery(parse('status=known&status=studying'))).toBe('');
		const q = 'tag=food&pos=verb&status=not_in_deck&flagged=0&sort=reviewed&dir=asc&page=2';
		expect(collectionQuery(parse(q))).toBe(q);
	});
});
