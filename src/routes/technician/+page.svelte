<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { PROBLEM_LABELS, STATUS_LABELS, type Order, type OrderStatus } from '$lib/orderTypes';
	import { technicianSpecialty, technicianColor, technicianInitials } from '$lib/technicianMeta';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Component-local rune state — no store, no context. Resets on reload;
	// persisting it to localStorage would be a one-line follow-up exercise.
	let activeTechnicianId = $state<string | null>(null);

	let me = $derived(data.technicians.find((t: { id: string }) => t.id === activeTechnicianId));
	let myOrders = $derived(
		(data.orders as Order[]).filter((o) => o.technicianId === activeTechnicianId)
	);

	// No form action here (this route has no +page.server.ts — it's
	// ssr:false, so plain fetch() + a manual `invalidateAll()` stands in for
	// what `use:enhance` gives you for free on the dispatch board).
	async function setStatus(orderId: string, status: OrderStatus) {
		await fetch(`/api/orders/${orderId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ status })
		});
		await invalidateAll();
	}
</script>

<svelte:head>
	<title>Technician — Dispatch Demo</title>
</svelte:head>

{#if !activeTechnicianId}
	<div class="card tech-select-card">
		<h1>Who are you?</h1>
		<p class="tech-select-subtitle">Select your profile to see your assigned jobs.</p>
		<div class="tech-list">
			{#each data.technicians as t, i (t.id)}
				<button class="tech-row" onclick={() => (activeTechnicianId = t.id)}>
					<span class="tech-avatar" style="background: {technicianColor(t.id)}">
						{technicianInitials(t.name)}
					</span>
					<span class="tech-row-info">
						<span class="tech-row-name">{t.name}</span>
						<span class="tech-row-specialty">{technicianSpecialty(i)}</span>
					</span>
					<span class="tech-row-status"><span class="tech-status-dot"></span>Available</span>
				</button>
			{/each}
		</div>
	</div>
{:else}
	<h1>My Jobs — {me?.name}</h1>
	<button class="link-button" onclick={() => (activeTechnicianId = null)}>Switch technician</button>
	{#if myOrders.length === 0}
		<p>No jobs assigned yet.</p>
	{/if}
	{#each myOrders as order (order.id)}
		<div class="order-card">
			<strong>{order.customerName}</strong>
			<div class="order-meta">{PROBLEM_LABELS[order.problemType]} — {order.address}</div>
			<div class="order-desc">{order.description}</div>
			<div>Status: {STATUS_LABELS[order.status]}</div>
			{#if order.status === 'assigned'}
				<button onclick={() => setStatus(order.id, 'in_progress')}>Start job</button>
			{/if}
			{#if order.status === 'in_progress'}
				<button onclick={() => setStatus(order.id, 'done')}>Mark done</button>
			{/if}
		</div>
	{/each}
{/if}
