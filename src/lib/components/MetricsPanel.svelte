<script lang="ts">
	import type { SimTick, RpsPoint } from '$lib/simTypes';

	type Status = 'good' | 'warn' | 'crit' | 'neutral';

	let { metrics, history }: { metrics: SimTick | null; history: RpsPoint[] } = $props();

	function fmtInt(n: number): string {
		return n.toLocaleString('en-US');
	}
	function latencyStatus(ms: number): Status {
		if (ms < 15) return 'good';
		if (ms < 60) return 'warn';
		return 'crit';
	}
	function lagStatus(ms: number): Status {
		if (ms < 5) return 'good';
		if (ms < 25) return 'warn';
		return 'crit';
	}
	function dropStatus(n: number): Status {
		if (n === 0) return 'good';
		return n < 50 ? 'warn' : 'crit';
	}

	const EMPTY: SimTick = {
		type: 'tick', at: 0, running: false, targetRps: 0, actualRps: 0,
		totalCreated: 0, totalErrors: 0, droppedForBackpressure: 0, inFlight: 0,
		avgLatencyMs: 0, p95LatencyMs: 0, eventLoopLagMs: 0, memoryRssMB: 0,
		uptimeSec: 0, sample: []
	};

	let m = $derived(metrics ?? EMPTY);

	const W = 600, H = 120, PAD = 6;
	let max = $derived(Math.max(m.targetRps * 1.15, ...history.map((p) => p.actual), 10));

	function toXY(p: RpsPoint, i: number): [number, number] {
		const x = history.length > 1 ? (i / (history.length - 1)) * (W - PAD * 2) + PAD : PAD;
		const y = H - PAD - (p.actual / max) * (H - PAD * 2);
		return [x, y];
	}
	let linePoints = $derived(history.map((p, i) => toXY(p, i).join(',')).join(' '));
	let targetY = $derived(H - PAD - (m.targetRps / max) * (H - PAD * 2));
	let last = $derived(history[history.length - 1]);
</script>

{#snippet statTile(label: string, value: string, unit: string | undefined, status: Status, caption: string | undefined)}
	<div class={`stat-tile stat-${status}`}>
		<div class="stat-label">{label}</div>
		<div class="stat-value">{value}{#if unit}<span class="stat-unit">{unit}</span>{/if}</div>
		{#if caption}<div class="stat-caption">{caption}</div>{/if}
	</div>
{/snippet}

<div class="metrics-panel">
	<div class="stat-grid">
		{@render statTile(
			'Throughput',
			fmtInt(m.actualRps),
			'req/s',
			m.running ? (m.actualRps >= m.targetRps * 0.85 ? 'good' : 'warn') : 'neutral',
			`target ${fmtInt(m.targetRps)} req/s`
		)}
		{@render statTile('Orders written', fmtInt(m.totalCreated), undefined, 'neutral', 'real Postgres rows, this session')}
		{@render statTile('Latency p95', m.p95LatencyMs.toFixed(1), 'ms', latencyStatus(m.p95LatencyMs), `avg ${m.avgLatencyMs.toFixed(1)}ms`)}
		{@render statTile("Event-loop lag", m.eventLoopLagMs.toFixed(1), 'ms', lagStatus(m.eventLoopLagMs), "0 = Node isn't blocked")}
		{@render statTile('Node process (RSS)', m.memoryRssMB.toFixed(1), 'MB', 'neutral', 'Postgres runs in its own process')}
		{@render statTile(
			'Dropped / errors',
			`${fmtInt(m.droppedForBackpressure)} / ${fmtInt(m.totalErrors)}`,
			undefined,
			dropStatus(m.droppedForBackpressure + m.totalErrors),
			'backpressure / write errors'
		)}
	</div>

	<div class="sparkline-wrap">
		<div class="sparkline-title">Actual req/s — last {Math.round(history.length / 20) || 0}s</div>
		<svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" class="sparkline">
			<line x1={PAD} y1={targetY} x2={W - PAD} y2={targetY} class="sparkline-target-line" />
			{#if history.length > 1}
				<polyline points={linePoints} class="sparkline-line" />
			{/if}
			{#if last}
				<circle cx={toXY(last, history.length - 1)[0]} cy={toXY(last, history.length - 1)[1]} r="3" class="sparkline-dot" />
			{/if}
		</svg>
	</div>
</div>
