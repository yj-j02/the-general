import assert from "node:assert/strict";
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
globalThis.sessionStorage = globalThis.localStorage;
const duty = await import("../../app/public/js/duty.js");
const { postRole } = duty;
assert.equal(postRole("신병교육대 교관"), "train");
assert.equal(postRole("육군보병학교 교관"), "train");
assert.equal(postRole("군수사령관"), "log");
assert.equal(postRole("육군본부 작전참모"), "staff");
assert.equal(postRole("보병사단장"), "cmd");
assert.equal(postRole("제2함대사령관"), "cmd");
assert.equal(postRole("육군교육사령관"), "train");
// 교관 보직은 전투 위기를 받지 않는다
for (let i = 0; i < 40; i++) {
  const d = duty.nextDutyWeek("army", 3, "신병교육대 교관");
  assert.equal(d.crisis, null, "train post must not receive combat crisis");
}
const { lockedOut } = await import("../../app/public/js/staff.js");
console.log("post-role/crisis/lock checks passed", lockedOut("군수사령관"));
