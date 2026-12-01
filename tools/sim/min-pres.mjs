import assert from "node:assert/strict";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const M = await import("../../app/public/js/ministry.js");
const P = await import("../../app/public/js/president.js");
const { krMinisterStories, PRES_OFFER_WEEK, PRES_RUMOR_WEEK } = await import("../../app/public/js/kr-minister-stories.js");
const { setNation } = await import("../../app/public/js/staff.js");
setNation("kr");

/* 구조 검증 */
const list = krMinisterStories(() => {}, () => {}, () => {});
const ids = new Set();
for (const d of list) {
  assert.ok(!ids.has(d[0]), `중복 ${d[0]}`); ids.add(d[0]);
  assert.ok(d[3].length >= 2 && d[3].every((o) => o.length === 3 && typeof o[2] === "function"), `${d[0]} 선택지`);
}
for (const d of list) for (const o of d[3]) { const m = { budget: 5000, support: 60, fx: [], queue: [], week: 3, notes: [], headlines: [] }; o[2](m); assert.ok(Number.isFinite(m.support) && Number.isFinite(m.budget), `${d[0]}/${o[0]} 수치`); }
console.log(`장관 스토리 ${list.length}건 구조 검증 통과`);

/* 수락 경로: 18주차에 오퍼가 뜨고, 수락하면 사퇴 → 대선 준비 */
function run(choice) {
  store.clear();
  M.minStart("테스트");
  let seenOffer = false, seenRumor = false, guard = 0;
  while (guard++ < 200) {
    let m = M.minState(); if (m.retired) break;
    for (const id of [...m.docket]) {
      if (id === "kms_rumor") seenRumor = true;
      if (id === "kms_offer") { seenOffer = true; assert.equal(m.week, PRES_OFFER_WEEK); const r = M.minClick(`dk:${id}:${choice}`); if (choice === 0) { assert.ok(r.retire, "사퇴 이임식"); return { m: M.minState(), seenOffer, seenRumor }; } continue; }
      M.minClick(`dk:${id}:0`);
    }
    m = M.minState(); if (m.retired) break;
    M.minClick("next");
  }
  return { m: M.minState(), seenOffer, seenRumor };
}
for (const ch of [0, 1, 2]) {
  const { m, seenOffer, seenRumor } = run(ch);
  assert.ok(seenOffer && seenRumor, `오퍼·소문 노출 (선택 ${ch})`);
  if (ch === 0) {
    assert.ok(m.retired && m.term.early && !m.term.ok && m.week <= PRES_OFFER_WEEK + 1, "중도 사퇴");
    const S = P.presStart("테스트"); assert.equal(S.stage, "pro"); assert.ok(S.fame >= 15);
    console.log(`수락: ${m.week}주차 사퇴 · 인지도 ${S.fame} → 대선 프롤로그 진입`);
  } else {
    assert.ok(m.retired && !m.term.early, "임기 완수");
    console.log(`선택 ${ch}: 임기 ${m.week - 1}주 완수 후 종료 (출마는 임기 후 버튼으로 가능)`);
  }
}
console.log("국방부장관 → 대선 출마 제안 검증 통과");
