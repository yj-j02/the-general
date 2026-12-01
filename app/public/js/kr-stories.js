/* 한국군 편 이야기 모음: 병과별(12) · 계급별 공통 결재를 duty.js에서 한 곳으로 불러 쓴다. */
import { KR_ARMY_STORIES } from "./kr-stories-army.js";
import { KR_NAVY_STORIES } from "./kr-stories-navy.js";
import { KR_AIR_STORIES } from "./kr-stories-air.js";
import { KR_RANK_STORIES } from "./kr-stories-rank.js";
import { KR_POST_LIST, krPostStories } from "./kr-stories-post.js";
import { KR_CHAIN_STARTERS, KR_CHAIN_LIST } from "./kr-chains.js";

export const KR_BRANCH_STORIES = { ...KR_ARMY_STORIES, ...KR_NAVY_STORIES, ...KR_AIR_STORIES };
export { KR_RANK_STORIES, krPostStories, KR_CHAIN_STARTERS };
export const KR_STORY_LIST = [...Object.values(KR_BRANCH_STORIES).flat(), ...KR_RANK_STORIES, ...KR_POST_LIST, ...KR_CHAIN_LIST];
