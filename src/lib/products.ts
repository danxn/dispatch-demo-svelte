export interface Product {
  id:       string
  brand:    'MIAMIO' | 'Tortillada' | 'Calmado'
  name:     string
  features: string
}

export const PRODUCTS: Product[] = [
  {
    id:       'miamio-schuessel-4er',
    brand:    'MIAMIO',
    name:     'Mediterrane Keramikschüssel-Set 4-teilig',
    features: 'Handgefertigte Keramik, 4 Schüsseln (Ø 16/20/24/28 cm), ofenfest bis 220 °C, blei- und cadmiumfrei, spülmaschinenfest, stapelbar, mediterran Design, für Salat / Obst / Pasta',
  },
  {
    id:       'miamio-cappuccino-6er',
    brand:    'MIAMIO',
    name:     'Cappuccino Tassen Set 6-teilig mit Untertassen',
    features: '6 Tassen à 250 ml aus Steinzeug + 6 Untertassen, spülmaschinen- und mikrowellengeeignet, modernes Design, als Geschenk verpackbar',
  },
  {
    id:       'miamio-dinner-16er',
    brand:    'MIAMIO',
    name:     'Porzellan Geschirr-Set 16-teilig für 4 Personen',
    features: '16 Teile: große Teller (Ø 27 cm), kleine Teller (Ø 20 cm), tiefe Teller (Ø 21 cm), Dessertteller; Hartporzellan, spülmaschinen- und mikrowellengeeignet, kratzfest, weiß, zeitloses Design',
  },
  {
    id:       'miamio-teeservice-7er',
    brand:    'MIAMIO',
    name:     'Keramik Teeservice 7-teilig',
    features: 'Teekanne 1,2 L + 6 Teetassen à 180 ml, handgefertigt, Edelstahl-Sieb, mediterrane Blumenmuster, spülmaschinenfest, Geschenkverpackung',
  },
  {
    id:       'tort-presse-gusseisen',
    brand:    'Tortillada',
    name:     'Gusseisen Tortillapresse 20 cm',
    features: 'Professionelle Presse aus massivem Gusseisen, Ø 20 cm, für gleichmäßig dünne Tortillas / Tacos / Empanadas, einfach zu bedienen, sehr robust und langlebig',
  },
  {
    id:       'tort-maismehl-blau',
    brand:    'Tortillada',
    name:     'Blaues Maismehl für Tortillas 1 kg (Masa Harina)',
    features: 'Authentisches Masa Harina aus blauem Mais, 1 kg, aus Mexiko, non-GMO, glutenfrei, für Tortillas / Tamales / Pupusas, intensiv nussiger Geschmack',
  },
  {
    id:       'tort-starter-kit',
    brand:    'Tortillada',
    name:     'Tortilla Starter-Kit: Presse + Maismehl + Rezeptkarte',
    features: 'Gusseisen-Presse 20 cm + 1 kg blaues Maismehl + Rezeptkarte mit 5 traditionellen Rezepten, Geschenkverpackung, ideal für Kochbegeisterte und Anfänger',
  },
  {
    id:       'calm-bauklotze-50',
    brand:    'Calmado',
    name:     'Holzbausteine Set 50-teilig aus FSC-Holz',
    features: '50 Bausteine in 9 Formen, natürliche Farben, FSC-zertifiziertes Buchenholz, CE-zertifiziert, splitterfrei, ab 18 Monaten, inkl. Baumwollbeutel, fördert Kreativität und Feinmotorik',
  },
  {
    id:       'calm-puzzle-tiere',
    brand:    'Calmado',
    name:     'Montessori Holzpuzzle Tiere der Welt 48-teilig',
    features: '48 Holzteile mit Welttieren, FSC-Buchenholz, wasserbasierte Farben, große Griffe für Kleinkinder, ab 2 Jahren, mit Aufbewahrungsrahmen, fördert Konzentration',
  },
  {
    id:       'calm-eisenbahn-30er',
    brand:    'Calmado',
    name:     'Holzeisenbahn Starter-Set 30-teilig',
    features: '2 Züge + 20 Schienenteile (BRIO-kompatibel) + 4 Gebäude (Bahnhof, Tunnel, Brücke, Baum), FSC-Holz, CE-zertifiziert, ab 3 Jahren, giftfreie Farben',
  },
]

export const MARKETPLACES = [
  { id: 'amazon-de', label: 'Amazon DE', lang: 'German'  },
  { id: 'amazon-us', label: 'Amazon US', lang: 'English' },
  { id: 'otto-de',   label: 'Otto.de',   lang: 'German'  },
] as const

export type MarketplaceId = (typeof MARKETPLACES)[number]['id']

export const BRAND_COLOR: Record<Product['brand'], string> = {
  MIAMIO:     '#2563eb',
  Tortillada: '#d97706',
  Calmado:    '#16a34a',
}
