export type Project = {
  slug: string
  title: string
  year: string
  stack: string[]
}

export const projects: Project[] = [
  {
    slug: 'third-angle',
    title: 'Third Angle',
    year: '2026',
    stack: ['Rust', 'axum', 'SQLite', 'Amazon Bedrock', 'OpenStreetMap', 'Docker'],
  },
  {
    slug: 'recondart',
    title: 'ReconDart',
    year: '2026',
    stack: ['React', 'TypeScript', 'Flask', 'Python', 'ReactFlow', 'Gemini', 'Mandiant Capa'],
  },
  {
    slug: 'hitl',
    title: 'HITL Framework',
    year: '2026',
    stack: ['FastAPI', 'Celery', 'Redis', 'PostgreSQL', 'React', 'TypeScript', 'scikit-learn'],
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
