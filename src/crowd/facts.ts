export type Fact = readonly [value: string, label: string]

const BROWSERS: readonly (readonly [RegExp, string])[] = [[/Edg\//, 'Edge'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']]
const SYSTEMS: readonly (readonly [RegExp, string])[] = [[/iPhone/, 'on an iPhone'], [/iPad/, 'on an iPad'], [/Android/, 'on Android'], [/Mac/, 'on a Mac'], [/Windows/, 'on Windows']]
const METRES_PER_PIXEL = .000265

function languageName() {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(navigator.language.split('-')[0]) ?? navigator.language
  } catch {
    return navigator.language
  }
}

function city() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  return zone.split('/').pop()?.replace(/_/g, ' ').replace('Calcutta', 'Kolkata') || 'Somewhere'
}

/** What any website can see about its visitor. It is only shown, never sent. */
export function readFacts(pixelsMoved: number, taps: number): readonly Fact[] {
  const agent = navigator.userAgent
  const metres = pixelsMoved * METRES_PER_PIXEL
  const hand: Fact = window.matchMedia('(hover: hover)').matches
    ? [metres < 1 ? `${Math.round(metres * 100)} cm` : `${metres.toFixed(1)} m`, 'your mouse has walked']
    : [String(taps), taps === 1 ? 'tap so far' : 'taps so far']
  return [
    [new Date().toTimeString().slice(0, 5), 'on your clock'],
    [city(), 'is your time zone'],
    [BROWSERS.find(([test]) => test.test(agent))?.[1] ?? 'A browser', SYSTEMS.find(([test]) => test.test(agent))?.[1] ?? 'on Linux'],
    [`${window.innerWidth} × ${window.innerHeight}`, 'is your window'],
    hand,
    [languageName(), 'is your language'],
  ]
}
