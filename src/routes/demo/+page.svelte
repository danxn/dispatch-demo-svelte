<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import ControlPanel from '$lib/components/ControlPanel.svelte';
	import LiveMap from '$lib/components/LiveMap.svelte';
	import MetricsPanel from '$lib/components/MetricsPanel.svelte';
	import LogConsole from '$lib/components/LogConsole.svelte';
	import SqlPeek from '$lib/components/SqlPeek.svelte';
	import { PROBLEM_LABELS } from '$lib/orderTypes';
	import type { SimTick, MapPing, RpsPoint, LogLine } from '$lib/simTypes';

	const HISTORY_MAX = 300; // ~30s at 10 broadcasts/sec
	const LOG_LINES_MAX = 200;
	const PING_TTL_MS = 1100;
	const ACTIVITY_WINDOW_MS = 3000;

	let pingSeq = 0;
	let tickIndex = 0;
	const pingTimeouts = new Set<ReturnType<typeof setTimeout>>();

	let metrics = $state<SimTick | null>(null);
	let history = $state<RpsPoint[]>([]);
	let logLines = $state<LogLine[]>([]);
	let pings = $state<MapPing[]>([]);
	let recentByCity = $state<{ city: string; ts: number }[]>([]);

	let activityByCity = $derived.by(() => {
		const map = new Map<string, number>();
		for (const e of recentByCity) map.set(e.city, (map.get(e.city) ?? 0) + 1);
		return map;
	});

	let running = $derived(metrics?.running ?? false);

	function handleTick(event: SimTick) {
		metrics = event;

		const nextHistory = [...history, { t: event.at, actual: event.actualRps, target: event.targetRps }];
		history = nextHistory.length > HISTORY_MAX ? nextHistory.slice(nextHistory.length - HISTORY_MAX) : nextHistory;

		const now = Date.now();
		tickIndex++;
		const newLines: LogLine[] = [];

		for (const s of event.sample) {
			newLines.push({
				key: `${s.id}-log`,
				ts: now,
				level: 'order',
				text: `ORDER #${s.id.slice(0, 8)}  ${PROBLEM_LABELS[s.problemType]} · ${s.city} · $${s.price} — written to Postgres (${s.latencyMs}ms)`
			});
		}
		if (tickIndex % 10 === 0) {
			newLines.push({
				key: `stat-${now}`,
				ts: now,
				level: 'stat',
				text: `target ${event.targetRps}/s · actual ${event.actualRps}/s · p95 ${event.p95LatencyMs}ms · loop-lag ${event.eventLoopLagMs}ms · mem ${event.memoryRssMB}MB · in-flight ${event.inFlight}`
			});
		}
		if (newLines.length > 0) {
			const next = [...logLines, ...newLines];
			logLines = next.length > LOG_LINES_MAX ? next.slice(next.length - LOG_LINES_MAX) : next;
		}

		if (event.sample.length > 0) {
			const newPings: MapPing[] = event.sample.map((s) => ({
				key: `ping-${pingSeq++}`,
				city: s.city,
				problemType: s.problemType
			}));
			pings = [...pings, ...newPings];
			for (const p of newPings) {
				const timeout = setTimeout(() => {
					pings = pings.filter((x) => x.key !== p.key);
					pingTimeouts.delete(timeout);
				}, PING_TTL_MS);
				pingTimeouts.add(timeout);
			}

			const merged = [...recentByCity, ...event.sample.map((s) => ({ city: s.city, ts: now }))];
			recentByCity = merged.filter((e) => now - e.ts < ACTIVITY_WINDOW_MS);
		}
	}

	let es: EventSource | undefined;

	// The counterpart to dispatch-demo-flat's `useWsChannel('sim', ...)` — a
	// plain browser EventSource instead of a hand-rolled WebSocket + manual
	// reconnect loop. Reconnection on drop is native browser behavior here,
	// not code we wrote.
	onMount(() => {
		fetch('/api/simulator/status')
			.then((r) => r.json())
			.then((data) => { if (data && !data.error) metrics = data; })
			.catch(() => {});

		es = new EventSource('/api/simulator/stream');
		es.onmessage = (e) => {
			try {
				const event = JSON.parse(e.data) as SimTick;
				if (event?.type === 'tick') handleTick(event);
			} catch {
				/* ignore malformed frame */
			}
		};
	});

	onDestroy(() => {
		es?.close();
		for (const t of pingTimeouts) clearTimeout(t);
	});

	async function post(path: string, body?: unknown) {
		const res = await fetch(path, {
			method: 'POST',
			headers: body ? { 'Content-Type': 'application/json' } : undefined,
			body: body ? JSON.stringify(body) : undefined
		});
		return res.json();
	}
</script>

<svelte:head>
	<title>Storm Simulator — Dispatch Demo</title>
</svelte:head>

<div class="storm-page">
	<header class="storm-header">
		<div>
			<h1>Storm Simulator</h1>
			<p class="storm-subtitle">
				Every order below is a real row written through the same <code>placeOrder()</code> path
				as the customer intake form — real Zod validation, a real Prisma insert, a real Postgres
				commit. Nothing here is drawn from a script pretending to be a server.
			</p>
		</div>
		<div class={`status-pill${running ? ' status-pill-live' : ''}`}>
			<span class="status-dot"></span>
			{running ? `LIVE — ${metrics?.uptimeSec ?? 0}s` : 'STOPPED'}
		</div>
	</header>

	<div class="storm-grid">
		<div class="storm-col">
			<ControlPanel
				{running}
				targetRps={metrics?.targetRps ?? 200}
				onStart={(rps) => post('/api/simulator/start', { rps })}
				onStop={() => post('/api/simulator/stop')}
				onRpsChange={(rps) => post('/api/simulator/rps', { rps })}
				onReset={() => {
					if (confirm('Delete all simulated orders and reset counters?')) post('/api/simulator/reset');
				}}
			/>
			<LiveMap {pings} active={running} {activityByCity} />
		</div>
		<div class="storm-col">
			<MetricsPanel {metrics} {history} />
			<LogConsole lines={logLines} />
		</div>
	</div>

	<SqlPeek />
</div>
