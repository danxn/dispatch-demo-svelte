<script lang="ts">
	import { onMount } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { CITIES } from '$lib/cities';
	import type { ProblemType } from '$lib/orderTypes';
	import type { MapPing } from '$lib/simTypes';

	const CATEGORY_VAR: Record<ProblemType, string> = {
		leak: 'var(--cat-1)',
		no_heat: 'var(--cat-2)',
		moving: 'var(--cat-3)',
		other: 'var(--cat-4)'
	};

	// Free, keyless dark vector basemap — real OSM-derived tiles over the wire,
	// not an illustration standing in for one.
	const STYLE_URL = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

	let { pings, active, activityByCity }: {
		pings: MapPing[];
		active: boolean;
		activityByCity: Map<string, number>;
	} = $props();

	let containerEl: HTMLDivElement;
	let map: maplibregl.Map | null = null;
	const cityDots = new Map<string, HTMLElement>();
	const pingMarkers = new Map<string, maplibregl.Marker>();

	function cityDotEl(name: string): HTMLDivElement {
		const el = document.createElement('div');
		el.className = 'live-city-marker';
		el.innerHTML = `<span class="live-city-dot"></span><span class="live-city-label">${name}</span>`;
		return el;
	}

	onMount(() => {
		const m = new maplibregl.Map({
			container: containerEl,
			style: STYLE_URL,
			center: [-96, 58],
			zoom: 2.6,
			attributionControl: { compact: true }
		});
		m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
		map = m;

		m.on('load', () => {
			const bounds = new maplibregl.LngLatBounds();
			for (const c of CITIES) bounds.extend([c.lng, c.lat]);
			// Extra right/bottom padding — city labels render to the right of
			// their marker (anchor: 'left'), so the bounding box alone clips them.
			m.fitBounds(bounds, { padding: { top: 40, left: 40, right: 110, bottom: 60 }, duration: 0 });

			for (const c of CITIES) {
				const el = cityDotEl(c.name);
				cityDots.set(c.name, el);
				new maplibregl.Marker({ element: el, anchor: 'left' }).setLngLat([c.lng, c.lat]).addTo(m);
			}
		});

		const resizeObserver = new ResizeObserver(() => m.resize());
		resizeObserver.observe(containerEl);

		return () => {
			resizeObserver.disconnect();
			m.remove();
			map = null;
			cityDots.clear();
		};
	});

	// Scale/glow each city dot by recent activity — imperative DOM update
	// since markers live outside Svelte's tree once mounted onto the map.
	$effect(() => {
		const maxActivity = Math.max(1, ...Array.from(activityByCity.values()));
		for (const [name, el] of cityDots) {
			const count = activityByCity.get(name) ?? 0;
			const dot = el.querySelector<HTMLElement>('.live-city-dot');
			if (!dot) continue;
			const scale = 1 + (count / maxActivity) * 1.6;
			dot.style.transform = `scale(${scale})`;
			dot.classList.toggle('live-city-dot-hot', count > 0);
		}
	});

	// Sync transient ping markers to the `pings` prop (added/removed by the
	// parent page on a timer) rather than owning their lifecycle here.
	$effect(() => {
		if (!map) return;
		const liveKeys = new Set(pings.map((p) => p.key));

		for (const [key, marker] of pingMarkers) {
			if (!liveKeys.has(key)) {
				marker.remove();
				pingMarkers.delete(key);
			}
		}
		for (const p of pings) {
			if (pingMarkers.has(p.key)) continue;
			const city = CITIES.find((c) => c.name === p.city);
			if (!city) continue;
			const wrap = document.createElement('div');
			wrap.className = 'live-ping-wrap';
			const ring = document.createElement('div');
			ring.className = 'live-ping';
			ring.style.setProperty('--ping-color', CATEGORY_VAR[p.problemType]);
			wrap.appendChild(ring);
			const marker = new maplibregl.Marker({ element: wrap }).setLngLat([city.lng, city.lat]).addTo(map);
			pingMarkers.set(p.key, marker);
		}
	});
</script>

<div class={`live-map${active ? ' live-map-active' : ''}`}>
	<div bind:this={containerEl} class="live-map-canvas"></div>
	{#if active}
		<div class="live-map-badge">STORM ACTIVE</div>
	{/if}
</div>
