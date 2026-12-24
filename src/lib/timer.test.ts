import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dayKey } from './date.ts'
import { clampSetting, DEFAULT_SETTINGS } from './settings.ts'
import { choose, EMPTY_SESSION, fliesAround, formatClock, nextMode, pause, remainingMs, resume, ripeness, rottenness, settle, start, stop, type Session } from './timer.ts'

const S = DEFAULT_SETTINGS
const T0 = new Date(2026, 11, 24, 9, 0).getTime()
const MIN = 60_000
const finish = (s: Session, at: number) => settle(start(s, S, at, 'focus'), at + S.focusMin * MIN)

test('la tomate part verte, est à moitié mûre à mi-temps et rouge à la fin', () => {
  const s = start(EMPTY_SESSION, S, T0)
  assert.equal(ripeness(s, T0), 0)
  assert.equal(ripeness(s, T0 + 12.5 * MIN), 0.5)
  assert.equal(ripeness(settle(s, T0 + 25 * MIN), T0 + 25 * MIN), 1)
})

test('la pause fige le temps et la couleur', () => {
  const p = pause(start(EMPTY_SESSION, S, T0), T0 + 10 * MIN)
  assert.equal(remainingMs(p, S, T0 + 60 * MIN), 15 * MIN)
  assert.equal(ripeness(p, T0 + 60 * MIN), 0.4)
  const r = resume(p, T0 + 60 * MIN)
  assert.equal(remainingMs(r, S, T0 + 61 * MIN), 14 * MIN)
})

test('une tomate finie est récoltée une seule fois, au jour de sa fin', () => {
  const s = start(EMPTY_SESSION, S, T0)
  assert.equal(settle(s, T0 + 24 * MIN), s)
  const done = settle(s, T0 + 3 * 60 * MIN)
  assert.equal(settle(done, T0 + 4 * 60 * MIN), done)
  assert.deepEqual(done.harvest, { [dayKey(T0)]: 1 })
})

test('repos long après quatre tomates, puis le cycle repart à zéro', () => {
  let s: Session = EMPTY_SESSION
  for (let i = 0; i < 4; i++) {
    s = finish(s, T0 + i * 40 * MIN)
    assert.equal(nextMode(s, S), i === 3 ? 'long' : 'short')
  }
  s = settle(start(s, S, T0 + 170 * MIN, 'long'), T0 + 200 * MIN)
  assert.equal(s.cycle, 0)
  assert.equal(nextMode(s, S), 'focus')
  assert.equal(s.harvest[dayKey(T0)], 4)
})

test('le cycle de la veille est oublié', () => {
  const s = finish(finish(EMPTY_SESSION, T0), T0 + 24 * 60 * MIN)
  assert.equal(s.cycle, 1)
})

test('un repos ne compte pas comme une tomate, et arrêter ne récolte rien', () => {
  const rest = settle(start(EMPTY_SESSION, S, T0, 'short'), T0 + 10 * MIN)
  assert.deepEqual(rest.harvest, {})
  assert.deepEqual(stop(start(EMPTY_SESSION, S, T0)).harvest, {})
  assert.equal(choose(EMPTY_SESSION, 'long').status, 'idle')
})

test('changer les durées ne modifie pas le minuteur déjà lancé', () => {
  const s = start(EMPTY_SESSION, S, T0)
  assert.equal(remainingMs(s, { ...S, focusMin: 50 }, T0), 25 * MIN)
  assert.equal(remainingMs(EMPTY_SESSION, { ...S, focusMin: 50 }, T0), 50 * MIN)
})

test('affichage et bornes', () => {
  assert.deepEqual(formatClock(25 * MIN), ['25', '00'])
  assert.deepEqual(formatClock(59_001), ['01', '00'])
  assert.deepEqual(formatClock(120 * MIN), ['120', '00'])
  assert.equal(clampSetting('focusMin', 500), 120)
  assert.equal(clampSetting('shortMin', Number.NaN), 5)
})

test('oubliée, la tomate pourrit lentement ; les mouches arrivent à trois minutes', () => {
  const end = T0 + 25 * MIN
  const running = start(EMPTY_SESSION, S, T0)
  assert.equal(rottenness(running, end), 0)
  const done = settle(running, end)
  assert.equal(rottenness(done, end + 5_000), 0)
  assert.ok(rottenness(done, end + MIN) > 0 && rottenness(done, end + MIN) < 0.25)
  assert.equal(fliesAround(done, end + 3 * MIN - 1), 0)
  assert.equal(fliesAround(done, end + 3 * MIN), 1)
  assert.equal(fliesAround(done, end + 60 * MIN), 5)
  assert.equal(rottenness(done, end + 60 * MIN), 1)
  // La moindre action rend une tomate fraîche.
  assert.equal(rottenness(choose(done, 'focus'), end + 60 * MIN), 0)
  assert.equal(fliesAround(start(done, S, end + 60 * MIN, 'short'), end + 60 * MIN), 0)
})
