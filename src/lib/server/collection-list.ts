/**
 * The collection list: the user's meanings, filtered by tag, part of speech, deck status
 * and flag, sorted by date added or last reviewed, a page at a time.
 */
import { and, asc, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import * as table from './db/schema.js';
import type { Db } from './dictionary/store.js';
import {
	PAGE_SIZE,
	type CollectionFilter,
	type CollectionParams,
	type DeckStatus
} from '#lib/collection-params.js';
import type { Grammar, PartOfSpeech } from '#lib/grammar.js';

export interface CollectionRow {
	meaningId: number;
	wordId: number;
	headword: string;
	pos: PartOfSpeech;
	wordGrammar: Grammar;
	glosses: string[];
	contextLabel: string | null;
	deckStatus: DeckStatus;
	flagged: boolean;
	addedAt: Date;
	lastReviewedAt: Date | null;
	tags: string[];
}

export interface CollectionPage {
	rows: CollectionRow[];
	/** Meanings matching the filter, on all pages. */
	total: number;
	page: number;
	pages: number;
}

/**
 * Last reviewed, from the review log (the card's `last_reviewed_at` is a copy of it).
 * Column names are written out: drizzle leaves them unqualified inside a subquery.
 */
const lastReviewed = sql<
	Date | string | null
>`(select max(re.reviewed_at) from review_event re where re.card_id = "card"."id")`;

function where(userId: string, f: CollectionFilter): SQL {
	const conds: SQL[] = [
		eq(table.meaning.userId, userId),
		inArray(table.meaning.deckStatus, f.statuses)
	];
	if (f.pos) conds.push(eq(table.word.pos, f.pos));
	if (f.flagged !== null) conds.push(sql`coalesce("card"."flagged", false) = ${f.flagged}`);
	if (f.tags.length)
		conds.push(
			sql`exists (select 1 from meaning_tag mt join tag t on t.id = mt.tag_id
				where mt.meaning_id = "meaning"."id" and t.name in ${f.tags})`
		);
	return and(...conds)!;
}

/** One page of the collection list. */
export async function listCollection(
	db: Db,
	userId: string,
	p: CollectionParams,
	pageSize = PAGE_SIZE
): Promise<CollectionPage> {
	const filter = where(userId, p);
	const [{ total }] = await db
		.select({ total: sql<number>`count(*)::int` })
		.from(table.meaning)
		.innerJoin(table.word, eq(table.word.id, table.meaning.wordId))
		.leftJoin(table.card, eq(table.card.meaningId, table.meaning.id))
		.where(filter);
	const pages = Math.max(1, Math.ceil(total / pageSize));
	const page = Math.min(p.page, pages);

	const order = p.dir === 'asc' ? asc : desc;
	// Never-reviewed meanings go last whichever way the list is sorted.
	const orderBy =
		p.sort === 'reviewed'
			? [sql`${lastReviewed} ${sql.raw(p.dir)} nulls last`, order(table.meaning.id)]
			: [order(table.meaning.addedAt), order(table.meaning.id)];

	const rows = await db
		.select({
			meaningId: table.meaning.id,
			wordId: table.word.id,
			headword: table.word.headword,
			pos: table.word.pos,
			wordGrammar: table.word.grammar,
			glosses: table.meaning.glosses,
			contextLabel: table.meaning.contextLabel,
			deckStatus: table.meaning.deckStatus,
			flagged: sql<boolean>`coalesce("card"."flagged", false)`,
			addedAt: table.meaning.addedAt,
			lastReviewedAt: lastReviewed
		})
		.from(table.meaning)
		.innerJoin(table.word, eq(table.word.id, table.meaning.wordId))
		.leftJoin(table.card, eq(table.card.meaningId, table.meaning.id))
		.where(filter)
		.orderBy(...orderBy)
		.limit(pageSize)
		.offset((page - 1) * pageSize);

	const ids = rows.map((r) => r.meaningId);
	const tags = ids.length
		? await db
				.select({ meaningId: table.meaningTag.meaningId, name: table.tag.name })
				.from(table.meaningTag)
				.innerJoin(table.tag, eq(table.tag.id, table.meaningTag.tagId))
				.where(inArray(table.meaningTag.meaningId, ids))
				.orderBy(asc(table.tag.name))
		: [];

	return {
		rows: rows.map((r) => ({
			...r,
			wordGrammar: r.wordGrammar as Grammar,
			lastReviewedAt: r.lastReviewedAt ? new Date(r.lastReviewedAt) : null,
			tags: tags.filter((t) => t.meaningId === r.meaningId).map((t) => t.name)
		})),
		total,
		page,
		pages
	};
}

/** Every meaning id matching the filter, for "select all matching". */
export async function matchingMeaningIds(
	db: Db,
	userId: string,
	f: CollectionFilter
): Promise<number[]> {
	const rows = await db
		.select({ id: table.meaning.id })
		.from(table.meaning)
		.innerJoin(table.word, eq(table.word.id, table.meaning.wordId))
		.leftJoin(table.card, eq(table.card.meaningId, table.meaning.id))
		.where(where(userId, f));
	return rows.map((r) => r.id);
}
