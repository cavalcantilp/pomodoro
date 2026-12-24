interface Theme {
  label: string
  bg: string
  /** Halo derrière la tomate, reflété par sa peau. */
  glow: string
  /** Fond complet, quand le simple halo ne suffit pas. */
  backdrop?: string
}

const theme = (value: Theme) => value

/** Du noir en haut vers la couleur en bas, sans jamais devenir clair. */
const rising = (color: string) =>
  `linear-gradient(to top, ${color} 0%, color-mix(in oklab, ${color} 56%, #000) 22%, color-mix(in oklab, ${color} 22%, #000) 46%, #000 74%)`

/** Tous les thèmes sont sombres et doux : une pièce à la lampe, le soir. */
export const THEMES = {
  nuit: theme({ label: 'Nuit', bg: '#111a26', glow: '#33485f' }),
  figue: theme({ label: 'Figue', bg: '#1c1420', glow: '#51405a' }),
  sauge: theme({ label: 'Sauge', bg: '#121b17', glow: '#3b5247' }),
  cacao: theme({ label: 'Cacao', bg: '#1d1613', glow: '#57453b' }),
  noir: theme({ label: 'Noir', bg: '#000000', glow: '#1f2022' }),

  braise: theme({ label: 'Braise', bg: '#000000', glow: '#3a1113', backdrop: rising('#560e13') }),
  minuit: theme({ label: 'Minuit', bg: '#000000', glow: '#16263a', backdrop: rising('#162f4f') }),
  foret: theme({ label: 'Forêt', bg: '#000000', glow: '#16301f', backdrop: rising('#174029') }),
  ambre: theme({ label: 'Ambre', bg: '#000000', glow: '#38230f', backdrop: rising('#5a350f') }),
  soir: theme({
    label: 'Soir',
    bg: '#0a0714',
    glow: '#38203c',
    backdrop: 'linear-gradient(to top, #63281d 0%, #451d30 26%, #20122f 56%, #0a0714 88%)',
  }),
}

export type ThemeId = keyof typeof THEMES

export const DEFAULT_THEME: ThemeId = 'braise'

export function isTheme(value: unknown): value is ThemeId {
  return typeof value === 'string' && value in THEMES
}

/** Couleur du halo en lumière linéaire : la tomate reflète la teinte de la pièce. */
export function ambientOf(theme: ThemeId): [number, number, number] {
  const hex = THEMES[theme].glow
  const channel = (at: number) => Math.pow(parseInt(hex.slice(at, at + 2), 16) / 255, 2.2)
  return [channel(1), channel(3), channel(5)]
}
