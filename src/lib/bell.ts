let ctx: AudioContext | null = null

/** À appeler dans un geste (appui sur « Démarrer ») : les navigateurs refusent le son sinon. */
export function wakeBell(): void {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  } catch {
    // Pas de son disponible : la vibration et l'écran suffisent.
  }
}

/** Trois coups de clochette de minuteur de cuisine. */
export function ringBell(): void {
  wakeBell()
  if (!ctx) return
  const partials: [ratio: number, gain: number, decay: number][] = [
    [1, 0.5, 1.9],
    [2.01, 0.28, 1.3],
    [2.76, 0.22, 0.8],
    [5.4, 0.12, 0.35],
  ]
  for (let hit = 0; hit < 3; hit++) {
    const at = ctx.currentTime + 0.05 + hit * 0.62
    for (const [ratio, gain, decay] of partials) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.frequency.value = 1046.5 * ratio
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(gain * 0.35, at + 0.004)
      env.gain.exponentialRampToValueAtTime(0.0001, at + decay)
      osc.connect(env).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + decay)
    }
  }
}
