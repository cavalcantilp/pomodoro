const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const SettingsIcon = () => (
  <svg {...base}>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="3" />
    <circle cx="8" cy="17" r="3" />
  </svg>
)
export const CloseIcon = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
export const MinusIcon = () => (
  <svg {...base}>
    <path d="M6 12h12" />
  </svg>
)
export const PlusIcon = () => (
  <svg {...base}>
    <path d="M6 12h12M12 6v12" />
  </svg>
)
