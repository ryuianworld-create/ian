"use client";
// 상세 = 읽기 화면. 왼쪽 읽기 칼럼(요약 → 핵심 포인트 → 고정 섹션) + 오른쪽 사이드바(목차·단어).
// 섹션은 모두 같은 모양(제목 · 한두 문장 · 불릿)으로 보여 주고, 마지막 "HR 시사점"만 강조 상자로 둔다.
import Link from "next/link";
import { AREAS } from "@/lib/areas";
import { useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Article } from "@/lib/types";
import { stripTags } from "@/lib/format";
import { longDateEn, longDateKo } from "@/lib/journal";
import { LangToggle, useLang } from "./useLang";
import { sayWord } from "@/lib/tts";
import { WordPopup, useWordPopup } from "./WordPopup";

function esc(s: string) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const isTakeaway = (h: { ko: string; en: string }) => /시사점/.test(h.ko) || /takeaway/i.test(h.en);

/** 상세 섹션 HTML. 섹션마다 <section class="sec"> 로 감싸고(마지막 HR 시사점은 .take), h3 에 목차용 id 를 단다. 단어 툴팁은 본문의 .vw span 을 쓴다. */
function detailHtml(article: Article): string {
  return article.detail
    .map(
      (s, i) =>
        `<section class="sec${isTakeaway(s.h) ? " take" : ""}">` +
        `<h3 id="sec-${i}"><span class="l-ko">${esc(s.h.ko)}</span><span class="l-en">${esc(s.h.en)}</span></h3>` +
        `<div class="l-ko">${s.body.ko}</div><div class="l-en">${s.body.en}</div>` +
        `</section>`,
    )
    .join("");
}

export function ArticleView({ article }: { article: Article }) {
  const router = useRouter();
  const [lang, setLang] = useLang();
  const detailRef = useRef<HTMLDivElement>(null);
  const html = useMemo(() => detailHtml(article), [article]);
  const pop = useWordPopup(detailRef, article.vocab);
  const vocabHref = (w?: string) =>
    `/vocab?article=${encodeURIComponent(article.id)}${w ? `&w=${encodeURIComponent(w)}` : ""}`;

  return (
    <div className="jr jr-read" data-lang={lang}>
      <div className="jr-issue">
        <span className="eyebrow">
          <Link href="/" className="crumb">
            ← 오늘의 호
          </Link>
          <span className="sep">·</span>
          Issue · {article.featured_date}
        </span>
        <span className="jr-date">
          <span className="l-ko">{longDateKo(article.featured_date)}</span>
          <span className="l-en">{longDateEn(article.featured_date)}</span>
        </span>
      </div>

      <header className="jr-readhead">
        <div className="jr-meta">
          <span className={`kind ${article.kind}`}>{article.kind === "paper" ? "논문" : "아티클"}</span>
          {article.area ? (
            <span className="tag team" style={{ background: AREAS[article.area].soft, color: AREAS[article.area].color, borderColor: AREAS[article.area].color }} title={AREAS[article.area].en}>
              {AREAS[article.area].ko}
            </span>
          ) : null}
          {article.area2 ? (
            <span className="tag team" style={{ background: AREAS[article.area2].soft, color: AREAS[article.area2].color, borderColor: AREAS[article.area2].color }} title={AREAS[article.area2].en}>
              {AREAS[article.area2].ko}
            </span>
          ) : null}
          {article.category ? <span className="tag">{article.category}</span> : null}
          <span className="src">{article.source_name}</span>
          {article.cited_by != null ? (
            <>
              <span className="dot">·</span>
              <span className="src" title="OpenAlex 기준, 수집 시점의 인용 수">인용 {article.cited_by.toLocaleString()}회</span>
            </>
          ) : null}
        </div>
        <h1 className="jr-title">{article.title}</h1>
        <div className="jr-actions">
          <Link href={vocabHref()} className="btn primary">
            단어 {article.vocab.length}개 외우기
          </Link>
          <a href={article.url} target="_blank" rel="noopener noreferrer" className="btn">
            원문 보기 ↗
          </a>
        </div>
      </header>

      <div className="jr-readgrid">
        <article className="jr-readmain">
          <div className="jr-sumhead">
            <span className="eyebrow">{lang === "ko" ? "요약" : "Summary"}</span>
            <LangToggle lang={lang} onChange={setLang} />
          </div>
          {article.basis === "abstract" ? (
            <p className="jr-basis" role="note">
              <b>초록 기반 요약</b>
              <span className="l-ko"> · 이 글은 논문의 초록만 읽고 작성했습니다. 연구 방법·표본·세부 수치는 원문에서 확인하세요.</span>
              <span className="l-en"> · Written from the paper&apos;s abstract only. Check the original for methods, sample and detailed figures.</span>
            </p>
          ) : null}
          <p className="jr-lead l-ko">{stripTags(article.summary.ko)}</p>
          <p className="jr-lead l-en">{stripTags(article.summary.en)}</p>

          {article.findings.length ? (
            <section className="jr-points" aria-label="핵심 포인트">
              <span className="eyebrow">{lang === "ko" ? "핵심 포인트" : "Key points"}</span>
              <ol>
                {article.findings.slice(0, 4).map((f, i) => (
                  <li key={i}>
                    <b className="k l-ko">{f.k.ko}</b>
                    <b className="k l-en">{f.k.en}</b>
                    <span className="v l-ko">{stripTags(f.ko)}</span>
                    <span className="v l-en">{stripTags(f.en)}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {article.detail.length ? (
            <section className="jr-body" aria-label="상세">
              <div className="jr-sumhead">
                <span className="eyebrow">{lang === "ko" ? "자세히 읽기" : "In depth"}</span>
              </div>
              <div ref={detailRef} className="jr-detail" dangerouslySetInnerHTML={{ __html: html }} />
            </section>
          ) : null}

          <p className="jr-srcnote">
            원문은 저장하지 않습니다. 위 요약과 단어는 이 글을 읽고 작성한 것이며, 전문은{" "}
            <a href={article.url} target="_blank" rel="noopener noreferrer">
              {article.source_name} 원문
            </a>
            {article.published ? `(${article.published} 게재)` : ""}에서 보세요.
          </p>
        </article>

        <aside className="jr-readside">
          {article.detail.length ? (
            <nav className="jr-box soft" aria-label="목차">
              <span className="eyebrow">{lang === "ko" ? "목차" : "Contents"}</span>
              <ol className="jr-toc">
                {article.detail.map((s, i) => (
                  <li key={i}>
                    <a href={`#sec-${i}`}>
                      <span className="l-ko">{s.h.ko}</span>
                      <span className="l-en">{s.h.en}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <div className="jr-box">
            <div className="jr-boxhead">
              <span className="eyebrow">{lang === "ko" ? "이 글의 단어" : "Vocabulary"}</span>
              <Link href={vocabHref()} className="more">
                단어장 →
              </Link>
            </div>
            <ol className="jr-vocab">
              {article.vocab.map((v) => (
                <li key={v.w}>
                  <Link href={vocabHref(v.w)}>
                    <span className="w">{v.w}</span>
                    <span className="pos">{v.pos}</span>
                    <span className="ko">{v.ko.split(" — ")[0]}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
          <div className="jr-box soft">
            <span className="eyebrow">읽는 방법</span>
            <ul className="jr-tips">
              <li>
                <b>한글 ⇄ ENG</b> 같은 내용을 두 언어로 바꿔 읽습니다.
              </li>
              <li>
                <b>점선 단어</b> 누르면 뜻·발음, 바로 단어장으로.
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {pop.popup ? (
        <WordPopup
          item={pop.popup.item}
          anchor={pop.popup.anchor}
          onSay={() => sayWord(pop.popup!.item.w, stripTags(pop.popup!.item.ex))}
          onGo={() => {
            const w = pop.popup!.item.w;
            pop.close();
            router.push(vocabHref(w));
          }}
          onEnter={pop.keepOpen}
          onLeave={pop.scheduleClose}
        />
      ) : null}
    </div>
  );
}
