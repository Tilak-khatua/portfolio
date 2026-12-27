/** Shapes are drawn on a canvas in floor units, then filled with people. */
export type Draw = (g: CanvasRenderingContext2D) => void
type Point = readonly [x: number, z: number]

export const DISPLAY_FONT = "800 200px 'Schibsted Grotesk'"

export function word(g: CanvasRenderingContext2D, text: string, width: number, x = 0, z = 0, maxSize = 9, stretch = 1.15) {
  g.save()
  g.font = DISPLAY_FONT
  if ('letterSpacing' in g) g.letterSpacing = '-6px'
  const measured = g.measureText(text).width
  const scale = Math.min(width / measured, maxSize / 200)
  g.translate(x - measured * scale / 2, z + 72 * scale * stretch)
  g.scale(scale, scale * stretch)
  g.fillText(text, 0, 0)
  g.restore()
  return measured * scale
}

export function disc(g: CanvasRenderingContext2D, x: number, z: number, radius: number, hole = 0) {
  g.beginPath()
  g.arc(x, z, radius, 0, Math.PI * 2)
  if (hole) g.arc(x, z, hole, 0, Math.PI * 2, true)
  g.fill()
}

export function line(g: CanvasRenderingContext2D, width: number, path: Draw) {
  g.lineWidth = width
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  path(g)
  g.stroke()
}

export function strokes(g: CanvasRenderingContext2D, width: number, ...lines: readonly (readonly Point[])[]) {
  line(g, width, p => lines.forEach(points => points.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z))))
}

export function polygon(g: CanvasRenderingContext2D, ...points: readonly Point[]) {
  g.beginPath()
  points.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z))
  g.fill()
}

export function around(count: number, radiusX: number, radiusZ: number, place: (x: number, z: number) => void) {
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2 - Math.PI / 2
    place(Math.cos(angle) * radiusX, Math.sin(angle) * radiusZ)
  }
}

/** A web page seen from above: the cluttered template, or the calm one. */
export const page = (calm: boolean, portrait: boolean): Draw => g => {
  g.scale(portrait ? .72 : 1, portrait ? 1.5 : 1)
  const box = (x: number, z: number, w: number, h: number) => g.fillRect(x, z, w, h)
  if (calm) {
    box(-8.6, -3.3, 6.4, 6.9)
    box(-.6, -2.6, 8, 1.25)
    box(-.6, -.9, 5.4, 1.25)
    box(-.6, 2.9, 3.2, .42)
    return
  }
  box(-9, -3.7, 18, .8)
  for (let i = 0; i < 4; i++) {
    box(-9 + i * 4.65, -2.4, 4.05, 2.3)
    box(-9 + i * 4.65, .35, 4.05, .4)
    box(-9 + i * 4.65, 1.1, 2.6, .4)
  }
  for (let i = 0; i < 6; i++) box(-9 + i * 3.1, 2.2, 2.5, 1.5)
}

export const pawn: Draw = g => {
  disc(g, 0, -2.6, 1.55)
  g.beginPath()
  g.moveTo(-.7, -1.4)
  g.lineTo(.7, -1.4)
  g.quadraticCurveTo(1.15, .9, 1.95, 3)
  g.quadraticCurveTo(2.1, 3.9, 0, 3.95)
  g.quadraticCurveTo(-2.1, 3.9, -1.95, 3)
  g.quadraticCurveTo(-1.15, .9, -.7, -1.4)
  g.fill()
}

export const overlap: Draw = g => {
  for (const [x, z] of [[-2.5, 1.3], [2.5, 1.3], [0, -1.7]]) disc(g, x, z, 3.1, 2.55)
}

export const tick: Draw = g => strokes(g, 1.2, [[-3.2, .2], [-.9, 2.6], [3.6, -2.8]])

export const envelope: Draw = g => {
  g.lineWidth = .8
  g.lineJoin = 'round'
  g.strokeRect(-5.6, -3.4, 11.2, 6.8)
  strokes(g, .8, [[-5.4, -3.2], [0, 1], [5.4, -3.2]])
}

export const paperPlane: Draw = g => {
  polygon(g, [-7, -.4], [7.4, -4], [-1.6, 1.3])
  polygon(g, [-.7, 1.9], [7.4, -3.3], [2.4, 4.2])
  polygon(g, [-2.4, 2], [-1.4, 2.2], [-2.2, 4])
}

export interface Glyph { question: string; options: readonly [string, string]; draw: Draw }

/** Handwriting that could honestly be read either way. */
export const GLYPHS: readonly Glyph[] = [
  {
    question: 'I’m stuck. Is this a 1 or a 7?',
    options: ['1', '7'],
    draw: g => strokes(g, 1.25, [[-1.55, -2.5], [.75, -3.1], [-.05, 3.4]]),
  },
  {
    question: 'And this? 5 or S?',
    options: ['5', 'S'],
    draw: g => line(g, 1.2, p => {
      p.moveTo(1.75, -3)
      p.lineTo(-.7, -3)
      p.quadraticCurveTo(-1.6, -2.9, -1.6, -1.4)
      p.quadraticCurveTo(-1.5, -.3, .2, -.1)
      p.bezierCurveTo(2.6, .3, 2.2, 3.4, -.1, 3.3)
      p.quadraticCurveTo(-1.2, 3.3, -1.8, 2.5)
    }),
  },
  {
    question: 'Last one. B or 8?',
    options: ['B', '8'],
    draw: g => line(g, 1.15, p => {
      p.moveTo(-1.35, -2.6)
      p.quadraticCurveTo(-1.2, -3.2, 0, -3.2)
      p.bezierCurveTo(2.1, -3.2, 1.9, -.2, -.1, -.1)
      p.bezierCurveTo(2.6, 0, 2.4, 3.4, 0, 3.4)
      p.quadraticCurveTo(-1.5, 3.4, -1.5, 2.2)
      p.lineTo(-1.35, -2.6)
    }),
  },
]
