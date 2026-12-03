/**
 * The collection list and bulk actions against a real Postgres with migrations applied.
 * Runs when DATABASE_URL is set (as in CI); skipped otherwise. Uses its own throwaway users.
 */
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as table from './db/schema.js';
import type { Db } from './dictionary/store.js';
import {
	addTagsToMeanings,
	createManualWord,
	removeTagsFromMeanings,
	setDeckStatus,
	setDeckStatusMany,
	setFlag,
	type DeckStatus
} from './collection.js';
import { listCollection, matchingMeaningIds } from './collection-list.js';
import { runBulkAction } from './bulk.js';
import { addMember, createGroup } from './groups.js';
import { recordReview } from './study.js';
import { parseCollectionParams, type CollectionParams } from '#lib/collection-params.js';
import type { PartOfSpeech } from '#lib/grammar.js';

const url = process.env.DATABASE_URL;

describe.skipIf(!url)('collection list (database)', () => {
	const client = postgres(url ?? '', { prepare: false, max: 2, onnotice: () => {} });
	const db = drizzle(client, { schema: table }) as unknown as Db;
	const users: string[] = [];

	const newUser = async () => {
		const [u] = await db
			.insert(table.user)
			.values({ username: `test-${randomUUID()}`, passwordHash: 'x' })
			.returning({ id: table.user.id });
		users.push(u.id);
		return u.id;
	};

	/** Adds a manual word with one meaning; returns the meaning id. */
	const add = async (
		userId: string,
		headword: string,
		pos: PartOfSpeech,
		status: DeckStatus,
		tags: string[] = [],
		addedAt?: Date
	) => {
		const wordId = await createManualWord(db, userId, {
			headword,
			pos,
			grammar: pos === 'noun' ? { genders: ['f'] } : {},
			gloss: `${headword} gloss`,
			status,
			tags
		});
		const [m] = await db
			.select({ id: table.meaning.id })
			.from(table.meaning)
			.where(eq(table.meaning.wordId, wordId));
		if (addedAt) await db.update(table.meaning).set({ addedAt }).where(eq(table.meaning.id, m.id));
		return m.id;
	};

	const cardOf = async (meaningId: number) =>
		(await db.select().from(table.card).where(eq(table.card.meaningId, meaningId)))[0];

	const review = async (userId: string, meaningId: number, at: Date) => {
		const c = await cardOf(meaningId);
		await recordReview(db, userId, c.id, 'en_de', 'new');
		await db
			.update(table.reviewEvent)
			.set({ reviewedAt: at })
			.where(eq(table.reviewEvent.cardId, c.id));
	};

	const params = (q = '') => parseCollectionParams(new URLSearchParams(q));
	const ids = async (userId: string, p: CollectionParams | string) =>
		(await listCollection(db, userId, typeof p === 'string' ? params(p) : p)).rows.map(
			(r) => r.meaningId
		);

	afterAll(async () => {
		await db.delete(table.user).where(inArray(table.user.id, users));
		await client.end();
	});

	describe('filters and sorting', () => {
		let u = '';
		const m: Record<string, number> = {};
		const day = (d: number) => new Date(Date.UTC(2026, 0, d));

		beforeAll(async () => {
			u = await newUser();
			m.tisch = await add(u, 'Tisch', 'noun', 'studying', ['home'], day(1));
			m.laufen = await add(u, 'laufen', 'verb', 'studying', ['sport'], day(2));
			m.schnell = await add(u, 'schnell', 'adjective', 'known', ['sport', 'home'], day(3));
			m.kueche = await add(u, 'Küche', 'noun', 'known', [], day(4));
			m.alt = await add(u, 'alt', 'adjective', 'not_in_deck', ['home'], day(5));
			await setFlag(db, u, m.laufen, true);
			await setFlag(db, u, m.alt, true);
			await review(u, m.tisch, day(20));
			await review(u, m.schnell, day(10));
			await review(u, m.alt, day(30));
		});

		it('shows in-deck meanings, newest first, by default', async () => {
			expect(await ids(u, '')).toEqual([m.kueche, m.schnell, m.laufen, m.tisch]);
		});

		it('filters by deck status', async () => {
			expect(await ids(u, 'status=not_in_deck')).toEqual([m.alt]);
			expect(await ids(u, 'status=known')).toEqual([m.kueche, m.schnell]);
			expect(await ids(u, 'status=studying&status=not_in_deck')).toEqual([
				m.alt,
				m.laufen,
				m.tisch
			]);
		});

		it('filters by any of the selected tags', async () => {
			expect(await ids(u, 'tag=sport')).toEqual([m.schnell, m.laufen]);
			expect(await ids(u, 'tag=sport&tag=home')).toEqual([m.schnell, m.laufen, m.tisch]);
			expect(await ids(u, 'tag=nothing')).toEqual([]);
		});

		it('filters by part of speech', async () => {
			expect(await ids(u, 'pos=noun')).toEqual([m.kueche, m.tisch]);
			expect(await ids(u, 'pos=adjective&status=not_in_deck&status=known')).toEqual([
				m.alt,
				m.schnell
			]);
		});

		it('filters by flagged status', async () => {
			expect(await ids(u, 'flagged=1')).toEqual([m.laufen]);
			expect(await ids(u, 'flagged=0')).toEqual([m.kueche, m.schnell, m.tisch]);
		});

		it('combines filters', async () => {
			expect(await ids(u, 'tag=home&pos=adjective')).toEqual([m.schnell]);
			expect(
				await ids(u, 'tag=home&flagged=1&status=not_in_deck&status=studying&status=known')
			).toEqual([m.alt]);
		});

		it('sorts by date added either way', async () => {
			expect(await ids(u, 'dir=asc')).toEqual([m.tisch, m.laufen, m.schnell, m.kueche]);
		});

		it('sorts by last reviewed from the review log, never-reviewed last', async () => {
			expect(await ids(u, 'sort=reviewed')).toEqual([m.tisch, m.schnell, m.kueche, m.laufen]);
			expect(await ids(u, 'sort=reviewed&dir=asc')).toEqual([
				m.schnell,
				m.tisch,
				m.laufen,
				m.kueche
			]);
			const list = await listCollection(db, u, params('sort=reviewed'));
			expect(list.rows[0].lastReviewedAt).toEqual(day(20));
			expect(list.rows[3].lastReviewedAt).toBeNull();
		});

		it('returns row details: article, gloss, tags, status, flag, dates', async () => {
			const { rows } = await listCollection(db, u, params('tag=sport'));
			expect(rows[0]).toMatchObject({
				headword: 'schnell',
				pos: 'adjective',
				glosses: ['schnell gloss'],
				deckStatus: 'known',
				flagged: false,
				tags: ['home', 'sport'],
				addedAt: day(3),
				lastReviewedAt: day(10)
			});
			const tisch = (await listCollection(db, u, params('pos=noun'))).rows[1];
			expect(tisch.wordGrammar).toEqual({ genders: ['f'] });
		});

		it('pages through the list and clamps a page past the end', async () => {
			const p = params('status=studying&status=known&status=not_in_deck');
			const first = await listCollection(db, u, p, 2);
			expect(first).toMatchObject({ total: 5, page: 1, pages: 3 });
			expect(first.rows.map((r) => r.meaningId)).toEqual([m.alt, m.kueche]);
			const last = await listCollection(db, u, { ...p, page: 9 }, 2);
			expect(last.page).toBe(3);
			expect(last.rows.map((r) => r.meaningId)).toEqual([m.tisch]);
		});

		it('lists every matching id across pages', async () => {
			expect((await matchingMeaningIds(db, u, params('tag=home'))).sort()).toEqual(
				[m.tisch, m.schnell].sort()
			);
		});

		it("never shows another user's meanings", async () => {
			const other = await newUser();
			await add(other, 'Haus', 'noun', 'studying', ['home']);
			expect((await listCollection(db, u, params(''))).total).toBe(4);
			expect(await ids(other, '')).toHaveLength(1);
		});
	});

	describe('bulk actions', () => {
		let u = '';
		beforeEach(async () => {
			u = await newUser();
		});

		const statusOf = async (ids: number[]) =>
			(
				await db
					.select({ id: table.meaning.id, s: table.meaning.deckStatus })
					.from(table.meaning)
					.where(inArray(table.meaning.id, ids))
					.orderBy(table.meaning.id)
			).map((r) => r.s);

		it('adds and removes tags on many meanings', async () => {
			const a = await add(u, 'a', 'noun', 'studying', ['old']);
			const b = await add(u, 'b', 'noun', 'studying');
			expect(await addTagsToMeanings(db, u, [a, b], ['new', 'old'])).toBe(2);
			expect(await ids(u, 'tag=new')).toEqual([b, a]);
			// Adding again changes nothing.
			expect(await addTagsToMeanings(db, u, [a, b], ['new'])).toBe(0);
			expect(await removeTagsFromMeanings(db, u, [a, b], ['old'])).toBe(2);
			expect(await removeTagsFromMeanings(db, u, [a, b], ['old', 'unknown'])).toBe(0);
			expect(await ids(u, 'tag=old')).toEqual([]);
			const { rows } = await listCollection(db, u, params(''));
			expect(rows.map((r) => r.tags)).toEqual([['new'], ['new']]);
		});

		it('marks many meanings known and skips ones already known', async () => {
			const a = await add(u, 'a', 'noun', 'studying');
			const b = await add(u, 'b', 'noun', 'not_in_deck');
			const c = await add(u, 'c', 'noun', 'known');
			expect(await setDeckStatusMany(db, u, [a, b, c], 'known')).toBe(2);
			expect(await statusOf([a, b, c])).toEqual(['known', 'known', 'known']);
		});

		it('moves known meanings to the end of the new-card queue', async () => {
			const a = await add(u, 'a', 'noun', 'known');
			const b = await add(u, 'b', 'noun', 'studying');
			const queuedB = (await cardOf(b)).queuedAt!;
			expect((await cardOf(a)).queuedAt).toBeNull();
			const later = new Date(Date.now() + 60_000);
			expect(await setDeckStatusMany(db, u, [a, b], 'studying', later)).toBe(1);
			expect((await cardOf(a)).queuedAt).toEqual(later);
			// Already studying: keeps its place.
			expect((await cardOf(b)).queuedAt).toEqual(queuedB);
		});

		it('resets the queue date when known returns to studying, even if it was queued before', async () => {
			const a = await add(u, 'a', 'noun', 'studying');
			const first = (await cardOf(a)).queuedAt!;
			await setDeckStatusMany(db, u, [a], 'known');
			const later = new Date(first.getTime() + 3_600_000);
			await setDeckStatusMany(db, u, [a], 'studying', later);
			expect((await cardOf(a)).queuedAt).toEqual(later);
		});

		it('removes from the deck, keeping review history, tags and group memberships', async () => {
			const a = await add(u, 'a', 'noun', 'studying', ['keep']);
			const b = await add(u, 'b', 'noun', 'known');
			await review(u, a, new Date('2026-02-01T10:00:00Z'));
			const g = await createGroup(db, u, { kind: 'contrast', label: 'test' });
			await addMember(db, u, g, a);
			expect(await setDeckStatusMany(db, u, [a, b], 'not_in_deck')).toBe(2);
			expect(await statusOf([a, b])).toEqual(['not_in_deck', 'not_in_deck']);
			const events = await db
				.select()
				.from(table.reviewEvent)
				.where(eq(table.reviewEvent.cardId, (await cardOf(a)).id));
			expect(events).toHaveLength(1);
			const [row] = (await listCollection(db, u, params('status=not_in_deck&tag=keep'))).rows;
			expect(row).toMatchObject({ meaningId: a, tags: ['keep'] });
			expect(row.lastReviewedAt).toEqual(new Date('2026-02-01T10:00:00Z'));
			const members = await db
				.select()
				.from(table.groupMember)
				.where(eq(table.groupMember.groupId, g));
			expect(members.map((x) => x.meaningId)).toEqual([a]);
		});

		it('qualifies a group once a bulk change puts two members in the deck', async () => {
			const a = await add(u, 'a', 'preposition', 'not_in_deck');
			const b = await add(u, 'b', 'preposition', 'not_in_deck');
			const g = await createGroup(db, u, { kind: 'contrast', label: 'to (a place)' });
			await addMember(db, u, g, a);
			await addMember(db, u, g, b);
			const groupRow = async () =>
				(await db.select().from(table.group).where(eq(table.group.id, g)))[0];
			const groupCard = async () =>
				(await db.select().from(table.card).where(eq(table.card.groupId, g)))[0];
			expect((await groupRow()).qualifiedAt).toBeNull();
			expect(await groupCard()).toBeUndefined();

			await setDeckStatusMany(db, u, [a, b], 'known');
			const qualified = (await groupRow()).qualifiedAt;
			expect(qualified).not.toBeNull();
			expect((await groupCard()).queuedAt).toEqual(qualified);

			// A group that qualified stays qualified (as with single changes), card and all.
			await setDeckStatusMany(db, u, [a, b], 'not_in_deck');
			expect((await groupRow()).qualifiedAt).toEqual(qualified);
			expect(await groupCard()).toBeDefined();
		});

		it('matches the single-meaning change', async () => {
			const a = await add(u, 'a', 'noun', 'known');
			const b = await add(u, 'b', 'noun', 'known');
			await setDeckStatus(db, u, a, 'studying');
			await setDeckStatusMany(db, u, [b], 'studying');
			const [ca, cb] = [await cardOf(a), await cardOf(b)];
			expect(ca.queuedAt).not.toBeNull();
			expect(cb.queuedAt).not.toBeNull();
			expect(await statusOf([a, b])).toEqual(['studying', 'studying']);
		});

		it("ignores another user's meanings", async () => {
			const other = await newUser();
			const theirs = await add(other, 'x', 'noun', 'studying');
			expect(await setDeckStatusMany(db, u, [theirs], 'known')).toBe(0);
			expect(await addTagsToMeanings(db, u, [theirs], ['mine'])).toBe(0);
			expect(await statusOf([theirs])).toEqual(['studying']);
		});

		describe('the form action', () => {
			const form = (entries: [string, string][]) => {
				const f = new FormData();
				for (const [k, v] of entries) f.append(k, v);
				return f;
			};

			it('acts on the selected ids and reports how many changed', async () => {
				const a = await add(u, 'a', 'noun', 'studying');
				const b = await add(u, 'b', 'noun', 'studying');
				await add(u, 'c', 'noun', 'studying');
				const r = await runBulkAction(
					db,
					u,
					form([
						['bulk', 'known'],
						['id', String(a)],
						['id', String(b)]
					]),
					() => Promise.reject(new Error('not used'))
				);
				expect(r).toEqual({ bulk: { message: '2 meanings marked known.', error: false } });
				expect(await ids(u, 'status=known')).toEqual([b, a]);
			});

			it('acts on everything the filter matches when all=1', async () => {
				const a = await add(u, 'a', 'noun', 'studying', ['x']);
				const b = await add(u, 'b', 'verb', 'studying', ['x']);
				await add(u, 'c', 'noun', 'studying');
				const p = params('tag=x');
				const r = await runBulkAction(
					db,
					u,
					form([
						['bulk', 'add_tags'],
						['tags', 'Food, travel'],
						['all', '1']
					]),
					() => matchingMeaningIds(db, u, p)
				);
				expect(r).toEqual({
					bulk: { message: 'Tagged 2 meanings with food, travel.', error: false }
				});
				expect(await ids(u, 'tag=travel')).toEqual([b, a]);
			});

			it('refuses a form without a selection, action or tags', async () => {
				const none = () => Promise.resolve([]);
				for (const entries of [
					[['bulk', 'known']],
					[['id', '1']],
					[
						['bulk', 'add_tags'],
						['id', '1']
					]
				] as [string, string][][]) {
					const r = await runBulkAction(db, u, form(entries), none);
					expect(r).toMatchObject({ status: 400 });
				}
			});
		});
	});
});
