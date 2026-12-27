import { hash } from './math'

/** How likely the next pick is to be "right", going by patterns in the past ones. */
export function oddsOfRight(picks: readonly number[]) {
  let left = 1
  let right = 1
  for (let length = 1; length <= 2 && picks.length >= length; length++) {
    const tail = picks.slice(-length).join('')
    for (let i = length; i < picks.length; i++) {
      if (picks.slice(i - length, i).join('') !== tail) continue
      if (picks[i]) right += length * 1.5
      else left += length * 1.5
    }
  }
  return right / (left + right)
}

/** Half the crowd watches where you are heading, a third looks for a pattern, the rest go with their gut. */
export function guessFor(person: number, luck: number, luck2: number, heading: number, odds: number, watching: boolean) {
  if (luck < .52 && watching) return heading + (luck2 - .5) * 1.1 > 0 ? 1 : 0
  if (luck < .86) return hash(person * 3 + Math.floor(performance.now() / 2600)) < odds ? 1 : 0
  return luck2 > .5 ? 1 : 0
}
