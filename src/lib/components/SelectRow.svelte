<script lang="ts">
	import type { RowSelection } from '#lib/selection.svelte.js';

	/** A row's checkbox, posted with the `BulkActions` form named by `form`. */
	let {
		selection,
		id,
		form,
		label
	}: { selection: RowSelection; id: number; form: string; label: string } = $props();
</script>

<input
	type="checkbox"
	name="id"
	value={id}
	{form}
	checked={selection.has(id)}
	onchange={(e) => selection.toggle(id, e.currentTarget.checked)}
	aria-label="Select {label}"
	class="size-4 shrink-0"
/>
