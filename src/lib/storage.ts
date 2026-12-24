const PREFIX = 'tomate.'

/**
 * Lecture tolérante : une clé absente, un JSON corrompu ou un localStorage
 * indisponible (navigation privée) retombent sur la valeur par défaut. Les champs
 * ajoutés par une version plus récente prennent leur valeur par défaut.
 */
export function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return fallback
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) }
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Quota dépassé ou stockage refusé : l'application reste utilisable en mémoire.
  }
}

export const STORAGE_KEYS = { settings: 'settings', session: 'session' } as const
