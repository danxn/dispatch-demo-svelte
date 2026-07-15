// Specialty/avatar are derived, not stored — the Technician model only has
// a name. Deterministic hash of the id keeps a given technician's badge and
// avatar color stable across renders/sessions without a schema migration.
const SPECIALTIES = ['Plumbing', 'HVAC', 'Moving', 'General Maintenance'] as const
const AVATAR_COLORS = ['#2d3fae', '#0f8a5f', '#b25a00', '#7a3fa0', '#c0392b', '#1f7a8c'] as const

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

export function technicianSpecialty(index: number): string {
  return SPECIALTIES[index % SPECIALTIES.length]
}

export function technicianColor(id: string): string {
  return AVATAR_COLORS[hashString(id) % AVATAR_COLORS.length]
}

export function technicianInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase()
}
