// OpenAlex (https://openalex.org) — 무료 학술 메타데이터 API. 상위 HR·조직 학술지의 최근 논문을 인용 수 순으로 고른다.
//  - 키가 필요 없다. 초록은 abstract_inverted_index(단어 → 위치 목록)로 오므로 다시 이어 붙인다.
//  - 여기서 얻는 것은 제목·초록·인용 수·DOI 뿐이다. 전문은 받지 않는다(요약은 basis='abstract' 로 표시된다).
//  - 학술지 목록을 바꾸면 web/src/lib/journal.ts 의 SOURCES 도 같이 바꾼다.
import { USER_AGENT } from "./feed.js";

export type OaJournal = { issn: string; name: string; /** false = 경영 일반 학술지: 사람·조직 주제인 논문만 받는다 */ core: boolean };

export const OA_JOURNALS: OaJournal[] = [
  { issn: "0090-4848", name: "Human Resource Management", core: true },
  { issn: "0954-5395", name: "Human Resource Management Journal", core: true },
  { issn: "1053-4822", name: "Human Resource Management Review", core: true },
  { issn: "0958-5192", name: "The International Journal of Human Resource Management", core: true },
  { issn: "0031-5826", name: "Personnel Psychology", core: true },
  { issn: "0048-3486", name: "Personnel Review", core: true },
  { issn: "0021-9010", name: "Journal of Applied Psychology", core: true },
  { issn: "0894-3796", name: "Journal of Organizational Behavior", core: true },
  { issn: "0963-1798", name: "Journal of Occupational and Organizational Psychology", core: true },
  { issn: "0018-7267", name: "Human Relations", core: false },
  { issn: "1048-9843", name: "The Leadership Quarterly", core: false },
  { issn: "0149-2063", name: "Journal of Management", core: false },
  { issn: "0001-4273", name: "Academy of Management Journal", core: false },
  { issn: "1941-6520", name: "Academy of Management Annals", core: false },
];

export type OaWork = {
  doi: string; // "10.1002/hrm.22268" (소문자)
  url: string; // https://doi.org/…
  title: string;
  published: string | null; // YYYY-MM-DD
  cited_by: number;
  abstract: string;
  journal: string;
  core: boolean;
  is_oa: boolean;
};

type RawWork = {
  doi?: string | null;
  title?: string | null;
  publication_date?: string | null;
  cited_by_count?: number | null;
  abstract_inverted_index?: Record<string, number[]> | null;
  primary_location?: { source?: { display_name?: string | null; issn?: string[] | null; issn_l?: string | null } | null } | null;
  open_access?: { is_oa?: boolean | null } | null;
};

/** URL·문자열에서 DOI 를 뽑아 소문자로. 없으면 null. (Wiley 피드 URL …/doi/10.1002/hrm.70104 과 https://doi.org/… 를 같은 글로 보기 위함) */
export function doiOf(s: string | null | undefined): string | null {
  if (!s) return null;
  let t = s;
  try { t = decodeURIComponent(s); } catch { /* 그대로 */ }
  const m = t.match(/10\.\d{4,9}\/[^\s?#"<>]+/i);
  return m ? m[0].replace(/[.,;)\]]+$/, "").toLowerCase() : null;
}

/** abstract_inverted_index → 원래 문장 */
export function abstractFromIndex(idx: Record<string, number[]> | null | undefined): string {
  if (!idx) return "";
  const words: string[] = [];
  for (const [w, positions] of Object.entries(idx)) for (const p of positions) words[p] = w;
  return words
    .filter((w) => w !== undefined)
    .join(" ")
    .replace(/\s+/g, " ")
    .replace(/^abstract[:\s]+/i, "")
    .trim();
}

// 경영 일반 학술지(core=false)에서 사람·조직 주제를 가려내는 단어. 제목+초록에서 서로 다른 단어가 2개 이상 나와야 받는다.
const PEOPLE_RE =
  /\b(employees?|workers?|workforce|human resources?|hrm?|leaders?|leadership|teams?|jobs?|hiring|recruit\w*|talent|careers?|turnover|compensation|training|workplace|well-?being|burnout|supervisors?|managers?|managerial|followers?|newcomers?|diversity|inclusion|remote work|hybrid work|employment|labou?r|staff|personnel|working|algorithmic management|human-ai)\b/gi;

export function isPeopleTopic(title: string, abstract: string): boolean {
  const hits = new Set((`${title} ${abstract}`.match(PEOPLE_RE) ?? []).map((w) => w.toLowerCase().replace(/s$/, "")));
  return hits.size >= 2;
}

const SKIP_TITLE_RE = /issue information|erratum|corrigendum|correction|retraction|editorial|book review|call for papers|in memoriam|reviewer acknowledg/i;

/** from(YYYY-MM-DD) 이후 발행된 논문을 인용 수 내림차순으로 한 페이지(최대 100건) 가져온다 */
export async function fetchTopCited(opts: { from: string; page: number; perPage?: number; timeoutMs?: number }): Promise<{ works: OaWork[]; raw: number; total: number }> {
  const perPage = Math.min(100, opts.perPage ?? 100);
  const byIssn = new Map(OA_JOURNALS.map((j) => [j.issn, j] as const));
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set(
    "filter",
    [`primary_location.source.issn:${OA_JOURNALS.map((j) => j.issn).join("|")}`, `from_publication_date:${opts.from}`, "type:article", "has_abstract:true"].join(","),
  );
  url.searchParams.set("sort", "cited_by_count:desc");
  url.searchParams.set("per-page", String(perPage));
  url.searchParams.set("page", String(opts.page));
  url.searchParams.set("select", "doi,title,publication_date,cited_by_count,abstract_inverted_index,primary_location,open_access");

  const res = await fetch(url, { headers: { "user-agent": USER_AGENT, accept: "application/json" }, signal: AbortSignal.timeout(opts.timeoutMs ?? 30_000) });
  if (!res.ok) throw new Error(`OpenAlex HTTP ${res.status}`);
  const body = (await res.json()) as { meta?: { count?: number }; results?: RawWork[] };
  const results = body.results ?? [];

  const works: OaWork[] = [];
  for (const w of results) {
    const doi = doiOf(w.doi);
    const title = (w.title ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
    if (!doi || !title || SKIP_TITLE_RE.test(title)) continue;
    const abstract = abstractFromIndex(w.abstract_inverted_index);
    const src = w.primary_location?.source;
    const journal = [...(src?.issn ?? []), src?.issn_l ?? ""].map((i) => byIssn.get(i)).find(Boolean);
    works.push({
      doi,
      url: `https://doi.org/${doi}`,
      title,
      published: w.publication_date && /^\d{4}-\d{2}-\d{2}$/.test(w.publication_date) ? w.publication_date : null,
      cited_by: w.cited_by_count ?? 0,
      abstract,
      journal: journal?.name ?? src?.display_name ?? "Journal",
      core: journal?.core ?? false,
      is_oa: Boolean(w.open_access?.is_oa),
    });
  }
  return { works, raw: results.length, total: body.meta?.count ?? 0 };
}

/** inbox.score — 인용 수(로그)가 순위를 정한다. RSS 로 받은 초록(13~19점)보다 항상 높게 나오도록 기본점을 둔다.
 *   20 + min(12, 1.5·log2(1+인용)) + 최근 12개월 2점 + 공개 논문 1점   →  인용 10회 ≈ 25, 100회 ≈ 30, 250회 ≈ 32 */
export function citationScore(w: Pick<OaWork, "cited_by" | "published" | "is_oa">, today: string): number {
  const cite = Math.min(12, 1.5 * Math.log2(1 + Math.max(0, w.cited_by)));
  let recent = 0;
  if (w.published) {
    const days = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${w.published}T00:00:00Z`)) / 86_400_000;
    if (days <= 365) recent = 2;
  }
  return Math.round((20 + cite + recent + (w.is_oa ? 1 : 0)) * 100) / 100;
}
