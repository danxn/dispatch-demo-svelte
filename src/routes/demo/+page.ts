// Same reasoning as technician/+page.ts — no SEO value, no server snapshot
// worth rendering. This page's data arrives entirely from the SSE stream
// after mount (see +page.svelte).
export const ssr = false
