<script lang="ts">
	import type { LogLine } from '$lib/simTypes';

	let { lines }: { lines: LogLine[] } = $props();

	let scrollEl: HTMLDivElement;
	let pinned = $state(true);

	function fmtTime(ts: number): string {
		const d = new Date(ts);
		const hh = String(d.getHours()).padStart(2, '0');
		const mm = String(d.getMinutes()).padStart(2, '0');
		const ss = String(d.getSeconds()).padStart(2, '0');
		const ms = String(d.getMilliseconds()).padStart(3, '0');
		return `${hh}:${mm}:${ss}.${ms}`;
	}

	$effect(() => {
		if (scrollEl && pinned) {
			void lines.length;
			scrollEl.scrollTop = scrollEl.scrollHeight;
		}
	});

	function onScroll() {
		if (!scrollEl) return;
		pinned = scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 24;
	}
</script>

<div class="log-console">
	<div class="log-console-header">
		<span>Live log</span>
		<span class="log-console-caption">
			{pinned ? 'auto-scrolling' : 'scroll paused — jump to bottom to resume'}
		</span>
	</div>
	<div class="log-console-body" bind:this={scrollEl} onscroll={onScroll}>
		{#if lines.length === 0}
			<div class="log-line log-line-stat">Waiting for storm mode…</div>
		{/if}
		{#each lines as l (l.key)}
			<div class={`log-line log-line-${l.level}`}>
				<span class="log-ts">[{fmtTime(l.ts)}]</span> {l.text}
			</div>
		{/each}
	</div>
</div>
