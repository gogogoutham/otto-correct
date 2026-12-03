/**
 * Bulk actions on a selection of meanings: add or remove tags, mark known, move to
 * studying, remove from deck. Any page with a list of meanings (the collection list,
 * group and prefix pages) posts the same form, built by `BulkActions.svelte`, to an
 * action that calls `runBulkAction`.
 */
import { fail } from '@sveltejs/kit';
import {
	addTagsToMeanings,
	parseTagList,
	removeTagsFromMeanings,
	setDeckStatusMany
} from './collection.js';
import { text } from './forms.js';
import { getGroup, type GroupView } from './groups.js';
import type { Db } from './dictionary/store.js';
import { BULK_ACTIONS, type BulkAction } from '#lib/bulk.js';

export interface BulkRequest {
	action: BulkAction;
	/** The selected ids, or every meaning the page's filter matches. */
	selection: number[] | 'all';
	tags: string[];
}

/** Reads the bulk form. Returns an error message for a form that can't be acted on. */
export function parseBulkForm(form: FormData): BulkRequest | string {
	const action = BULK_ACTIONS.find((a) => a === form.get('bulk'));
	if (!action) return 'Choose an action.';
	const tags = parseTagList(text(form, 'tags'));
	if ((action === 'add_tags' || action === 'remove_tags') && !tags.length)
		return 'Type the tags to add or remove.';
	if (form.get('all') === '1') return { action, selection: 'all', tags };
	const ids = form
		.getAll('id')
		.map(Number)
		.filter((n) => Number.isInteger(n) && n > 0);
	if (!ids.length) return 'Select some meanings first.';
	return { action, selection: ids, tags };
}

export async function applyBulk(
	db: Db,
	userId: string,
	action: BulkAction,
	ids: number[],
	tags: string[]
): Promise<number> {
	switch (action) {
		case 'add_tags':
			return addTagsToMeanings(db, userId, ids, tags);
		case 'remove_tags':
			return removeTagsFromMeanings(db, userId, ids, tags);
		case 'known':
		case 'studying':
		case 'not_in_deck':
			return setDeckStatusMany(db, userId, ids, action);
	}
}

/** "12 meanings marked known". */
export function bulkSummary(action: BulkAction, changed: number, tags: string[]): string {
	const n = `${changed} meaning${changed === 1 ? '' : 's'}`;
	const t = tags.join(', ');
	switch (action) {
		case 'add_tags':
			return `Tagged ${n} with ${t}.`;
		case 'remove_tags':
			return `Removed ${t} from ${n}.`;
		case 'known':
			return `${n} marked known.`;
		case 'studying':
			return `${n} moved to studying.`;
		case 'not_in_deck':
			return `${n} removed from the deck.`;
	}
}

/**
 * The whole form action: parse, resolve "all matching" with the page's own query, apply,
 * and return `{ bulk: { message } }` for the page to show.
 */
export async function runBulkAction(
	db: Db,
	userId: string,
	form: FormData,
	allMatching: () => Promise<number[]>
) {
	const req = parseBulkForm(form);
	if (typeof req === 'string') return fail(400, { bulk: { message: req, error: true } });
	const ids = req.selection === 'all' ? await allMatching() : req.selection;
	const changed = await applyBulk(db, userId, req.action, ids, req.tags);
	return { bulk: { message: bulkSummary(req.action, changed, req.tags), error: false } };
}

/**
 * `runBulkAction` for the members of some groups (a group page, or the meanings of a
 * prefix page). "All" means every member, and the message names any group the action
 * gave a card, e.g. "2 meanings marked known. to know now has a card."
 */
export async function runGroupBulkAction(
	db: Db,
	userId: string,
	form: FormData,
	groups: () => Promise<GroupView[]>
) {
	const before = await groups();
	const waiting = new Set(before.filter((g) => !g.qualifiedAt).map((g) => g.id));
	const result = await runBulkAction(db, userId, form, () =>
		Promise.resolve(before.flatMap((g) => g.members.map((m) => m.meaningId)))
	);
	if (!('bulk' in result) || result.bulk.error || !waiting.size) return result;
	const after = await Promise.all([...waiting].map((id) => getGroup(db, userId, id)));
	const carded = after.filter((g) => g.qualifiedAt).map((g) => g.title);
	if (!carded.length) return result;
	const names = carded.join(', ');
	return {
		bulk: {
			message: `${result.bulk.message} ${names} now ${carded.length === 1 ? 'has a card' : 'have cards'}.`,
			error: false
		}
	};
}
