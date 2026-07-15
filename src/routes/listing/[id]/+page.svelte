<script lang="ts">
	import { MARKETPLACES, BRAND_COLOR } from '$lib/products'
	import type { PageData } from './$types'

	let { data }: { data: PageData } = $props()

	let activeTab = $state<string>(MARKETPLACES[0].id)
	let copied    = $state('')

	function getListing(marketplaceId: string) {
		return data.listings.find(l => l.marketplace === marketplaceId)
	}

	let activeListing = $derived(getListing(activeTab))

	async function copy(text: string, copyKey: string) {
		await navigator.clipboard.writeText(text)
		copied = copyKey
		setTimeout(() => { copied = '' }, 1500)
	}

	function copyAll() {
		if (!activeListing) return
		const bullets = activeListing.bullets as string[]
		const keywords = activeListing.keywords as string[]
		copy(
			[
				`TITLE\n${activeListing.title}`,
				`\nBULLET POINTS\n${bullets.map(b => `• ${b}`).join('\n')}`,
				`\nDESCRIPTION\n${activeListing.description}`,
				`\nKEYWORDS\n${keywords.join(', ')}`,
			].join('\n'),
			'all'
		)
	}
</script>

<svelte:head>
	<title>{data.product.name} — Listing Optimizer</title>
</svelte:head>

<div class="detail-page">

	<a href="/listing" class="detail-back">← Catalog</a>

	<div class="detail-header">
		<span
			class="detail-brand-badge"
			style="background: {BRAND_COLOR[data.product.brand]}"
		>{data.product.brand}</span>
		<h1 class="detail-title">{data.product.name}</h1>
		<p class="detail-features">{data.product.features}</p>
	</div>

	<!-- Platform tabs -->
	<div class="detail-tabs">
		{#each MARKETPLACES as m (m.id)}
			{@const listing = getListing(m.id)}
			<button
				class="detail-tab"
				class:detail-tab-active={activeTab === m.id}
				onclick={() => activeTab = m.id}
			>
				{m.label}
				{#if listing}<span class="detail-tab-dot"></span>{/if}
			</button>
		{/each}

		{#if activeListing}
			<button class="btn-copy-all-top" onclick={copyAll}>
				{copied === 'all' ? '✓ Copied' : 'Copy All'}
			</button>
		{/if}
	</div>

	<!-- Listing content -->
	{#if activeListing}
		{@const bullets = activeListing.bullets as string[]}
		{@const keywords = activeListing.keywords as string[]}

		<div class="detail-content">

			<!-- Title -->
			<div class="result-section">
				<div class="result-section-head">
					<span class="result-label">Title</span>
					<span class="result-charcount" class:result-charcount-warn={activeListing.title.length > 180}>
						{activeListing.title.length} / 200
					</span>
					<button class="btn-copy-field" onclick={() => copy(activeListing!.title, 'title')}>
						{copied === 'title' ? '✓' : 'Copy'}
					</button>
				</div>
				<div class="result-text result-title">{activeListing.title}</div>
			</div>

			<!-- Bullets -->
			<div class="result-section">
				<div class="result-section-head">
					<span class="result-label">Bullet Points</span>
					<button class="btn-copy-field" onclick={() => copy(bullets.map(b => `• ${b}`).join('\n'), 'bullets')}>
						{copied === 'bullets' ? '✓' : 'Copy'}
					</button>
				</div>
				<ul class="result-bullets">
					{#each bullets as bullet, i (i)}
						<li>{bullet}</li>
					{/each}
				</ul>
			</div>

			<!-- Description -->
			<div class="result-section">
				<div class="result-section-head">
					<span class="result-label">Description</span>
					<button class="btn-copy-field" onclick={() => copy(activeListing!.description, 'desc')}>
						{copied === 'desc' ? '✓' : 'Copy'}
					</button>
				</div>
				<div class="result-text">{activeListing.description}</div>
			</div>

			<!-- Keywords -->
			<div class="result-section">
				<div class="result-section-head">
					<span class="result-label">Backend Keywords</span>
					<button class="btn-copy-field" onclick={() => copy(keywords.join(', '), 'kw')}>
						{copied === 'kw' ? '✓' : 'Copy'}
					</button>
				</div>
				<div class="result-tags">
					{#each keywords as kw (kw)}
						<span class="result-tag">{kw}</span>
					{/each}
				</div>
			</div>

		</div>
	{:else}
		<div class="detail-empty">
			<p>No listing created for <strong>{MARKETPLACES.find(m => m.id === activeTab)?.label}</strong> yet.</p>
			<a href="/listing">Go back to the catalog</a> and run the generator.
		</div>
	{/if}

</div>
