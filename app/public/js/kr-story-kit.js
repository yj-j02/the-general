/* 한국군 편 보직별·계급별 결재 이야기를 짧게 쓰기 위한 도우미.
 * 이벤트 형식은 duty.js의 EVENTS와 같다:
 *   [id, svc('all'|'army'|'navy'|'air'), 최소계급, 최대계급, 제목, 설명, [[선택지, 효과문구, XP, 평정점수, 사기, 평판, 헤드라인], ...]]
 * 계급 번호: 0 소위 · 1 중위 · 2 대위 · 3 소령 · 4 중령 · 5 대령 · 6 준장 · 7 소장 · 8 중장 · 9 대장
 * 여기 나오는 부대·인물·사건은 모두 게임용 가상 설정이다. */
const letterOf = (sc) => (sc >= 90 ? "S" : sc >= 86 ? "A+" : sc >= 80 ? "A" : sc >= 75 ? "B+" : sc >= 66 ? "B" : sc >= 55 ? "C+" : "C");
const sign = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
/** o = [선택지, XP, 평정점수, 사기, 평판, 헤드라인, (덧붙일 말)] */
const opt = ([label, xp, sc, mor, rep, hl, note, meta], raw = false) => [
  label,
  `평정 ${letterOf(sc)} · 경험치 +${xp}${mor ? ` · 사기 ${sign(mor)}` : ""}${rep >= 5 || rep <= -4 ? ` · 평판 ${sign(rep)}` : ""}${meta?.risk ? ` · 위험 ${Math.round(meta.risk * 100)}%` : ""}${note ? ` · ${note}` : ""}`,
  xp, sc, mor, rep, hl,
  raw ? { raw: true, ...(meta || {}) } : { hint: "", ...(meta || {}) },
];
/* 병과·계급·보직 이야기: 선택지 순서의 의미(강경·균형·보수)를 쓰지 않고 쓴 그대로 평가한다 (hint 비움) */
export const ev = (id, svc, lo, hi, title, desc, opts) => [id, svc, lo, hi, title, desc, opts.map((o) => opt(o))];
/** 연쇄 이야기: 선택마다 값이 그대로 적용되고, meta로 위험·후속 안건·관계를 지정한다.
 *  meta = { hint: 버튼 아래 한 줄, risk: 0~1 실패 확률, fail: { sc, xp, mor, rep, hl }, set: { 플래그 }, next: [후속 id, 몇 주 뒤], nextFail: [id, 주], rel: { 인물: 변화 } } */
export const evc = (id, svc, lo, hi, title, desc, opts) => [id, svc, lo, hi, title, desc, opts.map((o) => opt(o, true))];
