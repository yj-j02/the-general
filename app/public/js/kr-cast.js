/* 한국군 편 고정 인물: 한 번 정해지면 커리어 내내 같은 이름으로 이야기에 나온다.
 * 이름·인물은 모두 가상이다. 직속 상관(bossFor)과 임관 동기(d.rivals)는 기존 시스템의 인물을 그대로 쓴다.
 * 이야기 글 안의 {boss} {peer} {peer2} {nco} {mentor} {sub} {reporter} {outlet} 이 이 이름으로 바뀐다. */
import { bossFor } from "./relations.js";

const SUR = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권", "황", "안", "송", "류", "홍"];
const GIV_M = ["민준", "서준", "도윤", "예준", "시우", "하준", "지호", "주원", "준우", "현우", "도현", "건우", "우진", "승현", "재윤", "태윤", "성민", "동혁", "상훈", "기태", "정민", "영진", "병철", "수호"];
const GIV_F = ["지민", "서연", "하윤", "수아", "지우", "채원", "유진", "소율", "다은", "예린"];
const OUTLET = ["한빛일보", "새벽신문", "누리뉴스", "푸른방송"];
const pick = (a) => a[(Math.random() * a.length) | 0];

/** 인물 역할 표: 이야기 글에서 쓰는 이름표와 설명 (관계 점수는 d.story.rel 에 쌓인다) */
export const CAST_ROLES = {
  nco: { label: "선임 부사관", note: "현장 경험이 많은 부사관. 장교의 첫 선생님" },
  mentor: { label: "선배 장교", note: "같은 병과 선배. 길을 먼저 간 사람" },
  sub: { label: "후임 장교", note: "내가 이끄는 젊은 장교" },
  reporter: { label: "기자", note: "군 담당 출입 기자" },
};

export function ensureCast(S) {
  if (S.cast) return S.cast;
  const used = new Set();
  const nm = (g) => { let n; do { n = pick(SUR) + pick(g); } while (used.has(n)); used.add(n); return n; };
  S.cast = { nco: nm(GIV_M), mentor: nm(GIV_M), sub: nm(Math.random() < 0.5 ? GIV_F : GIV_M), reporter: nm(Math.random() < 0.5 ? GIV_F : GIV_M), outlet: pick(OUTLET) };
  return S.cast;
}

/** 이야기 한 건의 모든 글(제목·상황·선택지·헤드라인)에서 {이름표}를 실제 이름으로 바꾼다 */
export function fillCast(e, d, grade, svc) {
  const dump = JSON.stringify(e);
  if (!dump.includes("{")) return e;
  const S = (d.story ??= { flags: {}, queue: [], rel: {}, seen: {} }), C = ensureCast(S);
  const rv = (d.rivals || []).filter((r) => r && !r.retired).map((r) => r.name);
  const boss = bossFor(Math.max(0, Math.min(9, grade | 0)), svc).name;
  const map = { boss, peer: rv[0] || "동기 장교", peer2: rv[1] || rv[0] || "동기 장교", nco: C.nco, mentor: C.mentor, sub: C.sub, reporter: C.reporter, outlet: C.outlet };
  const sub = (v) => (typeof v === "string" ? v.replace(/\{(\w+)\}/g, (m, k) => map[k] ?? m) : Array.isArray(v) ? v.map(sub) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sub(x)])) : v);
  return sub(e);
}
