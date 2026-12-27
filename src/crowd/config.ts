export const SCENE = { home: 0, guess: 1, facts: 2, glyph: 3, query: 4, calm: 5, log: 6, end: 7 } as const
export const LAST_SCENE = SCENE.end
/** Stories 0 to 5 are the projects in order. The last one is the contact form. */
export const CONTACT_STORY = 6
export const sceneOfStory = (story: number) => story + 1

export interface Look { floor: string; crowd: string; ink: string }

const paper: Look = { floor: '#c3c8d2', crowd: '#15171d', ink: '#101218' }

export const LOOKS: readonly Look[] = [
  paper,
  { floor: '#1c3fe6', crowd: '#f4f5f8', ink: '#ffffff' },
  { floor: '#07545f', crowd: '#f4f5f8', ink: '#ffffff' },
  { floor: '#6a2bb8', crowd: '#f4f5f8', ink: '#ffffff' },
  { floor: '#00704f', crowd: '#f4f5f8', ink: '#ffffff' },
  { floor: '#f3aec6', crowd: '#1a1216', ink: '#1a1015' },
  { floor: '#ffb70a', crowd: '#17150f', ink: '#17130a' },
  paper,
]

/** Opening a story turns the colours of its scene inside out. */
export const STORY_LOOKS: readonly Look[] = [
  { floor: '#e9ebf1', crowd: '#1c3fe6', ink: '#1a3ad6' },
  { floor: '#e6ecec', crowd: '#07545f', ink: '#07545f' },
  { floor: '#ece8f2', crowd: '#6a2bb8', ink: '#5f22aa' },
  { floor: '#e6eee9', crowd: '#00704f', ink: '#00603f' },
  { floor: '#1f141a', crowd: '#f3aec6', ink: '#f3aec6' },
  { floor: '#1a1710', crowd: '#ffb70a', ink: '#ffb70a' },
  { floor: '#15171d', crowd: '#d3d7e0', ink: '#eef0f4' },
]

/** Camera angle above the floor for each scene, in degrees. */
export const PITCH: readonly number[] = [58, 54, 56, 56, 56, 58, 50, 58]
export const STORY_PITCH = 61
export const YOU_COLOR = '#ff3d17'
