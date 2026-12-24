import type { Mode } from '../timer.ts'
import { FRAG, SEPALS, VERT } from './shaders.ts'

/** Une variété par type de minuteur : grosse tomate côtelée, tomate cerise, olivette. */
interface Variety {
  /** hauteur, creux du sommet, profondeur des côtes, nombre de côtes */
  shape: [number, number, number, number]
  /** longueur des sépales, largeur, longueur de tige, courbure de tige */
  plant: [number, number, number, number]
  scale: number
}

const VARIETIES: Record<Mode, Variety> = {
  focus: { shape: [0.83, 0.25, 0.2, 7], plant: [0.86, 0.15, 0.42, 0.16], scale: 1 },
  short: { shape: [0.97, 0.09, 0.0, 7], plant: [0.98, 0.13, 0.62, 0.3], scale: 0.74 },
  long: { shape: [1.36, 0.12, 0.045, 7], plant: [0.8, 0.14, 0.42, -0.2], scale: 0.76 },
}

export interface Frame {
  mode: Mode
  /** 0 = verte, 1 = rouge. */
  ripe: number
  /** 0 = saine, 1 = pourrie. */
  rot: number
  /** Nombre de mouches qui tournent autour. */
  flies: number
  /** Vitesse de rotation visée, en radians par seconde. */
  spin: number
  /** Zone de l'écran où poser la tomate (pixels CSS, relatifs au canvas). */
  box: { x: number; y: number; width: number; height: number }
  /** Teinte de la pièce, en lumière linéaire. */
  sky: readonly [number, number, number]
}

export interface TomatoRenderer {
  /** Fait tourner la tomate à la main (radians). */
  turn: (angle: number) => void
  /** Laisse la tomate filer après un geste (radians par seconde). */
  fling: (speed: number) => void
  destroy: () => void
}

const TAU = Math.PI * 2
const MAX_FLIES = 5

/** Trajectoire nerveuse d'une mouche : une orbite, des écarts et des sur-place. */
function flyAt(i: number, t: number, spread: number): [number, number, number] {
  const seed = i * 2.4 + 1
  const way = i % 2 ? -1 : 1
  const time = t * (0.9 + 0.13 * i)
  const around = way * (time * 1.25 + 0.55 * Math.sin(time * 1.9 + seed)) + seed * 2.1
  const radius = (1.1 + 0.13 * Math.sin(time * 1.3 + seed * 3) + 0.05 * Math.sin(time * 6.1 + seed)) * spread
  const height =
    0.22 + 0.17 * i * 0.6 + 0.24 * Math.sin(time * 1.1 + seed * 5) + 0.07 * Math.sin(time * 5.3 + seed * 2) + 0.03 * Math.sin(time * 13 + seed)
  return [Math.cos(around) * radius, height, Math.sin(around) * radius]
}

function grid(cols: number, rows: number, v0: number, v1: number, pieces: number) {
  const verts: number[] = []
  const index: number[] = []
  for (let piece = 0; piece < pieces; piece++) {
    const start = verts.length / 3
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) verts.push(i / cols, v0 + ((v1 - v0) * j) / rows, piece)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        const a = start + i * (rows + 1) + j
        const b = a + rows + 1
        index.push(a, b, a + 1, b, b + 1, a + 1)
      }
  }
  return { verts: new Float32Array(verts), index: new Uint32Array(index) }
}

function build(gl: WebGL2RenderingContext) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader')
    return shader
  }
  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG))
  gl.bindAttribLocation(program, 0, 'aUv')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) ?? 'programme')

  const mesh = ({ verts, index }: ReturnType<typeof grid>) => {
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
    return { vao, count: index.length }
  }
  const names = ['uShape', 'uPlant', 'uPart', 'uViewProj', 'uModel', 'uOffset', 'uScale', 'uFloor', 'uEye', 'uRipe', 'uRot', 'uWing', 'uFade', 'uSky'] as const
  const loc = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<
    (typeof names)[number],
    WebGLUniformLocation | null
  >
  return {
    program,
    loc,
    body: mesh(grid(120, 180, 0, 1, 1)),
    sepals: mesh(grid(26, 8, -1, 1, SEPALS)),
    stem: mesh(grid(36, 30, 0, 1, 1)),
    floor: mesh(grid(1, 1, 0, 1, 1)),
    fly: mesh(grid(10, 14, 0, 1, 4)),
  }
}

/**
 * Caméra légèrement au-dessus de la tomate. La projection est décalée pour que
 * l'origine tombe au centre de `box`, sans déformer la perspective.
 */
function camera(width: number, height: number, box: Frame['box']) {
  const size = Math.min(box.width, box.height)
  const dist = 9
  const tiltDown = 0.36
  const eye = [0, Math.sin(tiltDown) * dist, Math.cos(tiltDown) * dist]
  const [s, c] = [Math.sin(tiltDown), Math.cos(tiltDown)]
  // 2,75 unités de haut remplissent la zone.
  const f = (size / height) * 2 * (dist / 2.75)
  const fx = (f * height) / width
  const cx = ((box.x + box.width / 2) / width) * 2 - 1
  const cy = 1 - ((box.y + box.height / 2) / height) * 2
  const near = 2
  const far = 30
  const a = -(far + near) / (far - near)
  const b = (-2 * far * near) / (far - near)
  // vue : x' = x ; y' = c·y − s·z ; z' = s·y + c·z − dist
  const row = (x: number, y: number, z: number, w: number) => [x, y, z, w]
  const vx = row(1, 0, 0, 0)
  const vy = row(0, c, -s, 0)
  const vz = row(0, s, c, -dist)
  const X = vx.map((v, i) => fx * v - cx * vz[i])
  const Y = vy.map((v, i) => f * v - cy * vz[i])
  const Z = vz.map((v, i) => a * v + (i === 3 ? b : 0))
  const W = vz.map((v) => -v)
  const m = new Float32Array(16)
  for (let i = 0; i < 4; i++) m.set([X[i], Y[i], Z[i], W[i]], i * 4)
  return { viewProj: m, eye }
}

export function createTomato(canvas: HTMLCanvasElement, read: () => Frame): TomatoRenderer | null {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' })
  if (!context) return null
  const gl: WebGL2RenderingContext = context
  let kit = build(gl)

  const first = read()
  let shown = first.mode
  let shape = [...VARIETIES[shown].shape]
  let plant = [...VARIETIES[shown].plant]
  let scale = VARIETIES[shown].scale
  let ripe = first.ripe
  let rot = first.rot
  /** Présence de chaque mouche, de 0 (absente) à 1 (en vol). */
  const flies = Array.from({ length: MAX_FLIES }, () => 0)
  let buzz = 0
  let box = { ...first.box }
  const sky: [number, number, number] = [...first.sky]
  let angle = 0.4
  let speed = first.spin
  let push = 0
  /** 1 = en place ; descend à 0 puis remonte quand une nouvelle tomate prend la place. */
  let grow = 0
  let leaving = false
  let last = 0
  let drawnAt = 0
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf = 0

  function draw(now: number) {
    raf = requestAnimationFrame(draw)
    // 40 images/s suffisent à une rotation lente et ménagent la batterie.
    if (now - drawnAt < 23 && Math.abs(push) < 0.01 && grow === 1 && flies[0] === 0) return
    drawnAt = now
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    const target = read()
    const ease = (rate: number) => 1 - Math.exp(-dt * rate)

    // Changement de variété, ou retour au vert : l'ancienne sort, une neuve pousse.
    if (target.mode !== shown || target.ripe < ripe - 0.25) leaving = true
    if (leaving) {
      grow = Math.max(0, grow - dt / 0.26)
      if (grow === 0) {
        leaving = false
        shown = target.mode
        shape = [...VARIETIES[shown].shape]
        plant = [...VARIETIES[shown].plant]
        scale = VARIETIES[shown].scale
        ripe = target.ripe
        rot = target.rot
        flies.fill(0)
      }
    } else {
      grow = Math.min(1, grow + dt / 0.75)
      ripe += (target.ripe - ripe) * ease(5)
      rot += (target.rot - rot) * ease(2)
      for (let i = 0; i < MAX_FLIES; i++) flies[i] = Math.min(Math.max(flies[i] + (i < target.flies ? dt : -dt) / 1.6, 0), 1)
    }

    buzz += dt * (calm ? 0.35 : 1)
    speed += (target.spin - speed) * ease(2.2)
    push *= Math.exp(-dt * 2.4)
    if (Math.abs(push) < 0.005) push = 0
    angle = (angle + (speed + push) * dt) % TAU
    for (let i = 0; i < 3; i++) sky[i] += (target.sky[i] - sky[i]) * ease(4)
    const k = ease(6)
    box.x += (target.box.x - box.x) * k
    box.y += (target.box.y - box.y) * k
    box.width += (target.box.width - box.width) * k
    box.height += (target.box.height - box.height) * k

    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height || gl.isContextLost()) return
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }

    // Petit rebond quand la tomate arrive.
    const g = grow
    const pop = leaving ? g * g * (3 - 2 * g) : 1 - Math.pow(1 - g, 3) * Math.cos(g * 5.2)
    const size = scale * Math.max(pop, 0.0001)
    const { viewProj, eye } = camera(width, height, box)
    const floor = -0.98
    const bottom = (shape[0] - 0.07) * (1 - 0.24 * rot)

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(kit.program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const [s, c] = [Math.sin(angle), Math.cos(angle)]
    const { loc } = kit
    gl.uniform4fv(loc.uShape, shape)
    gl.uniform4fv(loc.uPlant, plant)
    gl.uniformMatrix4fv(loc.uViewProj, false, viewProj)
    gl.uniformMatrix3fv(loc.uModel, false, [c, 0, -s, 0, 1, 0, s, 0, c])
    gl.uniform3f(loc.uOffset, 0, floor + bottom * size, 0)
    gl.uniform1f(loc.uScale, size)
    gl.uniform1f(loc.uFloor, floor)
    gl.uniform3fv(loc.uEye, eye)
    gl.uniform1f(loc.uRipe, ripe)
    gl.uniform1f(loc.uRot, rot)
    gl.uniform1f(loc.uFade, Math.min(1, g * 3))
    gl.uniform3fv(loc.uSky, sky)

    const part = (id: number, mesh: { vao: WebGLVertexArrayObject | null; count: number }) => {
      gl.uniform1i(loc.uPart, id)
      gl.bindVertexArray(mesh.vao)
      gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_INT, 0)
    }
    gl.disable(gl.DEPTH_TEST)
    part(3, kit.floor)
    gl.enable(gl.DEPTH_TEST)
    part(0, kit.body)
    part(1, kit.sepals)
    part(2, kit.stem)

    for (let i = 0; i < MAX_FLIES; i++) {
      if (flies[i] === 0) continue
      // Elles arrivent du bord de l'écran, et s'enfuient quand on change la tomate.
      const here = flies[i] * flies[i] * (3 - 2 * flies[i]) * (leaving ? g : 1)
      const spread = 1 + (1 - here) * 1.8
      const at = flyAt(i, buzz, spread)
      const next = flyAt(i, buzz + 0.05, spread)
      const ahead = [next[0] - at[0], (next[1] - at[1]) * 0.6, next[2] - at[2]]
      const length = Math.hypot(ahead[0], ahead[1], ahead[2]) || 1
      const [fx, fy, fz] = ahead.map((v) => v / length)
      const flat = Math.hypot(fx, fz) || 1
      const [sx, sz] = [-fz / flat, fx / flat]
      // Repère de la mouche : avant, haut, côté.
      gl.uniformMatrix3fv(loc.uModel, false, [fx, fy, fz, -fy * sz, fx * sz - fz * sx, fy * sx, sx, 0, sz])
      gl.uniform3f(loc.uOffset, at[0], floor + 0.75 + at[1], at[2])
      gl.uniform1f(loc.uScale, 0.068 + 0.006 * (i % 3))
      gl.uniform1f(loc.uFade, Math.min(1, here * 2))
      gl.uniform1f(loc.uWing, 0.35 + 0.75 * Math.sin(now * 0.19 + i * 2))
      part(4, kit.fly)
    }
  }

  const onLost = (event: Event) => event.preventDefault()
  const onRestored = () => {
    kit = build(gl)
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  raf = requestAnimationFrame((now) => {
    last = now
    draw(now)
  })

  return {
    turn: (delta) => {
      angle += delta
      push = 0
    },
    fling: (value) => {
      push = Math.max(-9, Math.min(9, value))
    },
    destroy: () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', onLost)
      canvas.removeEventListener('webglcontextrestored', onRestored)
    },
  }
}
