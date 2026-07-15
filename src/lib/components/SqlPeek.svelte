<script lang="ts">
	import { CITIES } from '$lib/cities';
	import { PROBLEM_LABELS, type ProblemType } from '$lib/orderTypes';

	interface PeekRow {
		id:           string;
		customerName: string;
		problemType:  ProblemType;
		city:         string | null;
		price:        number | null;
		status:       string;
		createdAt:    string;
	}
	interface PeekResult {
		rows:             PeekRow[];
		queryMs:          number;
		totalRowsInTable: number;
	}

	let city = $state('');
	let result = $state<PeekResult | null>(null);
	let loading = $state(false);
	let error = $state<string | null>(null);

	async function runQuery() {
		loading = true;
		error = null;
		try {
			const qs = city ? `?city=${encodeURIComponent(city)}` : '';
			const res = await fetch(`/api/simulator/peek${qs}`);
			const json = await res.json();
			if (json.error) throw new Error(json.error);
			result = json;
		} catch (err) {
			error = err instanceof Error ? err.message : 'Query failed';
		} finally {
			loading = false;
		}
	}
</script>

<div class="sql-peek">
	<div class="sql-peek-header">
		<div>
			<div class="sql-peek-title">Live Postgres peek</div>
			<div class="sql-peek-caption">
				Runs a real <code>SELECT … ORDER BY "createdAt" DESC LIMIT 5</code> against the same table
				the storm is writing to — while it's running.
			</div>
		</div>
		<div class="sql-peek-controls">
			<select bind:value={city}>
				<option value="">All cities</option>
				{#each CITIES as c (c.name)}
					<option value={c.name}>{c.name}</option>
				{/each}
			</select>
			<button onclick={runQuery} disabled={loading}>{loading ? 'Querying…' : 'Query Postgres now'}</button>
		</div>
	</div>

	{#if error}<p class="error">{error}</p>{/if}

	{#if result}
		<div class="sql-peek-meta">
			Query took <strong>{result.queryMs}ms</strong> · table currently has
			<strong>{result.totalRowsInTable.toLocaleString('en-US')}</strong> rows
		</div>
		<div class="sql-peek-table-wrap">
			<table class="sql-peek-table">
				<thead>
					<tr><th>id</th><th>customer</th><th>problem</th><th>city</th><th>price</th><th>status</th><th>created_at</th></tr>
				</thead>
				<tbody>
					{#each result.rows as r (r.id)}
						<tr>
							<td>{r.id.slice(0, 10)}…</td>
							<td>{r.customerName}</td>
							<td>{PROBLEM_LABELS[r.problemType]}</td>
							<td>{r.city ?? '—'}</td>
							<td>{r.price != null ? `$${r.price}` : '—'}</td>
							<td>{r.status}</td>
							<td>{r.createdAt.replace('T', ' ').slice(0, 23)}</td>
						</tr>
					{/each}
					{#if result.rows.length === 0}
						<tr><td colspan="7" class="sql-peek-empty">No rows for that city yet — start the storm first.</td></tr>
					{/if}
				</tbody>
			</table>
		</div>
	{/if}
</div>
