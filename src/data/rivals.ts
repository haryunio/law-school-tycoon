import type { RivalSchool } from '../types/game';
import { clamp } from '../utils/format';

/** 전국 랭킹 종합 점수 계산 (정원 규모 비중 25% 반영) */
export function computeSchoolTotalScore(params: {
  barPassRate: number;
  outputScore: number;
  reputation: number;
  quota: number;
}): number {
  const quotaScore = clamp((params.quota / 150) * 100, 15, 100);
  const raw =
    params.barPassRate * 0.34 +
    params.outputScore * 0.25 +
    params.reputation * 0.16 +
    quotaScore * 0.25;
  return Math.round(raw * 10) / 10;
}

function makeRival(
  id: string,
  name: string,
  region: string,
  quota: number,
  barPassRate: number,
  outputScore: number,
  reputation: number
): RivalSchool {
  return {
    id,
    name,
    region,
    quota,
    barPassRate,
    outputScore,
    reputation,
    totalScore: computeSchoolTotalScore({ barPassRate, outputScore, reputation, quota }),
  };
}

/** 전국 25개 경쟁 로스쿨 (서울대, 고려대, 연세대, 성균관대, 제주대 등 실명 반영) */
export const INITIAL_RIVAL_SCHOOLS: RivalSchool[] = [
  makeRival('r-1', '서울대 로스쿨', '서울', 150, 84.5, 96, 98),
  makeRival('r-2', '고려대 로스쿨', '서울', 120, 78.6, 89, 92),
  makeRival('r-3', '연세대 로스쿨', '서울', 120, 77.9, 88, 91),
  makeRival('r-4', '성균관대 로스쿨', '서울', 120, 74.8, 82, 86),
  makeRival('r-5', '한양대 로스쿨', '서울', 100, 71.2, 76, 82),
  makeRival('r-6', '이화여대 로스쿨', '서울', 100, 68.5, 73, 79),
  makeRival('r-7', '부산대 로스쿨', '부산', 120, 62.4, 65, 71),
  makeRival('r-8', '경북대 로스쿨', '대구', 120, 60.8, 63, 69),
  makeRival('r-9', '경희대 로스쿨', '서울', 60, 67.2, 68, 75),
  makeRival('r-10', '전남대 로스쿨', '광주', 120, 58.2, 59, 65),
  makeRival('r-11', '중앙대 로스쿨', '서울', 50, 66.8, 67, 74),
  makeRival('r-12', '서강대 로스쿨', '서울', 40, 69.0, 69, 74),
  makeRival('r-13', '충남대 로스쿨', '대전', 100, 57.5, 57, 63),
  makeRival('r-14', '한국외대 로스쿨', '서울', 50, 64.1, 63, 70),
  makeRival('r-15', '시립대 로스쿨', '서울', 50, 63.5, 62, 71),
  makeRival('r-16', '아주대 로스쿨', '경기', 50, 59.1, 58, 62),
  makeRival('r-17', '인하대 로스쿨', '인천', 50, 56.8, 56, 61),
  makeRival('r-18', '영남대 로스쿨', '경북', 70, 54.0, 52, 56),
  makeRival('r-19', '전북대 로스쿨', '전북', 80, 51.5, 49, 54),
  makeRival('r-20', '건국대 로스쿨', '서울', 40, 56.2, 55, 60),
  makeRival('r-21', '충북대 로스쿨', '충북', 70, 49.8, 47, 52),
  makeRival('r-22', '동아대 로스쿨', '부산', 80, 44.8, 41, 46),
  makeRival('r-23', '원광대 로스쿨', '전북', 60, 43.2, 39, 44),
  makeRival('r-24', '강원대 로스쿨', '강원', 40, 46.2, 43, 48),
  makeRival('r-25', '제주대 로스쿨', '제주', 40, 42.5, 38, 44),
];
