/**
 * The collection list's filters, sort and page, carried in the URL so the view can be
 * bookmarked and survives back-navigation. Shared by the server and the page.
 */
import { PARTS_OF_SPEECH, type PartOfSpeech } from './grammar.js';

export type DeckStatus = 'not_in_deck' | 'studying' | 'known';
export const DECK_STATUSES: DeckStatus[] = ['not_in_deck', 'studying', 'known'];
export const STATUS_LABEL: Record<DeckStatus, string> = {
	not_in_deck: 'Not in deck',
	studying: 'Studying',
	known: 'Known'
};
/** Shown when the URL names no status: the meanings in the deck. */
export const DEFAULT_STATUSES: DeckStatus[] = ['studying', 'known'];

export type CollectionSort = 'added' | 'reviewed';
export type SortDirection = 'asc' | 'desc';

export interface CollectionFilter {
	/** Any of these tags; empty means no tag filter. */
	tags: string[];
	pos: PartOfSpeech | null;
	statuses: DeckStatus[];
	/** null: flagged or not. */
	flagged: boolean | null;
}

export interface CollectionParams extends CollectionFilter {
	sort: CollectionSort;
	dir: SortDirection;
	/** 1-based. */
	page: number;
}

export const PAGE_SIZE = 50;

export function parseCollectionParams(params: URLSearchParams): CollectionParams {
	const statuses = DECK_STATUSES.filter((s) => params.getAll('status').includes(s));
	const flagged = params.get('flagged');
	const page = Number(params.get('page'));
	return {
		tags: [...new Set(params.getAll('tag').filter(Boolean))],
		pos: PARTS_OF_SPEECH.find((p) => p === params.get('pos')) ?? null,
		statuses: statuses.length ? statuses : DEFAULT_STATUSES,
		flagged: flagged === '1' ? true : flagged === '0' ? false : null,
		sort: params.get('sort') === 'reviewed' ? 'reviewed' : 'added',
		dir: params.get('dir') === 'asc' ? 'asc' : 'desc',
		page: Number.isInteger(page) && page > 1 ? page : 1
	};
}

/** The query string for these params, leaving out defaults. */
export function collectionQuery(p: CollectionParams): string {
	const q = new URLSearchParams();
	for (const t of p.tags) q.append('tag', t);
	if (p.pos) q.set('pos', p.pos);
	const isDefault =
		p.statuses.length === DEFAULT_STATUSES.length &&
		DEFAULT_STATUSES.every((s) => p.statuses.includes(s));
	if (!isDefault) for (const s of DECK_STATUSES) if (p.statuses.includes(s)) q.append('status', s);
	if (p.flagged !== null) q.set('flagged', p.flagged ? '1' : '0');
	if (p.sort !== 'added') q.set('sort', p.sort);
	if (p.dir !== 'desc') q.set('dir', p.dir);
	if (p.page > 1) q.set('page', String(p.page));
	return q.toString();
}
