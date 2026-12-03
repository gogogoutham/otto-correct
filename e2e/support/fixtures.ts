/**
 * The `test` every flow spec uses. Each test gets its own freshly created account,
 * already logged in, so specs can run in parallel (and on both viewports) without
 * seeing each other's cards, reviews or groups.
 *
 * `seed` adds words to that account straight through the app's own collection code,
 * for specs whose subject isn't the add flow.
 */
import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';
import { and, asc, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as table from '../../src/lib/server/db/schema.js';
import { addFromDictionary } from '../../src/lib/server/collection.js';
import type { Db } from '../../src/lib/server/dictionary/store.js';
import {
	SESSION_COOKIE,
	SESSION_TTL_MS,
	generateSessionToken,
	sessionIdFromToken
} from '../../src/lib/server/session-token.js';
import { BASE_URL, DATABASE_URL, TIME_ZONE } from './env.js';

type PartOfSpeech = (typeof table.partOfSpeech.enumValues)[number];

export interface Seed {
	/**
	 * Adds senses of a dictionary word (picked by headword, part of speech and, for
	 * homographs, a plural or gender) as studying meanings. Returns the meaning ids.
	 */
	add(
		word: { headword: string; pos: PartOfSpeech; plural?: string; gender?: 'm' | 'f' | 'n' },
		options?: {
			/** Sense positions to add, or 'all'. Default: the first sense. */
			senses?: number[] | 'all';
			tags?: string[];
			status?: 'studying' | 'known' | 'not_in_deck';
		}
	): Promise<number[]>;
	/** Cards of this account, oldest queued first. */
	cards(): Promise<{ id: number; meaningId: number | null; groupId: number | null }[]>;
	/** Flags or unflags the card of a meaning. */
	flag(meaningId: number): Promise<void>;
	/** Logs a review that happened `daysAgo` days ago (at the same time of day). */
	review(cardId: number, daysAgo: number, sessionType?: 'new' | 'review' | 'cram'): Promise<void>;
}

interface Fixtures {
	user: { id: string; username: string };
	seed: Seed;
}

export const test = base.extend<Fixtures, { db: Db }>({
	db: [
		// Playwright reads a fixture's dependencies from this destructuring, so it must exist.
		// eslint-disable-next-line no-empty-pattern
		async ({}, use) => {
			const client = postgres(DATABASE_URL, { max: 2, onnotice: () => {} });
			await use(drizzle(client, { schema: table }));
			await client.end();
		},
		{ scope: 'worker' }
	],

	user: async ({ db, context }, use) => {
		const username = `e2e-${randomUUID().slice(0, 8)}`;
		const [u] = await db
			.insert(table.user)
			.values({ username, passwordHash: 'not-used', timeZone: TIME_ZONE })
			.returning({ id: table.user.id });
		const token = generateSessionToken();
		await db.insert(table.session).values({
			id: sessionIdFromToken(token),
			userId: u.id,
			expiresAt: new Date(Date.now() + SESSION_TTL_MS)
		});
		await context.addCookies([
			{ name: SESSION_COOKIE, value: token, url: BASE_URL, httpOnly: true, sameSite: 'Lax' }
		]);
		await use({ id: u.id, username });
	},

	seed: async ({ db, user }, use) => {
		await use({
			async add(word, options = {}) {
				const conditions = [
					eq(table.dictWord.headword, word.headword),
					eq(table.dictWord.pos, word.pos)
				];
				if (word.plural)
					conditions.push(sql`${table.dictWord.grammar}->'plurals' ? ${word.plural}`);
				if (word.gender)
					conditions.push(sql`${table.dictWord.grammar}->'genders' ? ${word.gender}`);
				const [dw] = await db
					.select({ id: table.dictWord.id })
					.from(table.dictWord)
					.where(and(...conditions))
					.orderBy(asc(table.dictWord.id))
					.limit(1);
				if (!dw) throw new Error(`Not in the E2E word bank: ${JSON.stringify(word)}`);
				const senses = await db
					.select({ id: table.dictSense.id, position: table.dictSense.position })
					.from(table.dictSense)
					.where(eq(table.dictSense.dictWordId, dw.id))
					.orderBy(asc(table.dictSense.position));
				const wanted = options.senses ?? [0];
				const picked =
					wanted === 'all' ? senses : senses.filter((s) => wanted.includes(s.position));
				await addFromDictionary(
					db,
					user.id,
					dw.id,
					picked.map((s) => ({ dictSenseId: s.id, status: options.status ?? 'studying' })),
					options.tags ?? []
				);
				const meanings = await db
					.select({ id: table.meaning.id })
					.from(table.meaning)
					.innerJoin(table.word, eq(table.word.id, table.meaning.wordId))
					.where(and(eq(table.word.userId, user.id), eq(table.word.dictWordId, dw.id)))
					.orderBy(asc(table.meaning.id));
				return meanings.slice(-picked.length).map((m) => m.id);
			},

			async cards() {
				return db
					.select({
						id: table.card.id,
						meaningId: table.card.meaningId,
						groupId: table.card.groupId
					})
					.from(table.card)
					.where(eq(table.card.userId, user.id))
					.orderBy(asc(table.card.queuedAt), asc(table.card.id));
			},

			async flag(meaningId) {
				await db
					.update(table.card)
					.set({ flagged: true })
					.where(eq(table.card.meaningId, meaningId));
			},

			async review(cardId, daysAgo, sessionType = 'new') {
				const at = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
				await db.insert(table.reviewEvent).values({
					userId: user.id,
					cardId,
					direction: 'en_de',
					sessionType,
					reviewedAt: at
				});
				await db.update(table.card).set({ lastReviewedAt: at }).where(eq(table.card.id, cardId));
			}
		});
	}
});

export { expect };
