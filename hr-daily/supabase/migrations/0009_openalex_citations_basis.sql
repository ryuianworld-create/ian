-- 논문 선별을 OpenAlex 인용순으로 (2026-12-09): 인용 수(cited_by)·DOI·요약 근거(basis: 초록/전문)
alter table public.inbox
  add column if not exists cited_by integer,
  add column if not exists doi text,
  add column if not exists basis text check (basis in ('abstract','fulltext'));
alter table public.articles
  add column if not exists cited_by integer,
  add column if not exists doi text,
  add column if not exists basis text check (basis in ('abstract','fulltext'));
create index if not exists inbox_doi_idx on public.inbox (doi) where doi is not null;

update public.articles set basis = case when kind = 'paper' then 'abstract' else 'fulltext' end where basis is null;
update public.inbox set basis = case when kind = 'paper' then 'abstract' else 'fulltext' end where basis is null;

-- OpenAlex 소스 (학술지 목록은 api/src/lib/openalex.ts). 같은 학술지를 RSS 로 받던 Wiley 3종은 끈다
insert into public.sources (id, name, kind, home, feeds, weight, keywords, enabled)
values ('openalex', 'OpenAlex · 상위 HR·조직 학술지 (인용순)', 'paper', 'https://openalex.org', '["openalex:hr-top"]'::jsonb, 1.5, '[]'::jsonb, true)
on conflict (id) do update set feeds = excluded.feeds, weight = excluded.weight, enabled = true;
update public.sources set enabled = false where id in ('wiley-hrm', 'wiley-hrmj', 'wiley-job');

-- AIHR 비중 축소, 논문은 평일(월~금). 대기 중이던 홍보·목록성 아티클은 skipped 처리(수집 단계 필터는 api/src/lib/feed.ts PROMO_TITLE_RE)
update public.sources set weight = 0.7 where id = 'aihr';
update public.settings set value = '[1,2,3,4,5]'::jsonb where key = 'paper_weekdays';
