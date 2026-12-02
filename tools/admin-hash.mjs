/* 관리자 코드의 해시를 만든다: node tools/admin-hash.mjs <코드>
   나온 64자리 값을 app/public/js/shop.js 의 ECON_ADMIN 에 넣는다. 코드 자체는 저장소·채팅 기록에 남기지 않는 것이 좋다. */
import { createHash } from "node:crypto";
const code = process.argv[2];
if (!code) { console.error("사용법: node tools/admin-hash.mjs <코드>"); process.exit(1); }
console.log(createHash("sha256").update("steeltide-admin:" + code.trim().toUpperCase()).digest("hex"));
