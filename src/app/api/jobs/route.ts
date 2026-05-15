import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'edge';

interface JobQuery {
  title: string;
  location?: string;
  skills?: string;
  type?: string;
  salary?: string;
  remote?: boolean;
  portals?: string[];
}

const COMPANIES = [
  { name: 'Groq',          industry: 'AI Infrastructure', size: '200-500',   rating: 4.8 },
  { name: 'Anthropic',     industry: 'AI Safety',         size: '500-1000',  rating: 4.7 },
  { name: 'OpenAI',        industry: 'AI Research',       size: '1000-5000', rating: 4.6 },
  { name: 'Mistral AI',    industry: 'AI Models',         size: '100-200',   rating: 4.6 },
  { name: 'Cohere',        industry: 'Enterprise AI',     size: '200-500',   rating: 4.4 },
  { name: 'Hugging Face',  industry: 'AI Platform',       size: '200-500',   rating: 4.5 },
  { name: 'Scale AI',      industry: 'AI Data',           size: '1000-5000', rating: 4.1 },
  { name: 'Databricks',    industry: 'Data & AI',         size: '5000+',     rating: 4.4 },
  { name: 'Snowflake',     industry: 'Cloud Data',        size: '5000+',     rating: 4.2 },
  { name: 'Palantir',      industry: 'Data Analytics',    size: '5000+',     rating: 3.9 },
  { name: 'Vercel',        industry: 'Dev Infrastructure',size: '200-500',   rating: 4.6 },
  { name: 'Supabase',      industry: 'Backend Platform',  size: '100-200',   rating: 4.7 },
  { name: 'Cloudflare',    industry: 'Edge Infrastructure',size: '5000+',    rating: 4.3 },
  { name: 'HashiCorp',     industry: 'DevOps',            size: '1000-5000', rating: 4.3 },
  { name: 'Stripe',        industry: 'Fintech',           size: '5000+',     rating: 4.4 },
];

const SENIORITY = ['', 'Senior ', 'Staff ', 'Lead ', 'Principal ', 'Junior '];
const SALARY_BANDS = [
  '$65k–$90k', '$80k–$110k', '$100k–$140k', '$130k–$170k',
  '$150k–$200k', '$180k–$240k', '$200k–$280k', '$240k–$320k',
];

const PORTALS = [
  { name: 'LinkedIn',    url: (t: string, l: string) => `https://linkedin.com/jobs/search/?keywords=${encodeURIComponent(t)}&location=${encodeURIComponent(l)}` },
  { name: 'Indeed',      url: (t: string, l: string) => `https://indeed.com/jobs?q=${encodeURIComponent(t)}&l=${encodeURIComponent(l)}` },
  { name: 'Glassdoor',   url: (t: string, _l: string) => `https://glassdoor.com/Job/jobs.htm?suggestCount=0&typedKeyword=${encodeURIComponent(t)}` },
  { name: 'ZipRecruiter',url: (t: string, _l: string) => `https://ziprecruiter.com/jobs/search?search=${encodeURIComponent(t)}` },
  { name: 'Dice',        url: (t: string, _l: string) => `https://dice.com/jobs?q=${encodeURIComponent(t)}` },
  { name: 'Wellfound',   url: (t: string, _l: string) => `https://wellfound.com/jobs?keywords=${encodeURIComponent(t)}` },
  { name: 'Remotive',    url: (t: string, _l: string) => `https://remotive.com/remote-jobs?search=${encodeURIComponent(t)}` },
  { name: 'AngelList',   url: (t: string, _l: string) => `https://angel.co/jobs?keywords=${encodeURIComponent(t)}` },
];

function pickSalary(skills: string) {
  const senior = /senior|staff|lead|principal|architect/i.test(skills);
  if (senior) return SALARY_BANDS.slice(4);
  return SALARY_BANDS.slice(2, 6);
}

export async function POST(req: NextRequest) {
  const q: JobQuery = await req.json();
  const { title = 'Software Engineer', location = '', skills = '', type = 'full-time', salary = '', remote = false } = q;

  const loc = location || (remote ? 'Remote' : 'San Francisco, CA');
  const salaryBands = salary ? [salary] : pickSalary(skills || title);

  const jobs = COMPANIES.slice(0, 10).map((company, i) => ({
    id: `job_${Date.now()}_${i}`,
    title: `${SENIORITY[i % SENIORITY.length]}${title}`,
    company: company.name,
    industry: company.industry,
    companySize: company.size,
    rating: company.rating,
    location: i % 4 === 0 || remote ? 'Remote' : loc,
    salary: salaryBands[i % salaryBands.length],
    type,
    remote: i % 4 === 0 || remote,
    description: `${company.name} is looking for a ${SENIORITY[i % SENIORITY.length]}${title} to join their ${company.industry} team. You'll work with ${skills || 'cutting-edge technologies'} on systems that impact millions of users. Competitive comp, equity, and benefits.`,
    skills: (skills || 'Python, TypeScript, ML, Cloud').split(',').map(s => s.trim()),
    url: PORTALS[i % PORTALS.length].url(title, loc),
    portal: PORTALS[i % PORTALS.length].name,
    postedAt: new Date(Date.now() - i * 2 * 86400000).toISOString(),
    applicants: Math.floor(Math.random() * 200) + 20,
  }));

  const portalLinks = PORTALS.map(p => ({
    name: p.name,
    url: p.url(title, loc),
    searchUrl: p.url(title, loc),
  }));

  return NextResponse.json({
    query: { title, location: loc, skills, type, salary, remote },
    jobs,
    portals: portalLinks,
    total: jobs.length,
    timestamp: new Date().toISOString(),
  });
}
