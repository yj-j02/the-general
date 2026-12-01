import assert from "node:assert/strict";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const { KR_BRANCH_STORIES, KR_RANK_STORIES, KR_STORY_LIST } = await import("../../app/public/js/kr-stories.js");
const { dutyEventById, ensureDuty, nextDutyWeek, dutyState } = await import("../../app/public/js/duty.js");
const { setNation, setBranch, careerTitle } = await import("../../app/public/js/staff.js");
const { career } = await import("../../app/public/js/career.js");

const ids = new Set();
for (const e of KR_STORY_LIST) {
  assert.ok(!ids.has(e[0]), `중복 id ${e[0]}`); ids.add(e[0]);
  assert.ok(["all", "army", "navy", "air"].includes(e[1]), `${e[0]} svc`);
  assert.ok(e[2] >= 0 && e[3] <= 9 && e[2] <= e[3], `${e[0]} 계급 범위`);
  assert.equal(e[6].length, 3, `${e[0]} 선택지 3개`);
  for (const o of e[6]) { assert.equal(o.length, 7); assert.ok(typeof o[0] === "string" && typeof o[1] === "string" && o[2] > 0 && o[3] >= 0 && o[3] <= 100, `${e[0]} 선택지 값`); }
  assert.equal(dutyEventById(e[0])?.[0], e[0], `${e[0]} 조회`);
}
console.log(`이야기 ${KR_STORY_LIST.length}건 (병과 ${Object.keys(KR_BRANCH_STORIES).length}개 · 계급 공통 ${KR_RANK_STORIES.length}건) 구조 검증 통과`);

/* 병과별·계급별 가용 수 */
const rows = [];
for (const [b, list] of Object.entries(KR_BRANCH_STORIES)) rows.push(`${b}: ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => list.filter((e) => g >= e[2] && g <= e[3]).length).join(" ")}`);
console.log("병과별 계급(0~9)별 이야기 수\n" + rows.join("\n"));
console.log("계급 공통: " + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((g) => KR_RANK_STORIES.filter((e) => g >= e[2] && g <= e[3]).length).join(" "));

/* 실제 주간 안건에 병과 이야기가 섞여 나오는지 */
setNation("kr");
for (const [br, g] of [["inf", 1], ["sub", 4], ["plt", 7], ["art", 9]]) {
  store.clear(); for (const k of Object.keys(career)) delete career[k];
  Object.assign(career, { log: [], medals: {}, evals: {}, rankWeeks: {}, boardHistory: [], boardWaits: [], crisisWins: {}, tours: {} });
  setBranch(br);
  const svc = KR_BRANCH_STORIES[br][0][1];
  const d = ensureDuty(svc, g, careerTitle(g, br));
  d.rep = 70; d.morale = 70;
  let hit = 0, total = 0, rank = 0;
  for (let i = 0; i < 120; i++) {
    nextDutyWeek(svc, g, careerTitle(g, br));
    for (const id of dutyState().pending || []) { total++; if (KR_BRANCH_STORIES[br].some((e) => e[0] === id)) hit++; if (KR_RANK_STORIES.some((e) => e[0] === id)) rank++; }
  }
  console.log(`${br}/계급${g}: 안건 ${total}건 중 병과 이야기 ${hit}건 · 계급 공통 ${rank}건`);
  assert.ok(hit > 0, `${br} 병과 이야기가 안 나옴`);
}
console.log("KR stories sim passed");
