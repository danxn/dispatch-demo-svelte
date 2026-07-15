<script lang="ts">
	import { enhance } from '$app/forms';
	import { PROBLEM_TYPES, PROBLEM_LABELS } from '$lib/orderTypes';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<svelte:head>
	<title>Request a Service — Dispatch Demo</title>
</svelte:head>

{#if form?.success}
	<div class="card">
		<h1>Thanks, {form.customerName}!</h1>
		<p>A technician will be dispatched shortly. We'll call you at {form.phone}.</p>
		<a href="/">Submit another request</a>
	</div>
{:else}
	<div class="card">
		<h1>Request a Service</h1>
		<!-- `use:enhance` progressively enhances this plain <form method="POST">:
		     without JS it's a normal form post + full page reload; with JS,
		     SvelteKit intercepts the submit, calls the `default` action in
		     +page.server.ts over fetch, and updates `form` in place below —
		     no client-side store, no manual fetch() call to write. -->
		<form method="POST" use:enhance class="form">
			<label>Name
				<input name="customerName" value={form?.values?.customerName ?? ''} required />
			</label>
			<label>Phone
				<input name="phone" value={form?.values?.phone ?? ''} required />
			</label>
			<label>Address
				<input name="address" value={form?.values?.address ?? ''} required />
			</label>
			<label>Problem
				<select name="problemType" value={form?.values?.problemType ?? PROBLEM_TYPES[0]}>
					{#each PROBLEM_TYPES as p (p)}
						<option value={p}>{PROBLEM_LABELS[p]}</option>
					{/each}
				</select>
			</label>
			<label>Description
				<textarea name="description" value={form?.values?.description ?? ''} rows={4}></textarea>
			</label>
			{#if form?.error}
				<p class="error">{form.error}</p>
			{/if}
			<button type="submit">Submit request</button>
		</form>
	</div>
{/if}
