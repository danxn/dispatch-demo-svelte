<script lang="ts">
	const PRESETS = [
		{ label: 'Calm', rps: 250 },
		{ label: 'Busy', rps: 500 },
		{ label: 'Storm', rps: 750 },
		{ label: 'Max', rps: 1000 }
	];

	let {
		running,
		targetRps,
		onStart,
		onStop,
		onRpsChange,
		onReset
	}: {
		running: boolean;
		targetRps: number;
		onStart: (rps: number) => void;
		onStop: () => void;
		onRpsChange: (rps: number) => void;
		onReset: () => void;
	} = $props();

	// Intentionally seeded once, not tracked with $derived — this slider is
	// locally-controlled (debounce-propagated outward via onRpsChange), the
	// same one-way-initial-value pattern as the original's `useState(targetRps)`.
	// (svelte_state_referenced_locally warning here is expected and harmless.)
	let value = $state(targetRps || 200);
	let debounceHandle: ReturnType<typeof setTimeout> | null = null;

	function setAndPropagate(next: number) {
		value = next;
		if (running) {
			if (debounceHandle) clearTimeout(debounceHandle);
			debounceHandle = setTimeout(() => onRpsChange(next), 120);
		}
	}
</script>

<div class="control-panel">
	<div class="control-row">
		<label for="rps-slider" class="control-label">
			Target load <span class="control-rps-readout">{value.toLocaleString('en-US')} req/s</span>
		</label>
		<input
			id="rps-slider"
			type="range"
			min="0"
			max="1000"
			step="25"
			{value}
			oninput={(e) => setAndPropagate(Number(e.currentTarget.value))}
			class="control-slider"
		/>
	</div>

	<div class="control-presets">
		{#each PRESETS as p (p.label)}
			<button class="preset-btn" onclick={() => setAndPropagate(p.rps)}>
				{p.label} <span class="preset-rps">{p.rps}/s</span>
			</button>
		{/each}
	</div>

	<div class="control-actions">
		{#if !running}
			<button class="btn-start" onclick={() => onStart(value)}>▶ Start storm mode</button>
		{:else}
			<button class="btn-stop" onclick={onStop}>■ Stop</button>
		{/if}
		<button class="btn-reset" onclick={onReset}>Clear simulated orders</button>
	</div>
</div>
