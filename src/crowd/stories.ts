import { around, disc, envelope, page, polygon, strokes, word, type Draw } from './shapes'

export interface Beat {
  title: string
  detail: string
  /** What the crowd forms. Pages are laid out differently on tall screens. */
  draw: (portrait: boolean) => Draw
  /** Where you stand while it is told. */
  you: readonly [x: number, z: number]
  /** Half the crowd is knocked over, then gets back up. */
  crash?: boolean
}

const always = (draw: Draw) => () => draw
/** Wide shapes are laid out top to bottom on tall screens. */
const turning = (draw: (place: (along: number, across: number) => readonly [x: number, z: number], portrait: boolean) => Draw) =>
  (portrait: boolean) => draw((along, across) => portrait ? [across, along] : [along, across], portrait)

/** Each project in three moments: the problem, what I did, how it turned out. */
export const STORIES: readonly (readonly Beat[])[] = [
  [
    {
      title: 'Small polls travel badly.',
      detail: 'In Mumbai a seat can turn on language, caste, religion, or which half of a split party a neighbourhood stayed loyal to. Off-the-shelf models bring Western assumptions that don’t hold here.',
      draw: always(g => { disc(g, 0, 0, 4.4, 3.5); disc(g, 0, .5, .9) }),
      you: [0, -1.6],
    },
    {
      title: 'So I built the voters.',
      detail: 'Real household survey data, matched to the census. Everyone gets a religion, caste, language, ward and a turnout pattern that is India’s own. Similar people share one answer from the AI model.',
      draw: turning(place => g => {
        for (let row = 0; row < 4; row++) {
          for (let column = 0; column < 8; column++) {
            if (row !== 2 || column !== 4) disc(g, ...place(-7.7 + column * 2.2, -3.3 + row * 2.2), .78)
          }
        }
      }),
      you: [1.1, 1.1],
    },
    {
      title: 'Checked against 40 real results.',
      detail: 'Constituencies from 2024. An improvement only counts if a critic tries to prove it’s a fluke and fails. Swapping the data moved the whole thing from Mumbai to Delhi.',
      draw: always(g => word(g, '40', 13, 0, 0, 10)),
      you: [7.6, 3],
    },
  ],
  [
    {
      title: 'One threat. Ten separate tools.',
      detail: 'You copy clues between them and hope you remember how they fit. Analysts lose hours to plumbing instead of judgment.',
      draw: turning(place => g => around(10, ...place(7.4, 3.9), (x, z) => g.fillRect(x - .85, z - .85, 1.7, 1.7))),
      you: [0, 0],
    },
    {
      title: 'Now one clue goes everywhere.',
      detail: 'It reaches 10+ security services at the same time, and suspicious files get taken apart. An AI model turns the pile into advice, drawn as a graph you can follow.',
      draw: turning(place => g => {
        const nodes = [[-7.6, -2.4], [-4, 1.8], [-3.2, -3], [3.4, -2.6], [7.8, -.6], [4.2, 2.8], [-7.4, 3.4]].map(([along, across]) => place(along, across))
        const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 5], [1, 6], [3, 5]] as const
        strokes(g, .45, ...links.map(([a, b]) => [nodes[a], nodes[b]]))
        nodes.forEach(([x, z], i) => disc(g, x, z, i % 2 ? 1.15 : .9))
      }),
      you: [0, .1],
    },
    {
      title: 'An afternoon becomes one scan.',
      detail: 'It’s still a side project, but the loop works from end to end.',
      draw: always(g => word(g, '1', 6, 0, 0, 10.4)),
      you: [3, 2.6],
    },
  ],
  [
    {
      title: 'Models are confidently wrong.',
      detail: 'Teams either live with the mistakes or check everything by hand. There’s rarely a middle path that sends people only the uncertain ones.',
      draw: always(g => strokes(g, 1.6, [[-3.2, -3.1], [3.2, 3.1]], [[3.2, -3.1], [-3.2, 3.1]])),
      you: [5.6, 0],
    },
    {
      title: 'So it asks when it isn’t sure.',
      detail: 'Sure predictions go straight through. The rest wait for people, along with a random 5% to keep everyone honest. If people disagree on something critical, an admin settles it. Every answer becomes training data.',
      draw: always(g => word(g, '5%', 14, 0, 0, 9.4)),
      you: [8.4, 2.8],
    },
    {
      title: 'One full loop, around 170 tests.',
      detail: 'The kind of thing every machine learning team ends up rebuilding badly, built once, properly.',
      draw: always(g => word(g, '170', 16, 0, 0, 9.4)),
      you: [9, 3],
    },
  ],
  [
    {
      title: 'A one-line question can take days.',
      detail: 'People without SQL wait for an analyst. The tools meant to help either invent connections between tables or demand perfect wording.',
      draw: always(g => polygon(g, [-3.4, -4.1], [3.4, -4.1], [.35, 0], [3.4, 4.1], [-3.4, 4.1], [-.35, 0])),
      you: [4.6, 2.8],
    },
    {
      title: 'Find the right tables first.',
      detail: 'Then write the query using only those, and check it before it’s allowed to run.',
      draw: turning(place => g => {
        g.lineWidth = .45
        for (let row = 0; row < 3; row++) {
          for (let column = 0; column < 5; column++) {
            const [x, z] = place((column - 2) * 3.6, (row - 1) * 3.3)
            if (row === 1 && column === 2) continue
            if ((row * 5 + column) % 6 === 1) g.fillRect(x - 1.35, z - 1, 2.7, 2)
            else g.strokeRect(x - 1.2, z - .85, 2.4, 1.7)
          }
        }
      }),
      you: [0, 0],
    },
    {
      title: 'That’s when accuracy jumped.',
      detail: 'On our own benchmark, at least. Early users stopped pinging the analysts’ Slack channel.',
      draw: always(g => { for (let i = 0; i < 6; i++) g.fillRect(-7.6 + i * 2.55, 3.8 - (i + 1) * 1.25, 2.56, (i + 1) * 1.25) }),
      you: [8.6, -4.2],
    },
  ],
  [
    {
      title: 'The old site was a template.',
      detail: 'The firm wanted something that matched the quality of its work: editorial and deliberate.',
      draw: portrait => page(false, portrait),
      you: [0, 5],
    },
    {
      title: 'So it started with the type.',
      detail: 'Then the team got to edit the words without calling me, and the motion stayed small. Nothing moves just to show off.',
      draw: always(g => word(g, 'Aa', 15, 0, 0, 10.4)),
      you: [8, 3],
    },
    {
      title: 'People stay longer now.',
      detail: 'Fewer leave straight away. The client also stopped getting “who made your website?” messages for the wrong reasons.',
      draw: portrait => page(true, portrait),
      you: [6.6, .6],
    },
  ],
  [
    {
      title: 'How does data outlive a crash?',
      detail: 'Reading papers only gets you so far. At some point you have to do the saving yourself.',
      draw: always(g => word(g, '?', 7, 0, 0, 10.4)),
      you: [4, 2.8],
    },
    {
      title: 'Kill it halfway, on purpose.',
      detail: 'Every change goes on the end of a log with a checksum, so a half-written one gets caught. After a crash it replays from the last checkpoint. The tests stop it mid-write to prove it.',
      draw: portrait => g => portrait ? g.fillRect(-5.5, -3.2, 11, 9.6) : g.fillRect(-8.5, -2.8, 17, 5.6),
      you: [0, -4.4],
      crash: true,
    },
    {
      title: 'It isn’t production software.',
      detail: 'But I can now argue about durability in a bar and lose coherently.',
      draw: always(g => {
        polygon(g, [-2.9, -2.6], [2.3, -2.6], [1.9, 4.2], [-2.5, 4.2])
        disc(g, -2.3, -3.1, 1.05)
        disc(g, -.4, -3.6, 1.25)
        disc(g, 1.6, -3.1, 1.05)
        g.lineWidth = .8
        g.beginPath()
        g.arc(2.3, .4, 1.9, -1.35, 1.45)
        g.stroke()
      }),
      you: [-4.6, 2.8],
    },
  ],
]

export const CONTACT_BEAT: Beat = {
  title: 'What won’t leave you alone?',
  detail: '',
  draw: always(envelope),
  you: [7.2, 2.6],
}
