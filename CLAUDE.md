# ian 저장소 안내

이 저장소는 성격이 다른 두 가지가 함께 있는 모노레포다.

- `hr-daily/` — 운영 중인 서비스 DailyHR (https://dailyhr.co.kr). main 에 푸시하면 Vercel 이 `hr-daily/api` 와 `hr-daily/web` 을 자동 배포한다. `hr-daily/` 바깥만 바뀐 커밋은 배포를 건너뛴다 (Vercel 프로젝트 설정의 Ignored Build Step 이 `hr-daily/api`, `hr-daily/web` 의 변경 여부를 보고 결정한다). 설계·운영 메모는 `hr-daily/README.md`, `hr-daily/SPEC.md`, `hr-daily/scripts/README.md` 에 있다.
- 나머지 폴더 — 이안이의 게임 프로젝트(정적 HTML).

## 규칙

- **zolaman3d 는 2026-12-27 에 별도 저장소 `ryuianworld-create/zolaman3d` 로 옮겼다.** 이 저장소에 `zolaman3d/` 폴더를 다시 만들거나 zolaman3d 코드를 커밋하지 말 것. zolaman3d 작업은 그 저장소를 선택한 세션에서 한다.
- 게임 작업은 `hr-daily/` 를 건드리지 않는다. hr-daily 작업은 게임 폴더를 건드리지 않는다.
- 한 커밋에는 한 프로젝트의 변경만 담는다. 커밋 메시지는 `hr-daily:`, `snake-game:` 처럼 프로젝트 이름으로 시작한다.
