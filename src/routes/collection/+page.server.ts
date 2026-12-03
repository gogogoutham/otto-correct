import { db } from '#lib/server/db/index.js';
import { listTags } from '#lib/server/collection.js';
import { listCollection, matchingMeaningIds } from '#lib/server/collection-list.js';
import { runBulkAction } from '#lib/server/bulk.js';
import { userId } from '#lib/server/forms.js';
import { getSettings } from '#lib/server/study.js';
import { dayOf } from '#lib/queue.js';
import { parseCollectionParams } from '#lib/collection-params.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
	const uid = userId(locals);
	const params = parseCollectionParams(url.searchParams);
	const [list, allTags, settings] = await Promise.all([
		listCollection(db, uid, params),
		listTags(db, uid),
		getSettings(db, uid)
	]);
	const day = (d: Date | null) => (d ? dayOf(d, settings.timeZone) : null);
	return {
		params: { ...params, page: list.page },
		allTags,
		total: list.total,
		pages: list.pages,
		rows: list.rows.map((r) => ({
			...r,
			addedDay: day(r.addedAt)!,
			lastReviewedDay: day(r.lastReviewedAt)
		}))
	};
};

export const actions: Actions = {
	// The action URL keeps the list's query string, so "all matching" uses the same filter.
	bulk: async ({ request, locals, url }) => {
		const uid = userId(locals);
		const params = parseCollectionParams(url.searchParams);
		return runBulkAction(db, uid, await request.formData(), () =>
			matchingMeaningIds(db, uid, params)
		);
	}
};
