// 홈(저널) 화면 전용 헬퍼. 날짜 표기와 출처 소개.
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** "2026-10-24" → "2026년 10월 24일 금요일" */
export function longDateKo(d: string | null | undefined): string {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  const w = WEEKDAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
  return `${y}년 ${m}월 ${day}일 ${w}요일`;
}

/** "2026-10-24" → "Oct 24, 2026" */
export function longDateEn(d: string | null | undefined): string {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return "";
  const [y, m, day] = d.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export type SourceInfo = { name: string; kind: "paper" | "article"; desc: string; home: string };

/** 수집 소스 소개. 논문 학술지는 api/src/lib/openalex.ts 의 OA_JOURNALS 와 같은 목록·순서다. */
export const SOURCES: SourceInfo[] = [
  { name: "Human Resource Management", kind: "paper", desc: "Wiley · HR 분야 대표 학술지. 전략적 HRM·인재관리 실증 연구", home: "https://onlinelibrary.wiley.com/journal/1099050x" },
  { name: "Human Resource Management Journal", kind: "paper", desc: "Wiley · 고용관계와 HR 실천의 접점", home: "https://onlinelibrary.wiley.com/journal/17488583" },
  { name: "Human Resource Management Review", kind: "paper", desc: "Elsevier · HRM 이론·리뷰 논문", home: "https://www.sciencedirect.com/journal/human-resource-management-review" },
  { name: "The International Journal of Human Resource Management", kind: "paper", desc: "Taylor & Francis · 국제·비교 HRM", home: "https://www.tandfonline.com/journals/rijh20" },
  { name: "Personnel Psychology", kind: "paper", desc: "Wiley · 선발·평가·교육훈련의 실증 연구", home: "https://onlinelibrary.wiley.com/journal/17446570" },
  { name: "Personnel Review", kind: "paper", desc: "Emerald · HR 실무와 연구의 연결", home: "https://www.emerald.com/insight/publication/issn/0048-3486" },
  { name: "Journal of Applied Psychology", kind: "paper", desc: "APA · 산업·조직심리 최상위 학술지", home: "https://www.apa.org/pubs/journals/apl" },
  { name: "Journal of Organizational Behavior", kind: "paper", desc: "Wiley · 조직행동. 몰입·리더십·팀·웰빙", home: "https://onlinelibrary.wiley.com/journal/10991379" },
  { name: "Journal of Occupational and Organizational Psychology", kind: "paper", desc: "Wiley · 직무·조직 심리", home: "https://bpspsychub.onlinelibrary.wiley.com/journal/20448325" },
  { name: "Human Relations", kind: "paper", desc: "Sage · 일과 조직의 사회과학", home: "https://journals.sagepub.com/home/hum" },
  { name: "The Leadership Quarterly", kind: "paper", desc: "Elsevier · 리더십 연구", home: "https://www.sciencedirect.com/journal/the-leadership-quarterly" },
  { name: "Journal of Management", kind: "paper", desc: "Sage · 경영 일반. 사람·조직 주제 논문만 선별", home: "https://journals.sagepub.com/home/jom" },
  { name: "Academy of Management Journal", kind: "paper", desc: "AOM · 경영학 최상위 실증 학술지. 사람·조직 주제만 선별", home: "https://journals.aom.org/journal/amj" },
  { name: "Academy of Management Annals", kind: "paper", desc: "AOM · 경영학 리뷰 논문. 사람·조직 주제만 선별", home: "https://journals.aom.org/journal/annals" },
  { name: "AIHR", kind: "article", desc: "Academy to Innovate HR · 실무 가이드 (자격증·강좌·템플릿 모음 글은 제외)", home: "https://www.aihr.com/" },
  { name: "Josh Bersin", kind: "article", desc: "HR 테크·인재 전략 분석가의 리서치 노트", home: "https://joshbersin.com/" },
];
