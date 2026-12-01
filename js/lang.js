/* 언어 설정 (한국어 · English · 日本語)
 *  - getLang()/setLang(): 전체 화면 언어. 저장 키 steeltide:lang
 *  - L(ko, en, ja): 코드에서 3개 언어 문자열 선택
 *  - translatePost(koreanTitle, lang): 군 보직명(한국어 표기)을 영어·일본어로 변환 (한자어 기반 규칙 변환)
 *  - rankNames(nation, svc, lang): 계급명 배열
 *  - installDomI18n(): 정적 UI 문구를 사전으로 치환하고 동적으로 생기는 문구도 따라간다
 *  번역은 사전에 있는 문구만 바뀐다. 사전에 없는 긴 서사·이벤트 본문은 한국어 그대로 남는다(부분 지원). */
import { careerStorage } from "./characters.js";
import { JP_WORDS as JP_W } from "./jp-words.js";
import { KR_WORDS } from "./kr-words.js";
import { RULES } from "./lang-rules.js";
const JP_WORDS = { ...KR_WORDS, ...JP_W };

const KEY = "steeltide:lang";
export const LANGS = [["ko", "한국어", "KOR"], ["en", "English", "ENG"], ["ja", "日本語", "JPN"]];
let lang = "ko";
try {
  const saved = careerStorage.getItem(KEY) || localStorage.getItem(KEY);
  if (saved === "en" || saved === "ja" || saved === "ko") lang = saved;
  else if (careerStorage.getItem("steeltide:us-rank-language") === "ko") lang = "ko";
} catch {}
const listeners = new Set();
export const getLang = () => lang;
export const onLang = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export function setLang(next) {
  if (!["ko", "en", "ja"].includes(next) || next === lang) return;
  lang = next;
  try { careerStorage.setItem(KEY, next); localStorage.setItem(KEY, next); } catch {}
  try { document.documentElement.lang = next; } catch {}
  retranslateAll();
  for (const fn of listeners) try { fn(next); } catch {}
}
export const L = (ko, en, ja) => (lang === "en" ? en ?? ko : lang === "ja" ? ja ?? en ?? ko : ko);

/* ───────────── 계급 이름 ───────────── */
const KO_RANKS = ["소위", "중위", "대위", "소령", "중령", "대령", "준장", "소장", "중장", "대장", "원수"];
const JA_RANKS = ["少尉", "中尉", "大尉", "少佐", "中佐", "大佐", "准将", "少将", "中将", "大将", "元帥"];
const EN_RANKS = ["Second Lieutenant", "First Lieutenant", "Captain", "Major", "Lieutenant Colonel", "Colonel", "Brigadier General", "Major General", "Lieutenant General", "General", "Marshal"];
/* 자위대: 3등~1등 위/좌 · 장보 · 장 … 게임의 11단계에 맞춘 표기 (실제 자위대에는 장보·장·막료장만 있음) */
const JP_SVC = { army: ["陸", "육", "Ground"], navy: ["海", "해", "Maritime"], air: ["空", "공", "Air"], joint: ["", "", ""] };
export function jpRankName(g, svc = "army", l = lang) {
  const i = Math.max(0, Math.min(10, g));
  const [j, k, e] = JP_SVC[svc] || JP_SVC.army;
  const jaL = [`三等${j}尉`, `二等${j}尉`, `一等${j}尉`, `三等${j}佐`, `二等${j}佐`, `一等${j}佐`, `${j}将補`, `${j}将`, `${j}将`, `${j}上幕僚長`.replace("上", svc === "army" ? "上" : svc === "navy" ? "上" : "上"), "統合幕僚長"];
  jaL[9] = svc === "army" ? "陸上幕僚長" : svc === "navy" ? "海上幕僚長" : svc === "air" ? "航空幕僚長" : "幕僚長";
  jaL[8] = `${j}将(総監級)`;
  const koL = [`3${k}위`, `2${k}위`, `1${k}위`, `3${k}좌`, `2${k}좌`, `1${k}좌`, `${k}장보`, `${k}장`, `${k}장(총감급)`, svc === "army" ? "육상막료장" : svc === "navy" ? "해상막료장" : svc === "air" ? "항공막료장" : "막료장", "통합막료장"];
  const enL = ["Second Lt.", "First Lt.", "Captain", "Major", "Lt. Colonel", "Colonel", "Maj. Gen. equiv.", "Lt. Gen. equiv.", "General (Sr.)", "Chief of Staff", "Chief of Joint Staff"].map((x, n) => n < 3 ? `${e} ${x}` : x);
  return (l === "ja" ? jaL : l === "en" ? enL : koL)[i];
}
export const krRankName = (g, l = lang) => (l === "ja" ? JA_RANKS : l === "en" ? EN_RANKS : KO_RANKS)[Math.max(0, Math.min(10, g))];

/* ───────────── 보직명 변환 (한자어 규칙) ───────────── */
/* [한글 토큰, 영어, 일본어]  긴 토큰이 먼저 와야 한다 */
const POST_TOKENS = [
  ["합동참모의장", "Chairman, Joint Chiefs", "統合参謀本部議長"], ["합동참모차장", "Vice Chairman, Joint Chiefs", "統合参謀本部次長"], ["합동참모", "Joint Chiefs", "統合参謀"],
  ["육군참모총장", "Army Chief of Staff", "陸軍参謀総長"], ["해군참모총장", "Chief of Naval Operations", "海軍参謀総長"], ["공군참모총장", "Air Force Chief of Staff", "空軍参謀総長"],
  ["참모총장", "Chief of Staff", "参謀総長"], ["참모차장", "Vice Chief of Staff", "参謀次長"], ["참모장", "Chief of Staff", "参謀長"], ["작전참모", "Operations Officer (S3)", "作戦幕僚"], ["정보참모", "Intelligence Officer", "情報幕僚"], ["군수참모", "Logistics Officer", "後方幕僚"], ["항공참모", "Air Officer", "航空幕僚"], ["참모", "Staff Officer", "幕僚"],
  ["국방부장관", "Minister of National Defense", "国防大臣"], ["국방정보본부장", "Director, Defense Intelligence", "国防情報本部長"], ["국방정책실", "Defense Policy Bureau", "国防政策局"], ["국방시설본부장", "Director, Defense Facilities", "国防施設本部長"],
  ["사령관", "Commander", "司令官"], ["부사령관", "Deputy Commander", "副司令官"], ["사령부", "Command", "司令部"],
  ["군단장", "Corps Commander", "軍団長"], ["사단장", "Division Commander", "師団長"], ["여단장", "Brigade Commander", "旅団長"], ["연대장", "Regiment Commander", "連隊長"], ["대대장", "Battalion Commander", "大隊長"], ["중대장", "Company Commander", "中隊長"], ["소대장", "Platoon Leader", "小隊長"], ["분대장", "Squad Leader", "分隊長"],
  ["전단장", "Flotilla Commander", "戦隊司令"], ["함대사령관", "Fleet Commander", "艦隊司令官"], ["함장", "Commanding Officer", "艦長"], ["부함장", "Executive Officer", "副長"], ["전대장", "Wing/Squadron Group Commander", "群司令"], ["비행단장", "Wing Commander", "航空団司令"], ["비행대장", "Squadron Commander", "飛行隊長"], ["편대장", "Flight Leader", "編隊長"],
  ["학교장", "School Commandant", "学校長"], ["사관학교장", "Academy Superintendent", "校長"], ["사관학교", "Military Academy", "士官学校"], ["학교", "School", "学校"], ["교육사령관", "Training Command Commander", "教育訓練司令官"], ["교육", "Training", "教育"], ["교관", "Instructor", "教官"], ["신병교육대", "Recruit Training Center", "新兵教育隊"], ["훈련", "Training", "訓練"],
  ["처장", "Director", "部長"], ["과장", "Section Chief", "課長"], ["국장", "Bureau Director", "局長"], ["실장", "Office Director", "室長"], ["본부장", "Division Director", "本部長"], ["단장", "Group Commander", "団長"], ["부장", "Department Head", "部長"], ["관", "Officer", "官"],
  ["작전", "Operations", "作戦"], ["정보", "Intelligence", "情報"], ["군수", "Logistics", "後方"], ["정책", "Policy", "政策"], ["전략", "Strategy", "戦略"], ["기획", "Planning", "企画"], ["인사", "Personnel", "人事"], ["획득", "Acquisition", "調達"], ["전력", "Force Development", "戦力"],
  ["보병", "Infantry", "歩兵"], ["기갑", "Armor", "機甲"], ["기계화", "Mechanized", "機械化"], ["포병", "Artillery", "砲兵"], ["공병", "Engineer", "工兵"], ["특전", "Special Forces", "特殊作戦"], ["미사일", "Missile", "ミサイル"], ["방공", "Air Defense", "防空"], ["공중", "Air", "空中"], ["전투", "Combat", "戦闘"], ["해상", "Maritime", "海上"], ["잠수함", "Submarine", "潜水艦"], ["항공", "Aviation", "航空"], ["해병대", "Marine Corps", "海兵隊"], ["해군", "Navy", "海軍"], ["공군", "Air Force", "空軍"], ["육군", "Army", "陸軍"], ["합참", "Joint Staff", "統幕"], ["합동", "Joint", "統合"],
  ["소대", "Platoon", "小隊"], ["중대", "Company", "中隊"], ["대대", "Battalion", "大隊"], ["여단", "Brigade", "旅団"], ["사단", "Division", "師団"], ["군단", "Corps", "軍団"], ["함대", "Fleet", "艦隊"], ["전단", "Flotilla", "戦隊"], ["비행단", "Wing", "航空団"], ["비행대", "Squadron", "飛行隊"], ["함정", "Ship", "艦艇"], ["구축함", "Destroyer", "駆逐艦"], ["호위함", "Frigate", "護衛艦"], ["순양함", "Cruiser", "巡洋艦"], ["항모", "Carrier", "空母"], ["수상", "Surface", "水上"],
  ["부대", "Unit", "部隊"], ["본부", "Headquarters", "本部"], ["연합", "Combined", "連合"], ["한미", "ROK-US", "韓米"], ["지상", "Ground", "地上"], ["제2", "2nd", "第2"], ["총장", "Chief", "総長"], ["총감", "Commanding General", "総監"], ["장관", "Minister", "大臣"], ["차관", "Vice Minister", "次官"], ["수석", "Chief", "首席"], ["부", "Vice-", "副"],
  /* 자위대 용어 */
  ["통합막료장", "Chief of Joint Staff", "統合幕僚長"], ["육상막료장", "Chief of Staff, GSDF", "陸上幕僚長"], ["해상막료장", "Chief of Staff, MSDF", "海上幕僚長"], ["항공막료장", "Chief of Staff, ASDF", "航空幕僚長"],
  ["통합막료감부", "Joint Staff Office", "統合幕僚監部"], ["막료감부", "Staff Office", "幕僚監部"], ["막료", "Staff", "幕僚"], ["방면총감", "Army Commanding General", "方面総監"], ["방면대", "Regional Army", "方面隊"], ["방면", "Regional Army", "方面"], ["자위대", "Self-Defense Forces", "自衛隊"], ["보통과", "Infantry", "普通科"], ["특과", "Artillery", "特科"], ["시설과", "Engineer", "施設科"], ["호위", "Escort", "護衛"], ["고사", "Anti-Air", "高射"], ["경계관제", "Warning & Control", "警戒管制"], ["방위대신", "Minister of Defense", "防衛大臣"], ["방위부", "Defense Dept.", "防衛部"], ["방위", "Defense", "防衛"], ["장비", "Equipment", "装備"], ["자위함대", "Self-Defense Fleet", "自衛艦隊"], ["지구대", "District Force", "地方隊"], ["총대", "Fleet Air Force", "総隊"], ["항공총대", "Air Defense Command", "航空総隊"],
];
const ORD_EN = (n) => `${n}${["th", "st", "nd", "rd"][(n % 100 >= 11 && n % 100 <= 13) ? 0 : (n % 10 < 4 ? n % 10 : 0)]}`;
const postCache = new Map();
/* 단어 사전(JP_WORDS)에 있는 단어는 통째로 바꾸고, 없는 단어는 한자어 규칙(POST_TOKENS)으로 바꾼다 */
/* 복합어 분해: 사전에 있는 2글자 이상 단어로 최소 개수로 쪼개어 이어 붙인다. 완전히 쪼개지지 않으면 null */
const WORD_KEYS = Object.keys(JP_WORDS).filter((k) => k.length >= 2 && /^[가-힣]+$/.test(k));
const WORD_SET = new Set(WORD_KEYS);
function segmentWord(w, l) {
  if (!/^[가-힣]{3,}$/.test(w)) return null;
  const SUF = { 사: ["Command", "司令部"], 단: ["Group", "団"], 대: ["Unit", "隊"], 처: ["Division", "処"], 관: ["Officer", "官"], 생: ["Trainee", "生"], 부: ["Dept.", "部"], 과: ["Section", "課"] };
  const n = w.length, best = new Array(n + 1).fill(null);
  best[0] = [];
  for (let i = 0; i < n; i++) {
    if (!best[i]) continue;
    for (let j = i + 2; j <= n; j++) {
      const piece = w.slice(i, j);
      if (!WORD_SET.has(piece)) continue;
      if (!best[j] || best[i].length + 1 < best[j].length) best[j] = [...best[i], piece];
    }
  }
  let tail = null;
  if (!best[n]) {
    const last = w[n - 1];
    if (SUF[last] && best[n - 1] && best[n - 1].length) tail = last;
    else return null;
  }
  const parts = (tail ? best[n - 1] : best[n]).map((p) => JP_WORDS[p][l === "en" ? 0 : 1]);
  if (tail) parts.push(SUF[tail][l === "en" ? 0 : 1]);
  return l === "en" ? parts.join(" ") : parts.join("");
}
function translateWord(w, l) {
  const hit = JP_WORDS[w];
  if (hit) return l === "en" ? hit[0] : hit[1];
  const idx = l === "en" ? 1 : 2;
  const seg = segmentWord(w, l);
  if (seg) return seg;
  let out = w.replace(/제(\d+)/g, (_, n) => (l === "en" ? `§${ORD_EN(+n)}§` : `第${n}`));
  const toks = POST_TOKENS.slice().sort((a, b) => b[0].length - a[0].length);
  for (const t of toks) { if (out.includes(t[0])) out = out.split(t[0]).join(l === "en" ? ` ${t[idx]} ` : t[idx]); }
  return l === "en" ? out.replace(/§/g, "") : out;
}
export function translatePost(title, l = lang) {
  if (!title || l === "ko" || !/[가-힣]/.test(title)) return title;
  const key = l + "|" + title;
  if (postCache.has(key)) return postCache.get(key);
  const parts = String(title).split(/([\s()·,]+)/);
  let out = parts.map((p) => (/[가-힣]/.test(p) ? translateWord(p, l) : p)).join("");
  if (l === "ja") out = out.replace(/\s+/g, "").replace(/·/g, "・");
  else out = out.replace(/\s+/g, " ").replace(/\s+([),·])/g, "$1").replace(/\(\s+/g, "(").trim();
  if (l === "en") out = out.replace(/([A-Za-z][A-Za-z .&-]*?)\(\1\)/g, "$1");
  else out = out.replace(/([぀-ヿ一-鿿]+)\(\1\)/g, "$1");
  postCache.set(key, out);
  return out;
}

/* ───────────── UI 문구 사전 (한국어 원문 → en, ja) ───────────── */
const D = {
  "매주 서류가 올라옵니다. 제목과 상황을 읽고 아래 선택지 중 하나로 결재합니다.": ["New papers arrive every week. Read the title and situation, then approve one of the options below.", "毎週書類が上がってきます。題名と状況を読み、下の選択肢から一つを選んで決裁します。"],
  "선택지마다 근무평정·부대 사기·긴장도에 주는 효과가 다릅니다. 결과는 결재 직후 초록 결과 줄에 나옵니다.": ["Each option affects performance rating, unit morale and tension differently. The result appears in the green result line right after you approve.", "選択肢ごとに勤務評定・部隊士気・緊張度への影響が異なります。結果は決裁直後に緑の結果欄に表示されます。"],
  "근무평정과 사기, 긴장도가 진급심사에 쓰입니다. 긴장도가 높으면 비상사태가 생길 수 있습니다.": ["Performance rating, morale and tension feed into promotion review. High tension can trigger an emergency.", "勤務評定・士気・緊張度は昇進審査に使われます。緊張度が高いと非常事態が起きることがあります。"],
  "서류를 모두 처리하면 이 버튼으로 다음 주를 시작합니다. 키보드 단축키도 그대로 쓸 수 있습니다.": ["Once all papers are handled, use this button to start the next week. Keyboard shortcuts still work.", "書類をすべて処理したら、このボタンで次の週を始めます。キーボードショートカットもそのまま使えます。"],
  "대위·영관·장성 때의 복무 안건 대신, 왼쪽 메뉴에서 집무실·합동워룸·전력증강·사령부인사·국회정치·커리어트랙을 오가며 임기를 운영합니다.": ["Instead of regular duty items, you run your term by moving between Office, Joint War Room, Force Buildup, HQ Personnel, Assembly & Politics and Career Track in the left menu.", "通常の勤務案件の代わりに、左メニューの執務室・合同ウォールーム・戦力増強・司令部人事・国会政治・キャリアトラックを行き来して任期を運営します。"],
  "매주 올라오는 결재 서류를 처리합니다. 결재하면 내 서명이 들어가고, 전군 작전 교리도 여기서 언제든 바꿀 수 있습니다.": ["Handle the papers that arrive each week. Your signature is added when you approve, and you can change the military-wide doctrine here at any time.", "毎週上がってくる決裁書類を処理します。決裁すると自分の署名が入り、全軍の作戦教義もここでいつでも変更できます。"],
  "구역별 위협 수준을 보고 증원을 배치한 뒤, 자동 위임·FM 작전·3D 직접 개입 중 하나로 위기에 대응합니다.": ["Check each zone's threat level, assign reinforcements, then respond to the crisis by auto-delegation, FM operation or direct 3D intervention.", "区域ごとの脅威度を見て増援を配置し、自動委任・FM作戦・3D直接介入のいずれかで危機に対応します。"],
  "예산을 투입해 전력 사업을 키웁니다. LV5 사업 2개가 임기 목표입니다.": ["Invest budget to grow force programs. Two LV5 programs are the term goal.", "予算を投入して戦力事業を育てます。LV5事業2つが任期の目標です。"],
  "함대·군 사령관을 임명하거나 교체합니다. 사령관 지휘 능력이 위임 작전의 승률을 좌우합니다.": ["Appoint or replace fleet and service commanders. Their command ability decides the win rate of delegated operations.", "艦隊・軍の司令官を任命・交代します。司令官の指揮能力が委任作戦の勝率を左右します。"],
  "국회 청문회와 여론, 지지율을 관리합니다. 지지율은 임기 평가와 다음 단계 진출에 쓰입니다.": ["Manage Assembly hearings, public opinion and approval. Approval counts toward the term evaluation and the next chapter.", "国会の聴聞会と世論、支持率を管理します。支持率は任期評価と次の段階への進出に使われます。"],
  "임기 성과와 다음 진로(대선 도전 등)를 확인하는 곳입니다.": ["Check your term results and next paths, such as a presidential run.", "任期の成果と次の進路(大統領選への挑戦など)を確認する場所です。"],
  "평균 지지율 60 이상, LV5 사업 2개, 위기 방어율 80% 이상을 채우면 명예 퇴임합니다.": ["Meet average approval of 60+, two LV5 programs and a crisis defense rate of 80%+ to retire with honors.", "平均支持率60以上、LV5事業2つ、危機防衛率80%以上を満たすと名誉退任します。"],
  "✏️ 변경": ["✏️ Change", "✏️ 変更"], "다음 호봉": ["Next Step", "次の号俸"], "진급": ["Promotion", "昇進"], "근무평정 · 진급 심사": ["Performance Rating · Promotion Review", "勤務評定・昇進審査"],
  "현 보직": ["Current Post", "現補職"], "평정 없음": ["No rating", "評定なし"], "이 계급에서 아직 출격 기록이 없습니다": ["No sortie records at this rank yet", "この階級ではまだ出撃記録がありません"],
  "📋 요약 · 약력": ["📋 Summary · Bio", "📋 要約・略歴"], "복무 연표": ["Service Timeline", "服務年表"], "🎖 계급 로드맵": ["🎖 Rank Roadmap", "🎖 階級ロードマップ"], "🏅 훈장 · 표창": ["🏅 Medals · Commendations", "🏅 勲章・表彰"],
  "🏆 엔딩 · 업적": ["🏆 Endings · Achievements", "🏆 エンディング・実績"], "📜 회고록": ["📜 Memoir", "📜 回顧録"], "🌐 글로벌 랭킹": ["🌐 Global Ranking", "🌐 グローバルランキング"], "장교 복무 요약": ["Officer Service Summary", "将校勤務要約"],
  "임관 출신": ["Commission Source", "任官出身"], "누적 복무": ["Total Service", "累計服務"], "보유 훈장": ["Medals Held", "保有勲章"], "내 참모진 · 대대·중대 부서": ["My Staff · Battalion/Company Sections", "自分の幕僚陣・大隊・中隊部署"],
  "부서 선임부사관": ["Section Senior NCO", "部署先任曹"], "전탐 부사관": ["Radar NCO", "電探曹"], "통신 부사관": ["Comms NCO", "通信曹"], "보급 부사관": ["Supply NCO", "補給曹"], "항공정비 부사관": ["Aviation Maintenance NCO", "航空整備曹"],
  "🌐 글로벌 랭킹 · 실시간 기록 경쟁": ["🌐 Global Ranking · Live Record Race", "🌐 グローバルランキング・リアルタイム記録競争"], "실시간 접속 정보를 불러오는 중...": ["Loading live connection info...", "リアルタイム接続情報を読み込み中..."],
  "하드코어 모드": ["Hardcore Mode", "ハードコアモード"], "하드코어 도전": ["Hardcore Challenge", "ハードコア挑戦"], "🗂 전체 기간": ["🗂 All Time", "🗂 全期間"], "🏆 종합": ["🏆 Overall", "🏆 総合"],
  "📋 진급심사 평균": ["📋 Promotion Review Avg.", "📋 昇進審査平均"], "⏱️ 최단 연차": ["⏱️ Fastest Years", "⏱️ 最短年次"], "🏛️ 대통령 지지율": ["🏛️ Presidential Approval", "🏛️ 大統領支持率"], "🏅 훈장": ["🏅 Medals", "🏅 勲章"],
  "🔥 하드코어만": ["🔥 Hardcore only", "🔥 ハードコアのみ"], "✏️ 이름·초상 변경": ["✏️ Change Name/Portrait", "✏️ 名前・肖像変更"], "🔄 내 기록 등록 · 새로고침": ["🔄 Submit My Record · Refresh", "🔄 記録登録・更新"],
  "순위": ["Rank", "順位"], "소속": ["Unit", "所属"], "플레이 중": ["Playing", "プレイ中"], "선택": ["Select", "選択"], "삭제": ["Delete", "削除"], "이동 · Shift 경유지": ["Move · Shift waypoint", "移動・Shift経由地"],
  "정지 · 속력 단계": ["Stop · Speed step", "停止・速力段階"], "조준 · 적함 고정": ["Aim · Lock enemy ship", "照準・敵艦ロック"], "주무장 발사 / 무기 전환": ["Fire main gun / Switch weapon", "主兵装発射 / 武器切替"],
  "응급 수리 / 자동 공격": ["Emergency repair / Auto-attack", "応急修理 / 自動攻撃"], "지도 / 기함 / 시점 전환": ["Map / Flagship / Camera switch", "地図 / 旗艦 / 視点切替"],
  "🎬 장관·대통령 연출 건너뛰기: 꺼짐": ["🎬 Skip Minister/President cutscenes: Off", "🎬 大臣・大統領演出スキップ: オフ"], "🎬 장관·대통령 연출 건너뛰기: 켜짐": ["🎬 Skip Minister/President cutscenes: On", "🎬 大臣・大統領演出スキップ: オン"],
  "초임 소위의 선서": ["The New Lieutenant's Oath", "初任少尉の宣誓"], "건너뛰기": ["Skip", "スキップ"], "다음 ▶": ["Next ▶", "次へ ▶"], "삭제 확인": ["Confirm Delete", "削除確認"],
  "군종·합참 전체 지휘 계통과 내 보직·동기 보직 현황을 한눈에 확인합니다.": ["See the full service/JCS chain of command and your and your classmates' posts at a glance.", "軍種・統合幕僚の全指揮系統と、自分・同期の補職状況を一目で確認します。"],
  "‹ 장교 복무 데스크": ["‹ Officer Service Desk", "‹ 将校勤務デスク"], "내 보직": ["My Post", "自分の補職"], "군종·병과 변경": ["Change Service/Branch", "軍種・職種変更"], "적용": ["Apply", "適用"],
  "동기": ["Classmate", "同期"], "지휘": ["Command", "指揮"], "참모": ["Staff", "幕僚"], "국방부·합참 계선": ["MND/JCS Line", "国防部・合参ライン"], "임관 동기": ["Classmate", "任官同期"],
  "방위성": ["Ministry of Defense", "防衛省"], "방위대신": ["Minister of Defense", "防衛大臣"], "국방부": ["Ministry of National Defense", "国防部"], "국방부장관": ["Minister of National Defense", "国防部長官"],
  "예비역 장성 중 대통령 임명 — 대장부터 제청 가능": ["Appointed by the President from retired generals — nominable from 4-star", "予備役将官から大統領が任命 — 大将から提請可能"],
  "지휘 계통도": ["Chain of Command", "指揮系統図"], "인사기록": ["Service Record", "人事記録"],
  "사관학교 · 장기복무 (진급 우대)": ["Service Academy · Career track (promotion advantage)", "士官学校・長期服務(昇進優遇)"],
  "학사장교·사관후보생 · 단기복무 (진급 난이도 ↑↑)": ["University graduate / OCS · Short service (promotion harder ↑↑)", "学士将校・士官候補生・短期服務(昇進難度↑↑)"],
  "육군3사관학교 · 단기복무 (진급 난이도 ↑)": ["Army 3rd Academy · Short service (promotion harder ↑)", "陸軍第3士官学校・短期服務(昇進難度↑)"],
  "사관학교 · 일반 현역 약정": ["Service Academy · Standard active duty", "士官学校・一般現役約定"],
  "사관학교 · 고정익 제트 조종": ["Service Academy · Fixed-wing jet pilot", "士官学校・固定翼ジェット操縦"],
  "해·공군 사관학교 · 비회전익 조종 (진급 우대)": ["Navy/Air Force Academy · Fixed-wing pilot (promotion advantage)", "海・空軍士官学校・固定翼操縦(昇進優遇)"],
  "학사·기타 임관 · 비회전익 조종 (진급 난이도 ↑↑)": ["Graduate / other commission · Fixed-wing pilot (harder ↑↑)", "学士・その他任官・固定翼操縦(難度↑↑)"],
  "방위대학교 · 장기 복무 (진급 우대)": ["National Defense Academy · Career track (promotion advantage)", "防衛大学校・長期勤務(昇進優遇)"],
  "일반 간부후보생 (일반 대학 졸업) · 단기 복무 (진급 난이도 ↑↑)": ["General officer candidate (university graduate) · Short service (harder ↑↑)", "一般幹部候補生(大学卒)・短期勤務(難度↑↑)"],
  "부내 선발 간부후보생 (조직 내 선발) · 단기 복무 (진급 난이도 ↑)": ["Internal officer candidate (selected from ranks) · Short service (harder ↑)", "部内選抜幹部候補生・短期勤務(難度↑)"],
  "방위대학교 · 항공 요원 (진급 우대)": ["National Defense Academy · Aviation (promotion advantage)", "防衛大学校・航空要員(昇進優遇)"],
  "항공학생 · 조종사 (진급 난이도 ↑↑)": ["Aviation student · Pilot (harder ↑↑)", "航空学生・操縦士(難度↑↑)"],
  "집무실": ["Office", "執務室"], "지휘 계통": ["Chain of Command", "指揮系統"], "인사기록": ["Service Record", "人事記録"], "설정": ["Settings", "設定"],
  "글로벌 랭킹": ["Global Ranking", "グローバルランキング"], "3D 전투체험": ["3D Battle", "3D戦闘体験"], "더보기": ["More", "もっと見る"],
  "🇰🇷 한국군": ["🇰🇷 ROK Armed Forces", "🇰🇷 韓国軍"], "🇺🇸 미군": ["🇺🇸 U.S. Armed Forces", "🇺🇸 米軍"], "🇯🇵 자위대": ["🇯🇵 JSDF", "🇯🇵 自衛隊"],
  "‹ 이전": ["‹ Back", "‹ 戻る"], "시대 선택": ["Select Era", "時代選択"], "3D 전투체험 · 작전 선택": ["3D Battle · Choose Operation", "3D戦闘体験・作戦選択"],
  "한반도 시나리오": ["Korean Peninsula Scenarios", "朝鮮半島シナリオ"], "작전 선택": ["Choose Operation", "作戦選択"], "다음 · 전장 선택 ›": ["Next · Choose Theater ›", "次へ・戦域選択 ›"],
  "전장 · 시간 · 날씨": ["Theater · Time · Weather", "戦域・時間・天候"], "시간 · 날씨": ["Time · Weather", "時間・天候"], "사령관": ["Commander", "司令官"], "변경": ["Change", "変更"],
  "전적": ["Record", "戦績"], "계급 진행": ["Rank Progress", "階級進行"], "관 전": ["Watch", "観 戦"], "출 항": ["Sortie", "出 港"], "출격": ["Launch", "出撃"], "취소": ["Cancel", "キャンセル"],
  "키 설정": ["Key Bindings", "キー設定"], "기본값": ["Defaults", "初期値"], "닫기": ["Close", "閉じる"], "일시정지": ["Paused", "一時停止"], "효과음": ["Sound Effects", "効果音"], "배경음악": ["Music", "BGM"],
  "전투기 마우스 감도": ["Fighter Mouse Sensitivity", "戦闘機マウス感度"], "🎬 장관·대통령 연출 건너뛰기": ["🎬 Skip Minister/President Cutscenes", "🎬 大臣・大統領演出をスキップ"],
  "✍️ 내 서명 만들기": ["✍️ Create My Signature", "✍️ 自分の署名を作る"], "튜토리얼 다시 보기": ["Replay Tutorial", "チュートリアルをもう一度見る"],
  "배경음악 켜기": ["Music On", "BGMをオン"], "음성 대사 켜기": ["Voice Lines On", "音声セリフをオン"], "유리(흐림) 효과 — 느리면 끄세요": ["Glass blur effect — turn off if slow", "ガラス(ぼかし)効果 — 重い場合はオフ"],
  "격침 킬캠 (2.5초 슬로모션)": ["Sinking kill-cam (2.5s slow-mo)", "撃沈キルカム(2.5秒スロー)"], "미사일 궤적 선 표시 (현대전)": ["Show missile trails (modern)", "ミサイル軌跡線を表示(現代戦)"],
  "고급 그래픽 (블룸·필름 톤·안티에일리어싱) — 느리면 끄세요": ["Advanced graphics (bloom, film tone, AA) — turn off if slow", "高画質(ブルーム・フィルム調・AA) — 重い場合はオフ"],
  "글자 크기": ["Text Size", "文字サイズ"], "결재 도장·서류 효과음": ["Stamp & paper sounds", "決裁印・書類の効果音"], "📲 홈 화면에 앱으로 설치": ["📲 Install to Home Screen", "📲 ホーム画面にアプリとして追加"],
  "계속 (P)": ["Resume (P)", "続行 (P)"], "전투 포기 → 내 정보": ["Abandon battle → My Info", "戦闘放棄 → マイ情報"], "메인 메뉴": ["Main Menu", "メインメニュー"],
  "전투를 포기하면 보상이 없습니다": ["No rewards if you abandon the battle", "戦闘を放棄すると報酬はありません"], "ACTION REPORT · 전투 보고서": ["ACTION REPORT · Battle Report", "ACTION REPORT · 戦闘報告書"],
  "다시 출격": ["Sortie Again", "再出撃"], "내 정보": ["My Info", "マイ情報"], "기지": ["Base", "基地"], "이름": ["Name", "名前"], "임 명": ["Appoint", "任 命"], "캐릭터": ["Character", "キャラクター"],
  "사령관 임명": ["Appoint Commander", "司令官任命"], "자동 전투 (J)": ["Auto Battle (J)", "自動戦闘 (J)"], "직접 지휘하기 (Enter)": ["Command Directly (Enter)", "直接指揮 (Enter)"], "관전 배속": ["Watch Speed", "観戦倍速"],
  "본함으로 복귀 (Tab)": ["Return to Flagship (Tab)", "旗艦に戻る (Tab)"], "자동 공격 꺼짐 (Z)": ["Auto-attack off (Z)", "自動攻撃オフ (Z)"], "🔊 나레이션 ON": ["🔊 Narration ON", "🔊 ナレーション ON"],
  "함선 · 공통": ["Ships · Common", "艦艇・共通"], "함선 · 항공": ["Ships · Air", "艦艇・航空"], "전투기 조종": ["Fighter Controls", "戦闘機操縦"], "좌클릭": ["Left click", "左クリック"], "우클릭": ["Right click", "右クリック"],
  "기관포": ["Cannon", "機関砲"], "더블클릭": ["Double click", "ダブルクリック"], "둘러보기": ["Look around", "見回す"], "GOP": ["GOP", "GOP"],
  "글로벌": ["Global", "グローバル"], "전체": ["All", "すべて"], "승진": ["Promotion", "昇進"], "진급": ["Promotion", "昇進"], "전역": ["Discharge", "退役"], "예비역": ["Reserve", "予備役"],
  "현역": ["Active duty", "現役"], "군내 평판": ["Reputation", "部内評判"], "부대 사기": ["Morale", "部隊士気"], "근무평정": ["Performance Rating", "勤務評定"], "경험치": ["XP", "経験値"],
  "보직": ["Post", "補職"], "계급": ["Rank", "階級"], "병과": ["Branch", "職種"], "임관": ["Commission", "任官"], "임관 동기": ["Cohort", "同期"], "육군": ["Army", "陸軍"], "해군": ["Navy", "海軍"], "공군": ["Air Force", "空軍"],
  "랭킹": ["Ranking", "ランキング"], "새로고침": ["Refresh", "更新"], "저장": ["Save", "保存"], "확인": ["OK", "確認"], "다음": ["Next", "次へ"], "시작": ["Start", "開始"], "계속하기": ["Continue", "続ける"],
  "새 캐릭터 만들기": ["Create New Character", "新規キャラクター作成"], "캐릭터 선택": ["Select Character", "キャラクター選択"], "이어하기": ["Continue Career", "続きから"], "처음부터": ["New Career", "最初から"],
  "국가 선택": ["Select Nation", "国選択"], "언어": ["Language", "言語"], "전투 시작": ["Start Battle", "戦闘開始"], "집무실로": ["To Office", "執務室へ"],
  "결재": ["Approve", "決裁"], "서명": ["Signature", "署名"], "임명장": ["Appointment Certificate", "任命書"], "인사명령": ["Personnel Order", "人事命令"], "심사 평균": ["Review Avg.", "審査平均"],
  "작전 중": ["On operation", "作戦中"], "실시간 작전중": ["Live operations", "リアルタイム作戦中"],
};
const REV = new Map(Object.keys(D).map((k) => [k, D[k]]));
const ATTRS = ["title", "aria-label", "placeholder"];
const orig = new WeakMap(); /* node → {text, applied} */
const origAttr = new WeakMap(); /* element → {attr:{text,applied}} */
const RULES_SORTED = RULES.map((r, i) => [r, i]).sort((a, b) => b[0][0].source.length - a[0][0].source.length || a[1] - b[1]).map((x) => x[0]);
/* 자위대 모드: 화면에 남은 한국군 용어(계급·기관명)를 자위대 용어로 바꿔 보여준다. 클라이언트가 현재 국가·군종을 알려준다. */
let jpCtx = null;
export function setJpContext(fn) { jpCtx = fn; }
export function refreshI18n() { if (typeof document !== "undefined" && document.body) retranslateAll(); }
const jpActive = () => { try { return !!jpCtx?.().jp; } catch { return false; } };
const JP_TX = [
  [/육군3사관학교/g, "부내 선발 간부후보생 과정"], [/학사장교·사관후보생/g, "일반 간부후보생"], [/학사장교/g, "일반 간부후보생"], [/장병/g, "대원"], [/삼정검/g, "가문의 군도"], [/사관학교/g, "방위대학교"],
  [/국방부장관/g, "방위대신"], [/국방부/g, "방위성"], [/합참의장/g, "통합막료장"], [/합참/g, "통합막료감부"], [/청와대/g, "총리관저"], [/대통령/g, "총리"],
  [/한미연합/g, "미일 공동"], [/한미/g, "미일"], [/육군/g, "육상자위대"], [/해군/g, "해상자위대"], [/공군/g, "항공자위대"], [/(?<!한)국군/g, "자위대"], [/대한민국/g, "일본"],
];
const JP_RANK_WORDS = [[/소위/g, 0], [/중위/g, 1], [/대위/g, 2], [/소령/g, 3], [/중령/g, 4], [/대령/g, 5], [/준장/g, 6], [/소장(?![가-힣])/g, 7], [/중장/g, 8], [/(?<![소중대연여사군단분])대장/g, 9]];
/** nt(): 한국군 기준으로 쓰인 문구를 현재 국적(자위대)의 용어로 바꾼다. 문구를 만드는 쪽에서 명시적으로 호출한다. */
export function jpTerms(t, svc = "army", l = lang) {
  if (typeof t !== "string" || !/[가-힣]/.test(t)) return t;
  let out = t;
  for (const [re, to] of JP_TX) out = out.replace(re, to);
  for (const [re, g] of JP_RANK_WORDS) out = out.replace(re, () => jpRankName(g, svc, l));
  return out;
}
/* 객체·배열 안의 모든 문구를 자위대 용어로 바꾼 사본을 만든다 (이벤트·위기·업적 같은 데이터용) */
export function jpTermsDeep(v, svc = "army") {
  if (typeof v === "string") return jpTerms(v, svc);
  if (Array.isArray(v)) return v.map((x) => jpTermsDeep(x, svc));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, jpTermsDeep(x, svc)]));
  return v;
}
export function nt(t) {
  if (!jpActive()) return t;
  let svc = "army"; try { svc = jpCtx().svc || "army"; } catch {}
  return jpTerms(t, svc);
}
const WORD_RE = new RegExp(`(?<![가-힣])(?:${[...WORD_KEYS].sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![가-힣])`, "g");
const ruleCache = new Map();
function ruleText(t) {
  if (!/[가-힣]/.test(t) || t.length > 140) return null;
  const key = lang + "|" + t;
  if (ruleCache.has(key)) return ruleCache.get(key);
  let out = t;
  for (const [re, en, ja] of RULES_SORTED) out = out.replace(re, lang === "en" ? en : ja);
  if (/[가-힣]/.test(out)) out = out.replace(WORD_RE, (w) => JP_WORDS[w][lang === "en" ? 0 : 1]);
  const done = /[가-힣]/.test(out) ? null : out;
  ruleCache.set(key, done);
  return done;
}
/* 화면 문구 번역은 언어(ko/en/ja)만 담당한다. 국적별 용어는 nt()로 문구를 만드는 곳에서 직접 지정한다. */
function trText(s) {
  if (lang === "ko") return null;
  const t = s.trim();
  if (!t) return null;
  const hit = REV.get(t);
  if (hit) return lang === "en" ? hit[0] : hit[1];
  return ruleText(t);
}
function applyNode(n) {
  if (n.nodeType === 3) {
    let o = orig.get(n);
    const cur = n.nodeValue;
    if (!o || (cur !== o.applied && cur !== o.text)) o = { text: cur, applied: cur };
    const tr = trText(o.text);
    const next = tr ? o.text.replace(o.text.trim(), tr) : o.text;
    if (next !== cur) { n.nodeValue = next; }
    o.applied = next; orig.set(n, o);
    return;
  }
  if (n.nodeType !== 1) return;
  const tag = n.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "CANVAS") return;
  for (const a of ATTRS) {
    if (!n.hasAttribute?.(a)) continue;
    const rec = origAttr.get(n) || {};
    const cur = n.getAttribute(a);
    let o = rec[a];
    if (!o || (cur !== o.applied && cur !== o.text)) o = { text: cur, applied: cur };
    const tr = trText(o.text);
    const next = tr ? o.text.replace(o.text.trim(), tr) : o.text;
    if (next !== cur) n.setAttribute(a, next);
    o.applied = next; rec[a] = o; origAttr.set(n, rec);
  }
  for (const c of n.childNodes) applyNode(c);
}
let observer = null, pending = false;
function retranslateAll() { if (typeof document !== "undefined" && document.body) applyNode(document.body); if (typeof document !== "undefined") document.title = lang === "en" ? "THE GENERAL — 3-Service Officer Career & Defense Simulation" : lang === "ja" ? "THE GENERAL — 三軍将校キャリア＆国防シミュレーション" : "THE GENERAL — 3군 장교 커리어 & 국방 시뮬레이션"; }
export function installDomI18n() {
  if (observer || typeof MutationObserver === "undefined") return;
  document.documentElement.lang = lang;
  observer = new MutationObserver((muts) => {
    if (lang === "ko" || pending) return;
    pending = true;
    queueMicrotask(() => { pending = false; observer.disconnect(); for (const m of muts) { if (m.type === "childList") m.addedNodes.forEach(applyNode); else if (m.target) applyNode(m.target); } observer.observe(document.body, { subtree: true, childList: true, characterData: true }); });
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  if (lang !== "ko") retranslateAll();
}
/** 코드에서 사전 문구를 직접 번역해서 쓸 때 */
export const tr = (ko) => { const h = REV.get(ko); return !h || lang === "ko" ? ko : lang === "en" ? h[0] : h[1]; };
