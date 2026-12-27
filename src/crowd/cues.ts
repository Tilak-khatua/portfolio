import type { Cast } from './cast'
import { SCENE } from './config'
import { guessFor, oddsOfRight } from './guess'
import { clamp, mix } from './math'
import type { Spot } from './people'
import type { Pointer } from './pointer'

/** Tells the crowd what to do when a scene begins, and keeps it guessing in the one where it guesses. */
export class Cues {
  private pages: readonly [readonly Spot[], readonly Spot[]] | null = null
  private guessedAt = 0

  constructor(private readonly cast: Cast, private readonly pointer: Pointer) {}

  enter(scene: number) {
    const { store, people, script, you, measure } = this.cast
    if (scene !== SCENE.home && store.get().answer) {
      store.set({ answer: null })
      measure()
    }
    if (!this.pointer.used || scene === SCENE.end) {
      const [x, z] = script.you(scene)
      you.goalX = x
      you.goalZ = z
    }
    const view = store.get()
    switch (scene) {
      case SCENE.home: people.send(script.home(view.answer)); break
      case SCENE.guess:
        for (let i = 0; i < people.count; i++) people.side[i] = people.x[i] + (people.luck[i] - .5) * 3 > 0 ? 1 : 0
        people.splitTeams()
        break
      case SCENE.facts: people.send(script.board()); break
      case SCENE.glyph: people.send(script.glyph(view)); break
      case SCENE.query: people.send(script.answer(view.query)); break
      case SCENE.calm:
        this.pages = [people.assign(script.page(false)), people.assign(script.page(true))]
        this.mixPages()
        break
      case SCENE.log: people.send(script.cable); break
      default: people.send(script.hello())
    }
  }

  calm(amount: number) {
    const { store, travel, isIdle } = this.cast
    store.set({ calm: amount })
    if (travel.scene === SCENE.calm && isIdle()) this.mixPages()
  }

  private mixPages() {
    if (!this.pages) return
    const { people, store } = this.cast
    const [template, calm] = this.pages
    const amount = store.get().calm
    for (let i = 0; i < people.count; i++) {
      people.tx[i] = mix(template[i][0], calm[i][0], amount)
      people.tz[i] = mix(template[i][1], calm[i][1], amount)
    }
  }

  guess() {
    const { store, people, clock } = this.cast
    const { pointer } = this
    if (clock.now - this.guessedAt < .09) return
    this.guessedAt = clock.now
    const odds = oddsOfRight(store.get().picks)
    const heading = clamp(pointer.x * 2.2 + pointer.speed * .5, -1, 1)
    for (let i = 0; i < people.count * .11; i++) {
      const person = Math.floor(Math.random() * people.count)
      people.switchTeam(person, guessFor(person, people.luck[person], people.luck2[person], heading, odds, pointer.watched))
    }
    store.set({ right: Math.round(people.teamSize(1) / people.count * 100) })
  }
}
