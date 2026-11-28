import type { FacilitySpec, FacilityType, PlacedFacility, SynergyBadge } from '../types/game';

export const FACILITY_SPECS: Record<FacilityType, FacilitySpec> = {
  STUDY_ROOM: {
    type: 'STUDY_ROOM',
    name: '지정좌석 열람실',
    shortName: '열람실',
    width: 3,
    height: 3,
    buildCost: 3000,
    monthlyMaintenance: 150,
    color: '#1e3a5f',
    accentColor: '#38bdf8',
    summary: '학생 수용 +15명, 변시 학업력 +3. 카페 인접 시 시너지 +10%.',
    effects: { studentCapacity: 15, studyBonus: 3 },
  },
  MEDIUM_LECTURE_HALL: {
    type: 'MEDIUM_LECTURE_HALL',
    name: '중형 강의실',
    shortName: '중강의실',
    width: 3,
    height: 2,
    buildCost: 3200,
    monthlyMaintenance: 160,
    color: '#2e1065',
    accentColor: '#a78bfa',
    summary: '강의 수용력 +18명, 소규모 세미나 및 사례 강의 최적화. 열람실 소음 민원 없음.',
    effects: { lectureCapacity: 18, studyBonus: 2.8, infraScore: 2 },
  },
  LECTURE_HALL: {
    type: 'LECTURE_HALL',
    name: '대강의실',
    shortName: '대강의실',
    width: 4,
    height: 3,
    buildCost: 5000,
    monthlyMaintenance: 250,
    color: '#312e81',
    accentColor: '#818cf8',
    summary: '강의 수용력 +30명, 강의효율 상승. 열람실과 맞닿으면 소음 민원 주의.',
    effects: { lectureCapacity: 30, studyBonus: 4, infraScore: 3 },
  },
  PROF_OFFICE: {
    type: 'PROF_OFFICE',
    name: '교수 연구실',
    shortName: '연구실',
    width: 2,
    height: 2,
    buildCost: 2500,
    monthlyMaintenance: 100,
    color: '#422006',
    accentColor: '#f59e0b',
    summary: '교수 채용 슬롯 +2개 확장 (최대 20슬롯). 모의법정 인접 시 실무 보너스.',
    effects: { profSlots: 2, infraScore: 2 },
  },
  MOOT_COURT: {
    type: 'MOOT_COURT',
    name: '모의법정',
    shortName: '모의법정',
    width: 4,
    height: 4,
    buildCost: 12000,
    monthlyMaintenance: 400,
    color: '#4c1d3d',
    accentColor: '#f472b6',
    summary: '검클빅 실무 아웃풋 +12%, 법전협 시설점수 대폭 상승.',
    effects: { outputBonus: 12, infraScore: 8 },
  },
  SLEEP_LOUNGE: {
    type: 'SLEEP_LOUNGE',
    name: '수면실 & 샤워실',
    shortName: '수면실',
    width: 2,
    height: 3,
    buildCost: 2000,
    monthlyMaintenance: 120,
    color: '#134e4a',
    accentColor: '#2dd4bf',
    summary: '학생 스트레스 감소 -15%, 밤샘 공부 효율 상승.',
    effects: { stressRelief: 15, satisfaction: 5 },
  },
  GROUP_STUDY: {
    type: 'GROUP_STUDY',
    name: '스터디룸 (기록형)',
    shortName: '스터디룸',
    width: 2,
    height: 2,
    buildCost: 1800,
    monthlyMaintenance: 80,
    color: '#1e293b',
    accentColor: '#94a3b8',
    summary: '사례형/기록형 점수 +5%. 열람실 인접 시 시너지 +20%.',
    effects: { studyBonus: 3.5, satisfaction: 3 },
  },
  COPY_ROOM: {
    type: 'COPY_ROOM',
    name: '복사실 & 제본실',
    shortName: '복사실',
    width: 2,
    height: 2,
    buildCost: 1500,
    monthlyMaintenance: 100,
    color: '#3f3f46',
    accentColor: '#cbd5e1',
    summary: '족보/판례집 학습효율 +4%, 소액 부수입 발생.',
    effects: { studyBonus: 2.5, monthlyRevenue: 60 },
  },
  CAFE_LOUNGE: {
    type: 'CAFE_LOUNGE',
    name: '카페 & 자판기 라운지',
    shortName: '카페',
    width: 3,
    height: 2,
    buildCost: 2500,
    monthlyMaintenance: 50,
    color: '#451a03',
    accentColor: '#fbbf24',
    summary: '학생 만족도 +10, 카페인 회복 버프, 아메리카노 부수입.',
    effects: { satisfaction: 10, stressRelief: 6, monthlyRevenue: 80 },
  },
  CBT_LAB: {
    type: 'CBT_LAB',
    name: 'CBT 전산실습실',
    shortName: 'CBT실',
    width: 3,
    height: 3,
    buildCost: 6000,
    monthlyMaintenance: 250,
    color: '#064e3b',
    accentColor: '#34d399',
    summary: '변시 CBT 적응력 보너스 (실전 점수 +6%).',
    effects: { cbtBonus: 6, infraScore: 5 },
  },
  LAW_LIBRARY: {
    type: 'LAW_LIBRARY',
    name: '법학 도서관 (장서실)',
    shortName: '법학도서관',
    width: 4,
    height: 3,
    buildCost: 8000,
    monthlyMaintenance: 300,
    color: '#172554',
    accentColor: '#60a5fa',
    summary: '법전협 평가(인프라/연구) 점수 +15, 학자 교수 만족 상승.',
    effects: { infraScore: 15, studyBonus: 4 },
  },
};

export const FACILITY_LIST: FacilitySpec[] = Object.values(FACILITY_SPECS);

/** 초기 미니 로스쿨 기본 배치 시설 (12x12 그리드, 열람실+카페 인접 시너지 기본 포함) */
export const INITIAL_FACILITIES: PlacedFacility[] = [
  { id: 'fac-init-1', type: 'STUDY_ROOM', gridX: 1, gridY: 1, level: 1 },
  { id: 'fac-init-2', type: 'STUDY_ROOM', gridX: 1, gridY: 5, level: 1 },
  { id: 'fac-init-3', type: 'CAFE_LOUNGE', gridX: 1, gridY: 8, level: 1 },
  { id: 'fac-init-4', type: 'LECTURE_HALL', gridX: 6, gridY: 1, level: 1 },
  { id: 'fac-init-5', type: 'PROF_OFFICE', gridX: 6, gridY: 6, level: 1 },
  { id: 'fac-init-6', type: 'PROF_OFFICE', gridX: 9, gridY: 6, level: 1 },
  { id: 'fac-init-7', type: 'PROF_OFFICE', gridX: 6, gridY: 9, level: 1 },
];

export function getUnlockedProfessorSlots(facilities: PlacedFacility[]): number {
  const officeCount = facilities.filter((f) => f.type === 'PROF_OFFICE').length;
  return Math.min(20, Math.max(6, officeCount * 2));
}

export function canPlaceFacilityAt(
  gridSize: number,
  facilities: PlacedFacility[],
  type: FacilityType,
  gridX: number,
  gridY: number,
  ignoreId?: string
): boolean {
  const spec = FACILITY_SPECS[type];
  if (gridX < 0 || gridY < 0 || gridX + spec.width > gridSize || gridY + spec.height > gridSize) {
    return false;
  }

  for (const fac of facilities) {
    if (fac.id === ignoreId) continue;
    const fSpec = FACILITY_SPECS[fac.type];
    const overlapsX = gridX < fac.gridX + fSpec.width && gridX + spec.width > fac.gridX;
    const overlapsY = gridY < fac.gridY + fSpec.height && gridY + spec.height > fac.gridY;
    if (overlapsX && overlapsY) return false;
  }
  return true;
}

export function findOpenPlacement(
  gridSize: number,
  facilities: PlacedFacility[],
  width: number,
  height: number
): { gridX: number; gridY: number } | null {
  const occupied = new Set<string>();
  for (const fac of facilities) {
    const spec = FACILITY_SPECS[fac.type];
    for (let dx = 0; dx < spec.width; dx++) {
      for (let dy = 0; dy < spec.height; dy++) {
        occupied.add(`${fac.gridX + dx},${fac.gridY + dy}`);
      }
    }
  }

  for (let y = 0; y <= gridSize - height; y++) {
    for (let x = 0; x <= gridSize - width; x++) {
      let fits = true;
      for (let dx = 0; dx < width && fits; dx++) {
        for (let dy = 0; dy < height && fits; dy++) {
          if (occupied.has(`${x + dx},${y + dy}`)) fits = false;
        }
      }
      if (fits) return { gridX: x, gridY: y };
    }
  }
  return null;
}

/** 두 시설이 변을 맞대거나 1칸 이내로 인접한지 판정 */
function areFacilitiesAdjacent(a: PlacedFacility, b: PlacedFacility, maxGap = 1): boolean {
  const sa = FACILITY_SPECS[a.type];
  const sb = FACILITY_SPECS[b.type];

  const aRight = a.gridX + sa.width;
  const aBottom = a.gridY + sa.height;
  const bRight = b.gridX + sb.width;
  const bBottom = b.gridY + sb.height;

  const gapX = Math.max(0, b.gridX - aRight, a.gridX - bRight);
  const gapY = Math.max(0, b.gridY - aBottom, a.gridY - bBottom);

  // 직접 맞닿음(gap 0) 또는 복도 1칸 이내 인접
  if (maxGap === 0) {
    const touchH = gapX === 0 && a.gridY < bBottom && aBottom > b.gridY;
    const touchV = gapY === 0 && a.gridX < bRight && aRight > b.gridX;
    return touchH || touchV;
  }
  return gapX <= maxGap && gapY <= maxGap && (gapX === 0 || gapY === 0);
}

/** 실시간 시설 인접 시너지 및 소음 민원 계산 (GDD 3.2) */
export function calculateFacilitySynergies(facilities: PlacedFacility[]): SynergyBadge[] {
  const badges: SynergyBadge[] = [];

  for (const fac of facilities) {
    if (fac.type === 'STUDY_ROOM') {
      // 열람실 + 카페 인접 -> 카페인 수혈 동선 (+10%)
      const nearCafe = facilities.some(
        (other) => other.id !== fac.id && other.type === 'CAFE_LOUNGE' && areFacilitiesAdjacent(fac, other, 1)
      );
      if (nearCafe) {
        badges.push({
          id: `syn-cafe-${fac.id}`,
          facilityId: fac.id,
          label: '☕ 카페인 동선 +10%',
          description: '열람실과 카페 라운지가 인접해 학습 효율이 10% 증가합니다.',
          positive: true,
          bonusStudy: 1.4,
        });
      }

      // 열람실 + 대강의실 직접 맞닿음 -> 소음 민원 (-5%)
      const touchingLecture = facilities.some(
        (other) => other.id !== fac.id && other.type === 'LECTURE_HALL' && areFacilitiesAdjacent(fac, other, 0)
      );
      if (touchingLecture) {
        badges.push({
          id: `syn-noise-${fac.id}`,
          facilityId: fac.id,
          label: '🔇 소음 민원 -5%',
          description: '대강의실과 벽이 맞닿아 집중도가 떨어집니다. 복도 1칸 이상 띄워 배치하세요.',
          positive: false,
          bonusStudy: -1.0,
        });
      }
    }

    if (fac.type === 'GROUP_STUDY') {
      const nearStudy = facilities.some(
        (other) => other.id !== fac.id && other.type === 'STUDY_ROOM' && areFacilitiesAdjacent(fac, other, 1)
      );
      if (nearStudy) {
        badges.push({
          id: `syn-group-${fac.id}`,
          facilityId: fac.id,
          label: '📚 기록형 시너지 +20%',
          description: '열람실과 인접해 스터디 효율이 20% 상승합니다.',
          positive: true,
          bonusStudy: 1.2,
        });
      }
    }

    if (fac.type === 'MOOT_COURT') {
      const nearOffice = facilities.some(
        (other) => other.id !== fac.id && other.type === 'PROF_OFFICE' && areFacilitiesAdjacent(fac, other, 1)
      );
      if (nearOffice) {
        badges.push({
          id: `syn-moot-${fac.id}`,
          facilityId: fac.id,
          label: '⚖️ 실무 밀착 +15%',
          description: '교수 연구실과 인접해 실무가 교수의 검클빅 지도가 강화됩니다.',
          positive: true,
          bonusOutput: 4.5,
        });
      }
    }
  }

  return badges;
}
