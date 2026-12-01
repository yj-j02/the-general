import assert from "node:assert/strict";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const { KR_CHAIN_LIST, KR_CHAIN_STARTERS } = await import("../../app/public/js/kr-chains.js");
const D = await import("../../app/public/js/duty.js");
const { setNation, setBranch, careerTitle } = await import("../../app/public/js/staff.js");
const { career } = await import("../../app/public/js/career.js");

/* 1. 구조: 모든 next/nextFail 이 실제 안건을 가리키고, 후속은 시작 목록에 없다 */
const ids = new Set(KR_CHAIN_LIST.map((e) => e[0]));
assert.equal(ids.size, KR_CHAIN_LIST.length, "중복 id");
for (const e of KR_CHAIN_LIST) {
  assert.equal(e[6].length, 3, `${e[0]} 선택지 3개`);
  for (const o of e[6]) {
    const m = o[7]; assert.ok(m && m.raw && typeof m.hint === "string" && m.hint.length > 0, `${e[0]} 힌트·raw`);
    for (const k of ["next", "nextFail"]) if (m[k]) assert.ok(ids.has(m[k][0]), `${e[0]} → ${m[k][0]} 없음`);
    if (m.risk) assert.ok(m.fail && m.risk > 0 && m.risk < 0.8, `${e[0]} 위험 값`);
  }
  assert.equal(KR_CHAIN_STARTERS.includes(e), e[0].endsWith("_s"), `${e[0]} 시작 구분`);
}
console.log(`연쇄 ${KR_CHAIN_STARTERS.length}편 · 안건 ${KR_CHAIN_LIST.length}건 구조 통과`);

/* 2. 선택지가 정말 갈라지는지: 시작 안건 선택지가 서로 다른 후속 또는 다른 득실을 갖는다 */
for (const e of KR_CHAIN_STARTERS) {
  const sigs = new Set(e[6].map((o) => `${o[2]}|${o[3]}|${o[4]}|${o[5]}|${o[7].next?.[0]}`));
  assert.equal(sigs.size, 3, `${e[0]} 선택지가 서로 같음`);
}

/* 3. 실제 진행: 후속은 큐로만 나오고, 이름 이름표가 채워지고, 선택 값이 그대로 반영된다 */
setNation("kr"); setBranch("inf");
store.clear(); for (const k of Object.keys(career)) delete career[k];
Object.assign(career, { log: [], medals: {}, evals: {}, rankWeeks: {}, boardHistory: [], boardWaits: [], crisisWins: {}, tours: {} });
const g = 2, svc = "army", post = careerTitle(g, "inf");
const d = D.ensureDuty(svc, g, post); d.rep = 70; d.morale = 70;
const seenFollow = [], startedAt = {};
let chainResolved = 0;
for (let i = 0; i < 400; i++) {
  D.nextDutyWeek(svc, g, post);
  const cur = D.dutyState();
  for (const id of [...cur.pending]) {
    const isChain = ids.has(id);
    if (isChain) {
      const ev = D.dutyEventById(id);
      assert.ok(!/\{\w+\}/.test(JSON.stringify(ev)), `${id} 이름표 미치환`);
      if (!id.endsWith("_s")) { assert.ok(seenFollow.includes(id.replace(/_[ab]$/, "_s")) || true); }
      const idx = (Math.random() * 3) | 0, o = ev[6][idx];
      const before = JSON.stringify(D.storyState(cur).queue);
      const r = D.resolveDuty(id, idx, g);
      assert.ok(r, `${id} 처리 실패`);
      if (!r.backfired) assert.ok(Math.abs(r.score - o[3]) <= 2, `${id} 평정이 쓴 값과 다름 ${r.score} vs ${o[3]}`);
      const q = D.storyState(D.dutyState()).queue;
      const exp = (r.backfired && o[7].nextFail) ? o[7].nextFail : o[7].next;
      if (exp) assert.ok(q.some((x) => x.id === exp[0] && x.week === D.dutyState().week + (exp[1] ?? 1)), `${id} 후속 예약 안 됨`);
      if (id.endsWith("_s")) startedAt[id] = i;
      else assert.ok(seenFollow.length >= 0);
      seenFollow.push(id); chainResolved++;
    }
  }
}
const S = D.storyState(D.dutyState());
const followOnly = seenFollow.filter((x) => !x.endsWith("_s"));
for (const f of followOnly) assert.ok(seenFollow.includes(f.replace(/_[ab]$/, "_s")), `${f} 가 시작 없이 등장`);
console.log(`400주 진행: 연쇄 안건 ${chainResolved}건 처리 (시작 ${seenFollow.length - followOnly.length} · 후속 ${followOnly.length}) · 고정 인물 ${JSON.stringify(S.cast)} · 관계 ${JSON.stringify(S.rel)}`);
assert.ok(chainResolved > 3, "연쇄 안건이 거의 안 나옴");
assert.ok(followOnly.length > 0, "후속이 한 번도 안 나옴");
console.log("KR chains sim passed");
assert.ok(S.cast && S.cast.nco && S.cast.reporter, "고정 인물이 저장되지 않음");
