/** Shipyard economy — the same rules the server room enforces (generated alongside src/logic.js). */
// ── shipyard economy (shared verbatim by the server room and the client) ──
const ECON_SHIPS = {
  fletcher: { tier: 1, price: 9000, rank: 0 },
  cleveland: { tier: 2, price: 18000, rank: 0 },
  colorado: { tier: 3, price: 30000, rank: 0 },
  baltimore: { tier: 3, price: 32000, rank: 1 },
  northcarolina: { tier: 4, price: 56000, rank: 3 },
  iowa: { tier: 5, price: 95000, rank: 5 },
};
/** The commander's rank (US Navy officer grades), earned with experience. */
const ECON_RANKS = ["소위", "중위", "대위", "소령", "중령", "대령", "준장", "소장", "중장", "대장", "원수"];
const ECON_RANK_XP = [0, 4200, 9500, 16500, 26000, 38000, 53000, 72000, 96000, 126000, 165000]; /* 소위 → 원수: 한 계급당 최소 10~14주 복무 기준 */
function econRank(xp) { let r = 0; for (let i = 0; i < ECON_RANK_XP.length; i++) if (xp >= ECON_RANK_XP[i]) r = i; return r; }
const ECON_MISSIONS = ["fleet", "convoy", "raid", "modern"];
const ECON_PARTS = ["engine", "fc", "gun", "armor"];
const ECON_MAX_LV = 3;
/** Admin code check: only a SHA-256 digest of the code ships with the game (the code itself is not stored anywhere in this repository). */
function sha256hex(msg) {
  const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const bytes = Array.from(new TextEncoder().encode(msg)), len = bytes.length;
  bytes.push(0x80); while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor((len * 8) / 0x100000000), lo = (len * 8) >>> 0;
  for (const w of [hi, lo]) for (let i = 3; i >= 0; i--) bytes.push((w >>> (i * 8)) & 255);
  const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < bytes.length; off += 64) {
    const w = new Array(64);
    for (let i = 0; i < 16; i++) w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
    for (let i = 16; i < 64; i++) { const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
  }
  return H.map((v) => v.toString(16).padStart(8, "0")).join("");
}
const ECON_ADMIN = "75feec60897a0bcdfdcec27de114481571cc063086da40b3153803c11ce3c61b";
const econIsAdminCode = (code) => typeof code === "string" && code.length <= 64 && sha256hex("steeltide-admin:" + code.trim().toUpperCase()) === ECON_ADMIN;
function econPartCost(ship, part, lv) {
  return Math.round((1200 + 800 * ECON_SHIPS[ship].tier) * (lv + 1) * (part === "gun" ? 1.25 : 1));
}
function econNewProfile() {
  return { money: 8000, xp: 0, owned: ["colorado"], ship: "colorado", upg: { colorado: { engine: 0, fc: 0, gun: 0, armor: 0 } },
    battles: 0, wins: 0, shots: 0, hits: 0, bestSeconds: null, last: null };
}
/** A record written by an older version of the game becomes a fresh profile that keeps its battle record. */
function econProfile(state) {
  if (state && state.profile) return state.profile;
  const p = econNewProfile();
  if (state) for (const k of ["battles", "wins", "shots", "hits", "bestSeconds"]) if (state[k] !== undefined) p[k] = state[k];
  return p;
}
function econReward(a) {
  const k = (0.7 + 0.15 * a.tier) * (a.won && a.mission && a.mission !== "fleet" ? 1.3 : 1), planes = a.planes || 0, caps = a.caps || 0;
  const money = ((a.won ? 2600 : 700) + a.hits * 120 + a.bombs * 400 + Math.min(a.bullets, 400) * 4 + planes * 150 + caps * 1800 + (a.won ? Math.max(0, 1500 - a.seconds * 3) : 0)) * k;
  const xp = ((a.won ? 300 : 90) + a.hits * 15 + a.bombs * 40 + planes * 25 + caps * 120) * k;
  return { money: Math.round(money * (a.ngPay ? 1.5 : 1)), xp: Math.round(xp * (a.ngXp ? 1.43 : 1)) }; /* 2회차 특전 */
}
const econInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
/** null when the action is legal for this profile, otherwise the reason. */
function econCheck(p, a) {
  if (!a || typeof a !== "object") return "bad action";
  if (a.kind === "result") {
    if (typeof a.won !== "boolean") return "won must be boolean";
    if (!econInt(a.shots, 0, 5000) || !econInt(a.hits, 0, a.shots) || !econInt(a.seconds, 1, 36000)) return "result out of range";
    if (!econInt(a.tier, 1, 5) || !econInt(a.bombs, 0, 20) || !econInt(a.bullets, 0, 20000)) return "result out of range";
    if (a.planes !== undefined && !econInt(a.planes, 0, 200)) return "result out of range";
    if (a.caps !== undefined && !econInt(a.caps, 0, 10)) return "result out of range";
    if ((a.ngPay !== undefined && a.ngPay !== 1) || (a.ngXp !== undefined && a.ngXp !== 1)) return "result out of range";
    if (a.mission !== undefined && ECON_MISSIONS.indexOf(a.mission) < 0) return "unknown mission";
    return null;
  }
  if (a.kind === "buy") {
    if (!ECON_SHIPS[a.ship]) return "unknown ship";
    if (p.owned.indexOf(a.ship) >= 0) return "already owned";
    if (!p.admin && Math.max(0, econRank(p.xp) - 3) < ECON_SHIPS[a.ship].rank) return "rank too low";
    if (!p.admin && p.money < ECON_SHIPS[a.ship].price) return "not enough credits";
    return null;
  }
  if (a.kind === "admin") return econIsAdminCode(a.code) ? null : "bad code";
  if (a.kind === "adminOff") return null;
  if (a.kind === "setxp") return p.admin && econInt(a.xp, 0, 10000000) ? null : "admin only"; /* admin: jump to any rank for testing */
  if (a.kind === "select") return p.owned.indexOf(a.ship) >= 0 ? null : "not owned";
  if (a.kind === "upgrade") {
    if (p.owned.indexOf(a.ship) < 0) return "not owned";
    if (ECON_PARTS.indexOf(a.part) < 0) return "unknown part";
    const lv = p.upg[a.ship][a.part];
    if (lv >= ECON_MAX_LV) return "max level";
    if (!p.admin && p.money < econPartCost(a.ship, a.part, lv)) return "not enough credits";
    return null;
  }
  return "unknown action";
}
function econApply(p, a) {
  const q = { ...p, owned: p.owned.slice(), upg: { ...p.upg } };
  if (a.kind === "result") {
    const r = econReward(a);
    q.money += r.money; q.xp += r.xp; q.battles += 1; q.wins += a.won ? 1 : 0; q.shots += a.shots; q.hits += a.hits;
    if (a.won && (q.bestSeconds === null || a.seconds < q.bestSeconds)) q.bestSeconds = a.seconds;
    q.last = { ...r, won: a.won };
  } else if (a.kind === "buy") {
    if (!q.admin) q.money -= ECON_SHIPS[a.ship].price; q.owned.push(a.ship); q.upg[a.ship] = { engine: 0, fc: 0, gun: 0, armor: 0 }; q.ship = a.ship;
  } else if (a.kind === "setxp") {
    q.xp = a.xp;
  } else if (a.kind === "admin") {
    q.admin = true;
  } else if (a.kind === "adminOff") {
    q.admin = false;
  } else if (a.kind === "select") {
    q.ship = a.ship;
  } else if (a.kind === "upgrade") {
    const lv = q.upg[a.ship][a.part];
    if (!q.admin) q.money -= econPartCost(a.ship, a.part, lv); q.upg[a.ship] = { ...q.upg[a.ship], [a.part]: lv + 1 };
  }
  return q;
}

export { sha256hex, econIsAdminCode, ECON_SHIPS, ECON_RANKS, ECON_RANK_XP, econRank, ECON_PARTS, ECON_MAX_LV, econPartCost, econNewProfile, econProfile, econReward, econCheck, econApply };
