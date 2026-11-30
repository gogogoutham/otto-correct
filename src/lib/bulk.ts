/** Bulk actions on selected meanings, shared by the server and `BulkActions.svelte`. */

export const BULK_ACTIONS = [
	'add_tags',
	'remove_tags',
	'known',
	'studying',
	'not_in_deck'
] as const;
export type BulkAction = (typeof BULK_ACTIONS)[number];

export const BULK_LABEL: Record<BulkAction, string> = {
	add_tags: 'Add tags',
	remove_tags: 'Remove tags',
	known: 'Mark known',
	studying: 'Move to studying',
	not_in_deck: 'Remove from deck'
};
