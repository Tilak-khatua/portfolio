const SAMPLE = 60
const LOWEST = .8
const STEP = .8

/**
 * Draws fewer pixels while the device can't keep up, and more again once it can.
 * If fewer pixels don't make frames arrive any faster, the device is limiting
 * them itself, so they come straight back.
 */
export class Sharpness {
  private frames = 0
  private slow = 0
  private total = 0
  private limit = 22
  private tries = 0
  private full: number
  private before = 0
  private smooth = 0
  /** How many smooth samples in a row it takes to try more pixels. */
  private patience = 4
  private raised = false
  private readonly best: number

  constructor(public value: number) {
    this.best = this.full = value
  }

  /** Count a frame. True when the sharpness has changed. */
  step(elapsed: number) {
    this.frames++
    this.total += elapsed
    if (elapsed > this.limit) this.slow++
    if (this.frames < SAMPLE) return false
    const average = this.total / this.frames
    const struggling = this.slow > SAMPLE / 2
    this.frames = this.slow = this.total = 0
    return struggling ? this.lower(average) : this.raise()
  }

  private lower(average: number) {
    // Too much, too soon: wait longer before trying that again.
    if (this.raised) this.patience *= 2
    this.raised = false
    this.smooth = 0
    if (this.tries && average < this.before * .85) this.tries = 0
    if (this.tries === 2 || (this.tries && this.value <= LOWEST)) {
      this.value = this.full
      this.limit = average * 1.25
      this.tries = 0
      return true
    }
    if (this.value <= LOWEST) return false
    if (!this.tries) {
      this.full = this.value
      this.before = average
    }
    this.tries++
    this.value *= STEP
    return true
  }

  private raise() {
    this.tries = 0
    this.raised = false
    if (this.value >= this.best || ++this.smooth < this.patience) return false
    this.smooth = 0
    this.raised = true
    this.value = Math.min(this.best, this.value / STEP)
    return true
  }
}
