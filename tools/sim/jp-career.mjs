import assert from "node:assert/strict";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
globalThis.sessionStorage = globalThis.localStorage;
const { career } = await import("../../app/public/js/career.js");
const staffMod = await import("../../app/public/js/staff.js");
const { setNation, setBranch, careerTitle, staff, curBranches, flagPostsForTrack, altPostsFor, hardPostsFor } = staffMod;
const { recordEval, addRankWeek, minWeeks, minBattles } = await import("../../app/public/js/service.js");
const { preview, settle, automaticCaptain } = await import("../../app/public/js/promotion-board.js");
const { ensureDuty, nextDutyWeek, dutyState, saveDuty, postRole } = await import("../../app/public/js/duty.js");
const lang = await import("../../app/public/js/lang.js");
const { commissionRoutes } = await import("../../app/public/js/service-rules.js");

const RANKS = ["3위", "2위", "1위", "3좌", "2좌", "1좌", "장보", "장", "장(총감급)", "막료장"];
const svcOf = { inf: "army", arm: "army", art: "army", eng: "army", sea: "navy", sub: "navy", mar: "navy", plt: "air", sam: "air", tac: "air" };

/* 1. 모든 병과: 소위→막료장 진급이 JP 보직·심사 규칙으로 끝까지 되는가 */
for (const br of Object.keys(svcOf)) {
  store.clear();
  for (const k of Object.keys(career)) delete career[k];
  Object.assign(career, { log: [], medals: { commend: 1, service: 1, inheon: 1, samil: 1, cheonsu: 1, eulji: 1 }, evals: {}, rankWeeks: {}, boardHistory: [], boardWaits: [], crisisWins: {}, tours: { cmd: true, joint: true, edu: true } });
  setNation("jp"); setBranch(br);
  staff.origin = br;
  assert.equal(curBranches()[br].t.length, 11, `${br} ladder length`);
  const sv = svcOf[br];
  const d = ensureDuty(sv, 0, careerTitle(0, br));
  d.rep = 88; d.morale = 84;
  let g = 0, turn = 1;
  while (g < 9) {
    const needW = minWeeks(g), needB = minBattles(g);
    for (let i = 0; i < needW; i++) { addRankWeek(g, 1); turn++; }
    for (let i = 0; i < needB; i++) recordEval(g, g < 6 ? 88 : 92);
    career.crisisWins[g] = g >= 6 ? 2 : 1; d.week = turn; saveDuty(d);
    const title = careerTitle(g, br);
    const pv = preview(g, g + 1, title, br, sv, d);
    if (!automaticCaptain(g)) assert.ok(pv.score >= pv.cutoff, `${br} ${RANKS[g]}→${RANKS[g + 1]} score ${pv.score} < cutoff ${pv.cutoff}`);
    const res = settle(g, g + 1, title, br, sv, pv.vacant?.[0]?.t);
    assert.ok(res?.passed, `${br} failed board at ${RANKS[g]}`);
    g++;
  }
  const flags = flagPostsForTrack(9, br, sv);
  assert.ok(flags.length >= 1, `${br} has flag posts at g9`);
  for (let gr = 0; gr < 9; gr++) assert.ok(Array.isArray(altPostsFor(br, gr)), "alt posts");
  assert.ok(hardPostsFor(sv, 3).length >= 1, "hard posts");
}
/* 2. 영·일 보직명: 한글이 남지 않아야 한다 */
for (const l of ["ja", "en"]) {
  lang.setLang(l);
  for (const b of Object.values(curBranches())) for (const t of b.t) assert.ok(!/[가-힣]/.test(lang.translatePost(t, l)), `${l}: ${t} -> ${lang.translatePost(t, l)}`);
}
lang.setLang("ko");
/* 3. 계급 이름 */
assert.equal(lang.jpRankName(0, "army", "ja"), "三等陸尉");
assert.equal(lang.jpRankName(9, "navy", "ja"), "海上幕僚長");
assert.equal(lang.jpRankName(10, "air", "ja"), "統合幕僚長");
/* 4. 교관 보직은 위기 없음 */
store.clear();
setNation("jp"); setBranch("inf");
for (let i = 0; i < 30; i++) assert.equal(nextDutyWeek("army", 3, "보통과 교육대 교관").crisis, null);
assert.equal(postRole("보통과 교육대 교관"), "train");
/* 5. 임관 구분 */
assert.equal(commissionRoutes(false, "inf", "army", "jp")[0].id, "academy");
assert.equal(commissionRoutes(false, "plt", "air", "jp")[0].id, "aviationAcademy");
/* 6. 동기 5명이 자위대 보직·일본식 이름으로 진급하는가 */
store.clear();
for (const k of Object.keys(career)) delete career[k];
Object.assign(career, { log: [], medals: {}, evals: {}, rankWeeks: { 0: 10, 1: 10, 2: 10 }, boardHistory: [], boardWaits: [], crisisWins: {}, tours: {} });
setNation("jp"); setBranch("plt");
const d2 = ensureDuty("air", 2, careerTitle(2, "plt"));
for (let t = 0; t < 130; t++) nextDutyWeek("air", 2, careerTitle(2, "plt"));
const fin = dutyState().rivals;
assert.equal(fin.length, 5);
for (const r of fin) { assert.ok(/[一-龥]/.test(r.name), `JP rival name ${r.name}`); if (!r.retired && r.g >= 6) assert.ok(r.post && !/참모총장|합동참모의장/.test(r.post), `rival post ${r.post}`); }
console.log("JP rivals:", fin.map((r) => `${r.name}/${RANKS[r.g]}/${r.retired ? "전역" : r.post}`).join(" | "));
console.log("JP career simulation passed");
