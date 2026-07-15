import { env } from '$env/dynamic/private'

const MODEL   = 'gemini-3.1-flash-lite'
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`

// ── Mock mode ─────────────────────────────────────────────────────────────────
// Set GEMINI_MOCK=true in .env to run the pipeline without real API calls.
// Useful when the free-tier daily quota is exhausted. Returns realistic-looking
// generated content and simulates AI latency so the SSE progress UX is visible.

function mockListing(input: ListingInput): ListingOutput {
  const isDE = input.marketplace !== 'amazon-us'
  const name = input.productName

  if (isDE) {
    return {
      title: `${input.brand} ${name} – Premium Qualität für anspruchsvolle Haushalte`,
      bullets: [
        `Hochwertige Materialien: Jedes Stück aus ${input.brand}s Kollektion wird aus erstklassigen Rohstoffen gefertigt und garantiert langanhaltende Haltbarkeit`,
        `Zeitloses Design: Das moderne, elegante Erscheinungsbild passt zu jedem Einrichtungsstil – von klassisch bis zeitgenössisch`,
        `Spülmaschinenfest & pflegeleicht: Alle Teile sind für die Reinigung im Geschirrspüler geeignet und bleiben auch nach vielen Waschgängen formschön`,
        `Praktische Größen: Sorgfältig abgestimmte Abmessungen für den täglichen Einsatz – ideal für Familie, Gäste und besondere Anlässe`,
        `Zufriedenheitsgarantie: ${input.brand} steht für verlässliche Qualität – bei Fragen steht unser Kundenservice jederzeit zur Verfügung`,
      ],
      description: `Entdecken Sie das ${name} von ${input.brand} – eine perfekte Kombination aus Ästhetik und Funktionalität für Ihren Alltag. Dieses Produkt wurde entwickelt, um höchsten Ansprüchen gerecht zu werden und gleichzeitig die Freude am täglichen Gebrauch zu steigern.\n\nDie sorgfältige Verarbeitung und die Verwendung hochwertiger Materialien machen dieses Set zu einem zuverlässigen Begleiter. Ob beim Familienfrühstück, beim Kaffee mit Freunden oder beim festlichen Dinner – dieses Produkt überzeugt in jeder Situation.\n\nBestellen Sie noch heute und erleben Sie den Unterschied, den echte Qualität macht. ${input.brand} – für Menschen, die das Beste im Alltag schätzen.`,
      keywords: [
        'premium qualität', 'spülmaschinenfest', 'zeitloses design', 'geschenkidee',
        'küchen accessoires', 'tischkultur', 'haushalt', 'esszimmer',
        `${input.brand.toLowerCase()} set`, 'hochwertig', 'elegant', 'langlebig',
      ],
    }
  } else {
    return {
      title: `${input.brand} ${name} – Premium Quality for Every Home`,
      bullets: [
        `Superior Materials: Crafted from high-quality components that ensure long-lasting durability and maintain their appearance through years of daily use`,
        `Timeless Aesthetic: The elegant, versatile design complements any kitchen or dining style from modern minimalist to classic traditional`,
        `Easy Care: Dishwasher-safe construction means effortless cleanup after every meal, retaining shape and color wash after wash`,
        `Perfect Sizing: Thoughtfully dimensioned for everyday use — ideal for family meals, entertaining guests, or special occasions`,
        `${input.brand} Guarantee: We stand behind every product we sell. Our customer support team is here to help if anything isn't perfect`,
      ],
      description: `Meet the ${name} by ${input.brand} — where thoughtful design meets everyday functionality. Each piece in this collection has been carefully developed to elevate your daily rituals while delivering the reliability you need.\n\nMade from premium materials and finished to the highest standards, this product strikes the perfect balance between style and practicality. Whether you're hosting a dinner party, enjoying a quiet morning coffee, or setting the table for a family meal, ${input.brand} delivers an experience that feels effortless and looks beautiful.\n\nJoin thousands of satisfied customers who've made ${input.brand} a staple in their homes. Order today and discover the difference that genuine quality makes.`,
      keywords: [
        'premium quality', 'dishwasher safe', 'elegant design', 'gift idea',
        'kitchen accessories', 'tableware', 'dining', `${input.brand.toLowerCase()} set`,
        'durable', 'home essentials', 'modern kitchen', 'entertaining',
      ],
    }
  }
}

export interface ListingInput {
  brand:       string
  productName: string
  features:    string
  marketplace: 'amazon-de' | 'amazon-us' | 'otto-de'
}

export interface ListingOutput {
  title:       string
  bullets:     string[]
  description: string
  keywords:    string[]
}

const MARKETPLACE_LABEL: Record<string, string> = {
  'amazon-de': 'Amazon Deutschland',
  'amazon-us': 'Amazon USA',
  'otto-de':   'Otto.de',
}

const MARKETPLACE_LANG: Record<string, string> = {
  'amazon-de': 'German',
  'amazon-us': 'English',
  'otto-de':   'German',
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

export async function generateListing(input: ListingInput): Promise<ListingOutput> {
  if (env.GEMINI_MOCK === 'true') {
    // Simulate AI generation latency so the pipeline progress UX is visible
    await sleep(600 + Math.random() * 800)
    return mockListing(input)
  }

  const key = env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY is not set')

  const lang        = MARKETPLACE_LANG[input.marketplace]
  const marketplace = MARKETPLACE_LABEL[input.marketplace]

  const prompt = `You are an expert e-commerce content writer specializing in marketplace listings.
Create an optimized product listing for ${marketplace} in ${lang}.

Brand: ${input.brand}
Product: ${input.productName}
Key features and notes from seller: ${input.features}

Return ONLY valid JSON with this exact shape:
{
  "title": "...",
  "bullets": ["...", "...", "...", "...", "..."],
  "description": "...",
  "keywords": ["...", "...", ...]
}

Rules:
- title: max 200 characters, keyword-rich, includes brand name, main product type, key benefit — no ALL CAPS spam
- bullets: exactly 5 items, each starts with a capital letter, one clear benefit or feature per bullet, 100–200 chars each
- description: 2–3 paragraphs, natural and readable, SEO-friendly, 150–250 words total
- keywords: 10–15 backend search terms the title doesn't already contain, no duplicates`

  // Retry up to 3 times on 429 (free-tier RPM quota), with increasing delays
  const RETRY_DELAYS = [15_000, 30_000, 60_000]
  let res!: Response
  for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
    res = await fetch(`${API_URL}?key=${key}`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents:         [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    })
    if (res.status !== 429 || attempt === RETRY_DELAYS.length) break
    const wait = RETRY_DELAYS[attempt]
    console.warn(`[gemini] 429 rate limit — retrying in ${wait / 1000}s (attempt ${attempt + 1}/${RETRY_DELAYS.length})`)
    await sleep(wait)
  }

  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 300)}`)
  }

  const data = await res.json()

  // Thinking models (gemini-3.*) may return multiple parts: a "thought" part
  // with thoughtSignature and possibly some preamble text, followed by the
  // actual response. We scan ALL parts and take the first one that contains
  // a parseable JSON object, rather than assuming parts[0] is the response.
  const parts: Array<{ text?: string }> = data.candidates?.[0]?.content?.parts ?? []

  for (const part of parts) {
    if (typeof part.text !== 'string' || !part.text.trim()) continue

    // Find the outermost JSON object boundaries
    const start = part.text.indexOf('{')
    const end   = part.text.lastIndexOf('}')
    if (start === -1 || end === -1) continue

    try {
      const extracted = part.text.slice(start, end + 1)

      // Fix literal newlines inside JSON string values — some model versions
      // emit bare \n/\r inside strings instead of the escaped sequences.
      let inStr = false, escaped = false, fixed = ''
      for (const ch of extracted) {
        if (escaped)              { fixed += ch; escaped = false; continue }
        if (ch === '\\')          { fixed += ch; escaped = true;  continue }
        if (ch === '"')           { inStr = !inStr; fixed += ch;  continue }
        if (inStr && ch === '\n') { fixed += '\\n'; continue }
        if (inStr && ch === '\r') { fixed += '\\r'; continue }
        fixed += ch
      }

      return JSON.parse(fixed) as ListingOutput
    } catch {
      // This part's text wasn't valid JSON — try the next part
    }
  }

  throw new Error('No valid JSON found in Gemini response')
}
