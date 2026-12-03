import { SvelteSet } from 'svelte/reactivity';

/**
 * Which rows of a list are selected for a bulk action: some ids on this page, or every
 * row the list's filter matches (on all pages). Used with `BulkActions.svelte` and
 * `SelectRow.svelte`.
 */
export class RowSelection {
	readonly ids = new SvelteSet<number>();
	/** Every row the filter matches, not just the ids. */
	allMatching = $state(false);

	has(id: number): boolean {
		return this.allMatching || this.ids.has(id);
	}

	toggle(id: number, on = !this.ids.has(id)) {
		this.allMatching = false;
		if (on) this.ids.add(id);
		else this.ids.delete(id);
	}

	pageState(pageIds: number[]): 'all' | 'some' | 'none' {
		if (this.allMatching || (pageIds.length && pageIds.every((id) => this.ids.has(id))))
			return 'all';
		return pageIds.some((id) => this.ids.has(id)) ? 'some' : 'none';
	}

	setPage(pageIds: number[], on: boolean) {
		this.allMatching = false;
		for (const id of pageIds) {
			if (on) this.ids.add(id);
			else this.ids.delete(id);
		}
	}

	selectAllMatching(pageIds: number[]) {
		this.setPage(pageIds, true);
		this.allMatching = true;
	}

	clear() {
		this.allMatching = false;
		this.ids.clear();
	}

	count(total: number): number {
		return this.allMatching ? total : this.ids.size;
	}
}
