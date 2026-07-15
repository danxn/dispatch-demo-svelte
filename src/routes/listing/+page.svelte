<script lang="ts">
	import { PRODUCTS, MARKETPLACES, BRAND_COLOR } from '$lib/products'
	import type { PageData } from './$types'

	let { data }: { data: PageData } = $props()

	// ── State ──────────────────────────────────────────────────────────────────

	type Status = 'idle' | 'running' | 'done' | 'error'

	// Initialize statuses from server (which product×marketplace combos exist in DB).
	// Captured once at mount — SSE events update the map independently after that.
	const initGenerated = data.generated
	let statuses = $state<Record<string, Status>>(
		Object.fromEntries(initGenerated.map((k: string) => [k, 'done' as Status]))
	)

	let running = $state(false)
	let pDone   = $state(0)
	let pTotal  = $state(PRODUCTS.length * MARKETPLACES.length)
	let log     = $state<Array<{ key: string; label: string; status: Status }>>([])
	let logEl   = $state<HTMLDivElement | null>(null)

	let es: EventSource | null = null

	// ── Helpers ────────────────────────────────────────────────────────────────

	function key(productId: string, marketplaceId: string) {
		return `${productId}::${marketplaceId}`
	}

	function getStatus(productId: string, marketplaceId: string): Status {
		return statuses[key(productId, marketplaceId)] ?? 'idle'
	}

	function generatedCount(productId: string) {
		return MARKETPLACES.filter(m => getStatus(productId, m.id) === 'done').length
	}

	function allGenerated(productId: string) {
		return generatedCount(productId) === MARKETPLACES.length
	}

	let pct = $derived(pTotal > 0 ? Math.round((pDone / pTotal) * 100) : 0)

	// ── Pipeline ───────────────────────────────────────────────────────────────

	function startPipeline() {
		if (running) return
		// Reset to idle so progress is visible even for already-generated items
		statuses = {}
		log      = []
		pDone    = 0
		running  = true

		es = new EventSource('/api/listing/run')

		es.onmessage = (e) => {
			const ev = JSON.parse(e.data)

			if (ev.type === 'init') {
				pTotal = ev.total
			} else if (ev.type === 'start') {
				const product     = PRODUCTS.find(p => p.id === ev.productId)
				const marketplace = MARKETPLACES.find(m => m.id === ev.marketplace)
				const k           = key(ev.productId, ev.marketplace)
				statuses          = { ...statuses, [k]: 'running' }
				if (product && marketplace) {
					log = [...log, { key: k, label: `${product.name} · ${marketplace.label}`, status: 'running' }]
					// Auto-scroll log to bottom
					setTimeout(() => logEl?.scrollTo({ top: logEl.scrollHeight, behavior: 'smooth' }), 30)
				}
			} else if (ev.type === 'done') {
				const k  = key(ev.productId, ev.marketplace)
				statuses = { ...statuses, [k]: 'done' }
				pDone    = ev.done
				log      = log.map(l => l.key === k ? { ...l, status: 'done' } : l)
			} else if (ev.type === 'error') {
				const k  = key(ev.productId, ev.marketplace)
				statuses = { ...statuses, [k]: 'error' }
				log      = log.map(l => l.key === k ? { ...l, status: 'error' } : l)
			} else if (ev.type === 'complete') {
				pDone   = ev.done
				running = false
				es?.close()
			}
		}

		es.onerror = () => {
			running = false
			es?.close()
		}
	}

	// Products grouped by brand (stable, derived once)
	const brands = ['MIAMIO', 'Tortillada', 'Calmado'] as const
	const byBrand = Object.fromEntries(
		brands.map(b => [b, PRODUCTS.filter(p => p.brand === b)])
	)
</script>

<svelte:head>
	<title>Listing Optimizer — Dispatch Demo</title>
</svelte:head>

<div class="cat-page">

	<!-- Header -->
	<div class="cat-header">
		<div>
			<h1>Listing Optimizer</h1>
			<p class="cat-subtitle">
				AI generates product descriptions for your entire catalog across all platforms.
				{PRODUCTS.length} products · {MARKETPLACES.length} platforms · {PRODUCTS.length * MARKETPLACES.length} listings
			</p>
		</div>
		<button
			class="btn-run"
			class:btn-run-active={running}
			onclick={startPipeline}
			disabled={running}
		>
			{#if running}
				<span class="run-spinner"></span> Generating…
			{:else}
				▶ Generate All
			{/if}
		</button>
	</div>

	<!-- Progress panel -->
	{#if running || log.length > 0}
		<div class="pipeline-panel">
			<div class="pipeline-top">
				<span class="pipeline-title">
					{#if running}
						<span class="pipeline-spinner"></span> Generating…
					{:else}
						✓ Done
					{/if}
				</span>
				<span class="pipeline-count">{pDone} / {pTotal}</span>
			</div>
			<div class="pipeline-bar-track">
				<div class="pipeline-bar-fill" style="width: {pct}%"></div>
			</div>
			<div class="pipeline-log" bind:this={logEl}>
				{#each log as entry (entry.key)}
					<div class="log-entry log-entry-{entry.status}">
						<span class="log-icon">
							{#if entry.status === 'running'}⟳
							{:else if entry.status === 'done'}✓
							{:else if entry.status === 'error'}✗
							{/if}
						</span>
						<span class="log-label">{entry.label}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Catalog -->
	{#each brands as brand (brand)}
		<div class="brand-section">
			<div class="brand-heading">
				<span class="brand-pill" style="background: {BRAND_COLOR[brand]}">{brand}</span>
				<span class="brand-count">{byBrand[brand].length} products</span>
			</div>

			<div class="cat-grid">
				{#each byBrand[brand] as product (product.id)}
					{@const count = generatedCount(product.id)}
					{@const complete = allGenerated(product.id)}
					<div class="cat-card" class:cat-card-complete={complete}>
						<div class="cat-card-name">{product.name}</div>

						<div class="cat-card-platforms">
							{#each MARKETPLACES as m (m.id)}
								{@const st = getStatus(product.id, m.id)}
								<div class="platform-row platform-row-{st}">
									<span class="platform-icon">
										{#if st === 'idle'}○
										{:else if st === 'running'}<span class="platform-spin">⟳</span>
										{:else if st === 'done'}✓
										{:else if st === 'error'}✗
										{/if}
									</span>
									<span class="platform-label">{m.label}</span>
								</div>
							{/each}
						</div>

						<div class="cat-card-footer">
							{#if count === 0}
								<span class="cat-card-status-none">No listings yet</span>
							{:else}
								<span class="cat-card-status-count">{count} / {MARKETPLACES.length}</span>
								<a href="/listing/{product.id}" class="cat-card-link">View →</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/each}

</div>
