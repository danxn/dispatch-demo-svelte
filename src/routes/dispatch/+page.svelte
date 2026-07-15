<script lang="ts">
	import { enhance } from '$app/forms';
	import { ORDER_STATUSES, STATUS_LABELS, PROBLEM_LABELS, type Order, type OrderStatus } from '$lib/orderTypes';
	import { technicianSpecialty } from '$lib/technicianMeta';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Plain derived state (Svelte 5 runes) grouping the load function's flat
	// order list by status — the SvelteKit counterpart to the original
	// project's MobX `get ordersByStatus()` computed.
	let ordersByStatus = $derived.by(() => {
		const groups: Record<OrderStatus, Order[]> = { new: [], assigned: [], in_progress: [], done: [] };
		for (const order of data.orders) groups[order.status].push(order);
		return groups;
	});
</script>

<svelte:head>
	<title>Dispatch Board — Dispatch Demo</title>
</svelte:head>

<h1>Dispatch Board</h1>
<div class="board">
	{#each ORDER_STATUSES as status (status)}
		<div class="board-column">
			<h2>{STATUS_LABELS[status]} <span class="count">{ordersByStatus[status].length}</span></h2>
			{#each ordersByStatus[status] as order (order.id)}
				<div class="order-card">
					<strong>{order.customerName}</strong>
					<div class="order-meta">{PROBLEM_LABELS[order.problemType]} — {order.address}</div>
					<div class="order-desc">{order.description}</div>
					{#if order.status === 'new'}
						<!-- use:enhance re-runs this page's `load` on success (see
						     +page.server.ts) — the assignment shows up with no
						     client-side store update to write by hand. -->
						<form method="POST" action="?/assign" use:enhance>
							<input type="hidden" name="orderId" value={order.id} />
							<select
								name="technicianId"
								value=""
								onchange={(e) => e.currentTarget.form?.requestSubmit()}
							>
								<option value="" disabled>Assign technician…</option>
								{#each data.technicians as t, i (t.id)}
									<option value={t.id}>{t.name} — {technicianSpecialty(i)}</option>
								{/each}
							</select>
						</form>
					{/if}
					{#if order.technician}
						<div class="order-tech">👤 {order.technician.name}</div>
					{/if}
				</div>
			{/each}
		</div>
	{/each}
</div>
