<script lang="ts">
	import '../app.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';

	let { children } = $props();

	const NAV_ITEMS = [
		{ href: '/', label: 'Customer' },
		{ href: '/dispatch', label: 'Dispatcher' },
		{ href: '/technician', label: 'Technician' },
		{ href: '/demo', label: 'Storm Demo' },
		{ href: '/listing', label: 'Listing Optimizer' },
	];
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="layout">
	<nav class="nav">
		<span class="nav-brand">Dispatch Demo (SvelteKit)</span>
		{#each NAV_ITEMS as item (item.href)}
			<a href={item.href} class="nav-link" class:active={page.url.pathname === item.href}>
				{item.label}
			</a>
		{/each}
	</nav>
	<main class="main">
		{@render children()}
	</main>
</div>
