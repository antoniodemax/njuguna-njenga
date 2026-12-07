-- Skills and certifications, editable by the owner at /admin.
-- Run once in the Supabase SQL editor, after 0001_projects.sql. Safe to run again.

-- One row per skill area ("AI and ML"), holding its skills in order.
create table if not exists public.skill_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  items text[] not null default '{}',
  -- Lower comes first.
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per certificate or award. Rows with the same group_name are shown under one heading.
create table if not exists public.certifications (
  id uuid primary key default gen_random_uuid(),
  group_name text not null check (length(trim(group_name)) > 0),
  name text not null check (length(trim(name)) > 0),
  issuer text,
  -- Free text, so "2026" and "Nov 2026" both fit.
  year text,
  in_progress boolean not null default false,
  -- Lower comes first. A group sits where its first row sits.
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists skill_groups_position_idx on public.skill_groups (position);
create index if not exists certifications_position_idx on public.certifications (position);

drop trigger if exists skill_groups_touch_updated_at on public.skill_groups;
create trigger skill_groups_touch_updated_at
  before update on public.skill_groups
  for each row execute function public.touch_updated_at();

drop trigger if exists certifications_touch_updated_at on public.certifications;
create trigger certifications_touch_updated_at
  before update on public.certifications
  for each row execute function public.touch_updated_at();

alter table public.skill_groups enable row level security;
alter table public.certifications enable row level security;

grant select on public.skill_groups, public.certifications to anon, authenticated;
grant insert, update, delete on public.skill_groups, public.certifications to authenticated;

-- Same rules as projects: anyone can read, only owners can change.
drop policy if exists "Anyone can read skills" on public.skill_groups;
create policy "Anyone can read skills" on public.skill_groups for select to anon, authenticated using (true);

drop policy if exists "Owners can add skills" on public.skill_groups;
create policy "Owners can add skills" on public.skill_groups for insert to authenticated with check (public.is_owner());

drop policy if exists "Owners can change skills" on public.skill_groups;
create policy "Owners can change skills" on public.skill_groups for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

drop policy if exists "Owners can delete skills" on public.skill_groups;
create policy "Owners can delete skills" on public.skill_groups for delete to authenticated using (public.is_owner());

drop policy if exists "Anyone can read certifications" on public.certifications;
create policy "Anyone can read certifications" on public.certifications for select to anon, authenticated using (true);

drop policy if exists "Owners can add certifications" on public.certifications;
create policy "Owners can add certifications" on public.certifications for insert to authenticated with check (public.is_owner());

drop policy if exists "Owners can change certifications" on public.certifications;
create policy "Owners can change certifications" on public.certifications for update to authenticated
  using (public.is_owner()) with check (public.is_owner());

drop policy if exists "Owners can delete certifications" on public.certifications;
create policy "Owners can delete certifications" on public.certifications for delete to authenticated using (public.is_owner());

-- The skills and certifications that were on the site before the database, added only when the tables are empty.
insert into public.skill_groups (id, name, items, position)
select v.id::uuid, v.name, v.items, v.position
from (values
  ('e8f4e13a-11ef-4540-992c-bf721c516993', 'AI and ML', array['Agentic AI', 'RAG', 'Amazon Bedrock AgentCore', 'OpenAI API', 'LangChain', 'Vertex AI', 'Model fine-tuning', 'Vector embeddings', 'PyTorch', 'TensorFlow', 'Keras', 'Transformers', 'NLP', 'Computer vision', 'On-device ML (TensorFlow Lite, CoreML)', 'Voice and vision pipelines (Whisper, MobileNet)']::text[], 1),
  ('5e2a8a1b-6bed-43f5-818f-052052aa032c', 'Backend', array['Node.js', 'Python (FastAPI, Django)', 'TypeScript', 'REST and GraphQL APIs', 'Neo4j', 'Celery', 'Redis', 'Docker']::text[], 2),
  ('85ce644e-2521-47c1-b7f1-a7aa6174325a', 'Frontend and mobile', array['React', 'Next.js (App Router, Server Components)', 'Tailwind CSS', 'shadcn/ui', 'React Native', 'Expo', 'Flutter', 'Kotlin', 'Android SDK']::text[], 3),
  ('73d3ac38-1634-46cd-a68e-156dcae2add3', 'Cloud and DevOps', array['AWS', 'Azure ML', 'GCP', 'Kubernetes', 'Terraform', 'GitHub Actions', 'CI/CD pipelines']::text[], 4),
  ('88bd5e18-6abe-4a1d-bc2e-3f2bb22ad436', 'Fintech and databases', array['M-Pesa Daraja', 'BitSacco API', 'Hedera Hashgraph', 'Stripe Checkout', 'PostgreSQL', 'MongoDB', 'Supabase', 'Neon', 'Convex', 'Sanity', 'AuroraDB', 'CockroachDB', 'Pinecone']::text[], 5),
  ('021f7520-05f8-4e45-98b1-d2abb294c72e', 'Data engineering', array['Apache Airflow', 'Azure Data Factory', 'BigQuery ML', 'Selenium', 'SQL', 'Data modelling', 'Power BI', 'Tableau']::text[], 6)
) as v (id, name, items, position)
where not exists (select 1 from public.skill_groups);

insert into public.certifications (id, group_name, name, issuer, year, in_progress, position)
select v.id::uuid, v.group_name, v.name, v.issuer, v.year, v.in_progress, v.position
from (values
  ('f3cb909f-23a8-4aea-8bca-c3104254d3d8', 'Cloud and AI', 'AWS Solutions Architect Professional', null::text, null::text, true, 1),
  ('c8cbf5c5-7667-4e71-a633-2dd2c784b2f0', 'Cloud and AI', 'AWS Certified Generative AI Developer, Professional (AIP-C01)', null::text, null::text, true, 2),
  ('5f1e7e34-c521-4f8e-8f71-76a09fb087f5', 'Cloud and AI', 'AWS AI Practitioner', null::text, '2026'::text, false, 3),
  ('37d5eb31-65f0-4e69-a015-6f5264de049a', 'Cloud and AI', 'Amazon Bedrock AgentCore Getting Started', 'AWS'::text, '2026'::text, false, 4),
  ('92fd8f71-19db-4526-92e8-5c70ca1951ec', 'Cloud and AI', 'AWS Engagement Security Training for Partners', 'AWS'::text, '2026'::text, false, 5),
  ('1deb65a9-e31c-46fb-8f83-b71206f87017', 'Cloud and AI', 'Google Cloud Professional Cloud Architect', null::text, null::text, false, 6),
  ('3414fb90-28e5-426f-80bd-8a6a8cea178f', 'Cloud and AI', 'Kubernetes and Cloud Native Associate (KCNA)', 'Linux Foundation'::text, '2026'::text, false, 7),
  ('808bb969-ecab-4910-8d78-61fba9bcd202', 'Cloud and AI', 'Introduction to Linux', 'Linux Foundation'::text, '2026'::text, false, 8),
  ('4538de9c-40fa-4d73-b24f-86e65d914b65', 'Cloud and AI', 'GitHub Actions Professional Certificate', null::text, null::text, false, 9),
  ('358d14f2-5001-42e8-9fdd-d6467d7f69c8', 'Cloud and AI', 'AI for Software Engineering', 'Power Learn Project'::text, '2025'::text, false, 10),
  ('24aa8bd9-b3d0-4c0a-aecd-b81fc924f592', 'Cloud and AI', 'What Is Generative AI', null::text, null::text, false, 11),
  ('9e1c95f6-8455-4790-b288-b2be5857bdab', 'Cloud and AI', 'Career Essentials in Data Analysis', 'Microsoft and LinkedIn'::text, null::text, false, 12),
  ('3d399756-ac5a-4f38-996d-3bdde9b058c6', 'Computer science and deep learning', 'CS50 Artificial Intelligence with Python', 'Harvard'::text, '2026'::text, false, 13),
  ('d9b1bfe0-2c0b-49ee-a556-39fe6b549f6a', 'Computer science and deep learning', 'CS50 Introduction to Computer Science', 'Harvard'::text, '2026'::text, false, 14),
  ('b3019d59-9007-49c8-ac1f-506c8279c33b', 'Computer science and deep learning', 'Deep Learning Specialization', 'DeepLearning.AI'::text, '2026'::text, false, 15),
  ('f6916578-d601-4a2e-89d8-7a9bc9ee1cab', 'Computer science and deep learning', 'PyTorch for Deep Learning', null::text, '2026'::text, false, 16),
  ('b5a62e55-2ae4-43b5-8963-361775cd005d', 'Computer science and deep learning', 'Software Design Architect', 'Coursera'::text, '2026'::text, false, 17),
  ('298a5d3d-1634-43c6-b225-60c635759c40', 'Blockchain', 'Hedera Hashgraph Developer Certificate', null::text, '2025'::text, false, 18),
  ('59b768e5-c9d9-47d7-a2e0-ecc19e412c75', 'Blockchain', 'Building an Ethereum Blockchain App: Smart Contracts', null::text, '2025'::text, false, 19),
  ('820a8501-34fe-4e09-9fe4-361b862b5e7e', 'Hackathons and awards', 'AI Data Harness Solution Developer, Open Agent Hackathon', 'Zetaris with SpaceXSI'::text, 'Nov 2026'::text, false, 20),
  ('15d5714d-4f1f-43aa-b704-36e31f72a292', 'Hackathons and awards', 'MeTTa Builder, project delivered and demonstrated', 'BASIX Omniversity Hackathon'::text, 'Oct 2026'::text, false, 21),
  ('0ab88ccb-3e49-4bd1-94fe-a2d98bae364e', 'Hackathons and awards', 'Team captain, 4th Hack-Nation Hackathon', null::text, '2026'::text, false, 22)
) as v (id, group_name, name, issuer, year, in_progress, position)
where not exists (select 1 from public.certifications);
