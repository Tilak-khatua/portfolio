export type Project = {
  slug: string
  title: string
  year: string
  stack: string[]
  links?: { label: string; href: string }[]
}

export const projects: Project[] = [
  {
    slug: 'third-angle',
    title: 'Third Angle',
    year: '2026',
    stack: ['Rust', 'axum', 'SQLite', 'Amazon Bedrock', 'OpenStreetMap', 'Docker'],
    links: [
      {
        label: 'github',
        href: 'https://github.com/Eldridge-Morgan/thirdangle/tree/merge-delhi-mumbai',
      },
    ],
  },
  {
    slug: 'recondart',
    title: 'ReconDart',
    year: '2026',
    stack: ['React', 'TypeScript', 'Flask', 'Python', 'ReactFlow', 'Gemini', 'Mandiant Capa'],
    links: [{ label: 'github', href: 'https://github.com/Tilak-khatua/Recondart' }],
  },
  {
    slug: 'hitl',
    title: 'HITL Framework',
    year: '2026',
    stack: ['FastAPI', 'Celery', 'Redis', 'PostgreSQL', 'React', 'TypeScript', 'scikit-learn'],
    links: [{ label: 'github', href: 'https://github.com/Tilak-khatua/hitl-framework' }],
  },
  {
    slug: 'conversql',
    title: 'ConverSQL',
    year: '2025',
    stack: ['Next.js 15', 'tRPC', 'Prisma', 'AWS Bedrock', 'CDK'],
  },
  {
    slug: 'eldridge-morgan',
    title: 'Eldridge Morgan',
    year: '2025',
    stack: ['Next.js 15', 'Payload CMS', 'Tailwind'],
  },
  {
    slug: 'write-ahead-log',
    title: 'Write-Ahead Log',
    year: '2024',
    stack: ['Python', 'pytest', 'fsync'],
  },
]
