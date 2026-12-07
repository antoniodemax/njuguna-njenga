// Project cards now live in the database (see src/lib/projects.ts). Client work stays here.

export interface ClientResult {
  name: string
  client: string
  result: string
}

// Short results from client work. Every claim is from the CV.
export const clientResults: ClientResult[] = [
  {
    name: 'Supply-chain platform',
    client: 'UN World Food Programme, 2026 to present',
    result:
      'Replaced spreadsheets, email chains and legacy systems with one platform for 1,000+ users. Workflows improved by 80 to 85%.',
  },
  {
    name: 'Monolith to microservices',
    client: 'Rova Credit Africa, 2026',
    result:
      'Led the move of enterprise mobile-lending applications from a legacy monolith to microservices on Google Cloud.',
  },
  {
    name: 'Recruitment automation',
    client: 'M365 Connect, 2022 to 2025',
    result: 'Built LLM recruitment pipelines on FastAPI, LangChain and Celery, with 85% code coverage.',
  },
]
