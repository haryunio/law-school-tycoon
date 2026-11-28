import {
  FACILITY_SPECS,
  calculateFacilitySynergies,
  canPlaceFacilityAt,
} from '../data/facilities';
import type {
  FacilityType,
  PlacedFacility,
  Professor,
  Student,
  SynergyBadge,
} from '../types/game';

export interface CampusAgent {
  id: string;
  kind: 'STUDENT' | 'PROFESSOR';
  studentId?: string;
  name: string;
  isSupernova?: boolean;
  isSpecialTrait?: boolean;
  isTransferRisk?: boolean;
  isPractitioner?: boolean;
  stress: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  screenX: number;
  screenY: number;
  color: string;
  badge?: string;
  speech?: string;
  speechUntil?: number;
}

export interface CameraState {
  panX: number;
  panY: number;
  zoom: number;
}

export function gridToScreen(
  gx: number,
  gy: number,
  tileW: number,
  tileH: number,
  originX: number,
  originY: number
): { sx: number; sy: number } {
  return {
    sx: (gx - gy) * (tileW / 2) + originX,
    sy: (gx + gy) * (tileH / 2) + originY,
  };
}

export function screenToGrid(
  sx: number,
  sy: number,
  tileW: number,
  tileH: number,
  originX: number,
  originY: number
): { gx: number; gy: number } {
  const dx = sx - originX;
  const dy = sy - originY;
  const halfW = tileW / 2;
  const halfH = tileH / 2;
  const gx = (dx / halfW + dy / halfH) / 2;
  const gy = (dy / halfH - dx / halfW) / 2;
  return { gx: Math.floor(gx), gy: Math.floor(gy) };
}

export function getCampusMetrics(
  width: number,
  height: number,
  gridSize: number,
  camera: CameraState
) {
  const fillRatio = width < 520 ? 0.92 : 0.72;
  const baseTileW = Math.min(52, Math.max(22, (width * fillRatio) / gridSize));
  const tileW = baseTileW * camera.zoom;
  const tileH = tileW * 0.5;
  const originX = width / 2 + camera.panX;
  const totalDiamondH = gridSize * tileH;
  const originY = (height - totalDiamondH) / 2 + 16 + camera.panY;
  return { tileW, tileH, originX, originY };
}

/** 대표 학생 에이전트 44~56명 선별 (슈퍼노바 > 특이정성 > 반수위험 > 상위권 우선) */
export function selectRepresentativeStudents(students: Student[], maxCount = 48): Student[] {
  const active = students.filter((s) => s.grade !== 'NSU');
  const scored = active.map((s) => {
    let priority = 0;
    if (s.supernova) priority += 120;
    if (s.trait !== 'NONE') priority += 45;
    if (s.transferRisk >= 45) priority += 40;
    if (s.classRankPct <= 12) priority += 28;
    if (s.stress >= 78) priority += 22;
    return { student: s, priority: priority + (s.avatarSeed % 12) };
  });
  scored.sort((a, b) => b.priority - a.priority);
  return scored.slice(0, maxCount).map((i) => i.student);
}

const STUDENT_BUBBLES = {
  transfer: ['LEET 다시 볼까...', '반수 각인가', '서울권 가고 싶다'],
  stress: ['민소법 살려줘', '아아 수혈 시급', '밤샘 한계다...'],
  gradExam: ['졸시 컷 너무해요', '10모 살려주세요', '변시 D-day...'],
  supernova: ['판례 암기 완료', '기록형 재밌네', '대법클 도전!'],
  normal: ['기판력 정리 중', '민법 사례 풀기', '형소법 빡세네', '스터디 가야지'],
};

const PROF_BUBBLES = {
  practitioner: ['실무에선 이렇게!', '판례 결론부터!', '기록 꼼꼼히 봐'],
  scholar: ['독일 소수설이...', '내 논문 3장 출제', '학설 대립 정리'],
};

export function pickSpeechForAgent(agent: CampusAgent, month: number): string {
  if (agent.kind === 'PROFESSOR') {
    const pool = agent.isPractitioner ? PROF_BUBBLES.practitioner : PROF_BUBBLES.scholar;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  if (agent.isTransferRisk && month >= 4 && month <= 7) {
    return STUDENT_BUBBLES.transfer[Math.floor(Math.random() * STUDENT_BUBBLES.transfer.length)];
  }
  if (month === 10 || month === 11) {
    if (Math.random() < 0.5) {
      return STUDENT_BUBBLES.gradExam[Math.floor(Math.random() * STUDENT_BUBBLES.gradExam.length)];
    }
  }
  if (agent.stress >= 72) {
    return STUDENT_BUBBLES.stress[Math.floor(Math.random() * STUDENT_BUBBLES.stress.length)];
  }
  if (agent.isSupernova) {
    return STUDENT_BUBBLES.supernova[Math.floor(Math.random() * STUDENT_BUBBLES.supernova.length)];
  }
  return STUDENT_BUBBLES.normal[Math.floor(Math.random() * STUDENT_BUBBLES.normal.length)];
}

export function buildProfessorAgents(
  professors: (Professor | null)[],
  gridSize: number,
  prevMap: Map<string, CampusAgent>
): CampusAgent[] {
  return professors
    .filter((p): p is Professor => p !== null)
    .slice(0, 12)
    .map((p) => {
      const id = `agent-prof-${p.id}`;
      const prev = prevMap.get(id);
      const isPractitioner = p.origin === 'PRACTITIONER';
      if (prev) {
        return { ...prev, name: `${p.name} 교수`, isPractitioner };
      }
      return {
        id,
        kind: 'PROFESSOR',
        name: `${p.name} 교수`,
        isPractitioner,
        stress: 20,
        x: 1 + Math.random() * (gridSize - 2),
        y: 1 + Math.random() * (gridSize - 2),
        targetX: 1 + Math.random() * (gridSize - 2),
        targetY: 1 + Math.random() * (gridSize - 2),
        screenX: 0,
        screenY: 0,
        color: isPractitioner ? '#1e1b4b' : '#475569',
        badge: isPractitioner ? '⚖️' : '👓',
      };
    });
}

/** 2.5D 도트 픽셀아트 스타일 시설 내부 디테일 프로시저럴 렌더링 */
function drawFacilityPixelDetails(
  ctx: CanvasRenderingContext2D,
  fac: PlacedFacility,
  cx: number,
  cy: number,
  scale: number
) {
  const s = Math.max(0.6, Math.min(1.6, scale));
  ctx.save();
  ctx.translate(cx, cy);

  switch (fac.type) {
    case 'STUDY_ROOM': {
      // 지정좌석 책상 + 스탠드 불빛 (도트 그리드)
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const px = (c - r) * 8 * s;
          const py = (c + r) * 4 * s - 4 * s;
          ctx.fillStyle = '#93c5fd';
          ctx.fillRect(px - 3 * s, py - 2 * s, 6 * s, 3 * s);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(px - 1 * s, py - 3.5 * s, 2 * s, 1.5 * s);
        }
      }
      break;
    }
    case 'MEDIUM_LECTURE_HALL': {
      // 소형 스크린/화이트보드 + 2열 세미나 책상 + 교탁
      ctx.fillStyle = '#ede9fe';
      ctx.fillRect(-10 * s, -9 * s, 20 * s, 4 * s);
      ctx.fillStyle = '#8b5cf6';
      ctx.fillRect(-9 * s, -2 * s, 18 * s, 2.5 * s);
      ctx.fillRect(-8 * s, 2.5 * s, 16 * s, 2.5 * s);
      ctx.fillStyle = '#c4b5fd';
      ctx.fillRect(-2 * s, -4.5 * s, 4 * s, 2 * s);
      break;
    }
    case 'LECTURE_HALL': {
      // 계단식 좌석 + 대형 화이트보드/프로젝터
      ctx.fillStyle = '#e0e7ff';
      ctx.fillRect(-14 * s, -12 * s, 28 * s, 6 * s);
      ctx.fillStyle = '#6366f1';
      for (let row = 0; row < 3; row++) {
        ctx.fillRect((-12 + row * 2) * s, (-3 + row * 4.5) * s, (24 - row * 4) * s, 2.5 * s);
      }
      break;
    }
    case 'PROF_OFFICE': {
      // 원목 서재 + 책장 + 스탠드
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-8 * s, -9 * s, 16 * s, 4 * s);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-5 * s, -2 * s, 10 * s, 5 * s);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(2 * s, -4 * s, 2.5 * s, 2.5 * s);
      break;
    }
    case 'MOOT_COURT': {
      // 높은 판사 법대 + 황금 저울 + 방청석
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-16 * s, -15 * s, 32 * s, 7 * s);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-3 * s, -17 * s, 6 * s, 3 * s);
      ctx.fillStyle = '#9d174d';
      ctx.fillRect(-12 * s, -4 * s, 10 * s, 4 * s);
      ctx.fillRect(2 * s, -4 * s, 10 * s, 4 * s);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(-14 * s, 4 * s, 28 * s, 3 * s);
      break;
    }
    case 'SLEEP_LOUNGE': {
      // 간이 침대 + 파란 샤워부스
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-9 * s, -6 * s, 7 * s, 4 * s);
      ctx.fillRect(-9 * s, 0 * s, 7 * s, 4 * s);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2 * s, -6 * s, 7 * s, 10 * s);
      break;
    }
    case 'GROUP_STUDY': {
      // 원탁 테이블 + 화이트보드
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-7 * s, -9 * s, 14 * s, 3 * s);
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'COPY_ROOM': {
      // 대형 복합기 2대 + A4 용지 더미
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-8 * s, -6 * s, 6 * s, 6 * s);
      ctx.fillRect(1 * s, -6 * s, 6 * s, 6 * s);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-7 * s, -5 * s, 2 * s, 1.5 * s);
      ctx.fillRect(2 * s, -5 * s, 2 * s, 1.5 * s);
      break;
    }
    case 'CAFE_LOUNGE': {
      // 에스프레소 머신 카운터 + 카페 테이블
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-11 * s, -8 * s, 14 * s, 4 * s);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(-9 * s, -10 * s, 4 * s, 3 * s);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(5 * s, -6 * s, 5 * s, 4 * s);
      ctx.fillRect(-3 * s, 0 * s, 5 * s, 4 * s);
      break;
    }
    case 'CBT_LAB': {
      // 푸른 빛 도는 CBT 모니터 배열
      for (let r = -1; r <= 1; r++) {
        for (let c = -1; c <= 1; c++) {
          const px = (c - r) * 8 * s;
          const py = (c + r) * 4 * s - 4 * s;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(px - 3.5 * s, py - 3.5 * s, 7 * s, 4.5 * s);
          ctx.fillStyle = '#34d399';
          ctx.fillRect(px - 2.5 * s, py - 2.5 * s, 5 * s, 2.5 * s);
        }
      }
      break;
    }
    case 'LAW_LIBRARY': {
      // 고층 장서 책장 3열 + 스카이라이트
      for (let row = -1; row <= 1; row++) {
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-14 * s, (row * 6 - 4) * s, 28 * s, 3.5 * s);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-12 * s, (row * 6 - 3.5) * s, 5 * s, 2 * s);
        ctx.fillStyle = '#60a5fa';
        ctx.fillRect(-4 * s, (row * 6 - 3.5) * s, 8 * s, 2 * s);
        ctx.fillStyle = '#f87171';
        ctx.fillRect(7 * s, (row * 6 - 3.5) * s, 5 * s, 2 * s);
      }
      break;
    }
  }
  ctx.restore();
}

/** Phase 2 풀 2.5D 도트 쿼터뷰 캠퍼스 렌더러 */
export function renderIsometricCampus(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  gridSize: number;
  camera: CameraState;
  facilities: PlacedFacility[];
  agents: CampusAgent[];
  deanPatrol: boolean;
  timeSec: number;
  hoveredTile: { gx: number; gy: number } | null;
  hoveredAgentId: string | null;
  selectedFacilityId: string | null;
  placingFacilityType: FacilityType | null;
  movingFacilityId: string | null;
}): { facilityScreenCenters: Map<string, { sx: number; sy: number }>; synergies: SynergyBadge[] } {
  const {
    ctx,
    width,
    height,
    gridSize,
    camera,
    facilities,
    agents,
    deanPatrol,
    timeSec,
    hoveredTile,
    hoveredAgentId,
    selectedFacilityId,
    placingFacilityType,
    movingFacilityId,
  } = params;

  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    30,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  bg.addColorStop(0, '#131f38');
  bg.addColorStop(1, '#070b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const { tileW, tileH, originX, originY } = getCampusMetrics(width, height, gridSize, camera);
  const synergies = calculateFacilitySynergies(facilities);
  const synByFac = new Map<string, SynergyBadge[]>();
  for (const syn of synergies) {
    const arr = synByFac.get(syn.facilityId) ?? [];
    arr.push(syn);
    synByFac.set(syn.facilityId, arr);
  }

  // 1) 아이소메트릭 바닥 타일 그리드
  for (let gx = 0; gx < gridSize; gx++) {
    for (let gy = 0; gy < gridSize; gy++) {
      const p0 = gridToScreen(gx, gy, tileW, tileH, originX, originY);
      const p1 = gridToScreen(gx + 1, gy, tileW, tileH, originX, originY);
      const p2 = gridToScreen(gx + 1, gy + 1, tileW, tileH, originX, originY);
      const p3 = gridToScreen(gx, gy + 1, tileW, tileH, originX, originY);

      ctx.beginPath();
      ctx.moveTo(p0.sx, p0.sy);
      ctx.lineTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.lineTo(p3.sx, p3.sy);
      ctx.closePath();

      const isHovered =
        !placingFacilityType &&
        !movingFacilityId &&
        hoveredTile &&
        hoveredTile.gx === gx &&
        hoveredTile.gy === gy;

      ctx.fillStyle = isHovered
        ? '#1d3258'
        : (gx + gy) % 2 === 0
        ? '#101b30'
        : '#0d1628';
      ctx.fill();
      ctx.strokeStyle = isHovered ? 'rgba(251, 191, 36, 0.7)' : 'rgba(71, 85, 105, 0.24)';
      ctx.lineWidth = isHovered ? 1.4 : 1;
      ctx.stroke();
    }
  }

  // 부지 외곽 골드 보더
  const c0 = gridToScreen(0, 0, tileW, tileH, originX, originY);
  const c1 = gridToScreen(gridSize, 0, tileW, tileH, originX, originY);
  const c2 = gridToScreen(gridSize, gridSize, tileW, tileH, originX, originY);
  const c3 = gridToScreen(0, gridSize, tileW, tileH, originX, originY);
  ctx.beginPath();
  ctx.moveTo(c0.sx, c0.sy);
  ctx.lineTo(c1.sx, c1.sy);
  ctx.lineTo(c2.sx, c2.sy);
  ctx.lineTo(c3.sx, c3.sy);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(217, 167, 62, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 2) 배치 / 이동 모드 프리뷰 (초록=배치 가능 / 빨강=불가)
  const movingFacility = movingFacilityId
    ? facilities.find((f) => f.id === movingFacilityId) ?? null
    : null;
  const ghostType = placingFacilityType ?? movingFacility?.type ?? null;

  if (ghostType && hoveredTile) {
    const spec = FACILITY_SPECS[ghostType];
    const valid = canPlaceFacilityAt(
      gridSize,
      facilities,
      ghostType,
      hoveredTile.gx,
      hoveredTile.gy,
      movingFacility?.id
    );

    for (let dx = 0; dx < spec.width; dx++) {
      for (let dy = 0; dy < spec.height; dy++) {
        const tx = hoveredTile.gx + dx;
        const ty = hoveredTile.gy + dy;
        const p0 = gridToScreen(tx, ty, tileW, tileH, originX, originY);
        const p1 = gridToScreen(tx + 1, ty, tileW, tileH, originX, originY);
        const p2 = gridToScreen(tx + 1, ty + 1, tileW, tileH, originX, originY);
        const p3 = gridToScreen(tx, ty + 1, tileW, tileH, originX, originY);

        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.lineTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.lineTo(p3.sx, p3.sy);
        ctx.closePath();

        ctx.fillStyle = valid
          ? movingFacility
            ? 'rgba(56, 189, 248, 0.38)'
            : 'rgba(16, 185, 129, 0.38)'
          : 'rgba(244, 63, 94, 0.42)';
        ctx.fill();
        ctx.strokeStyle = valid ? (movingFacility ? '#38bdf8' : '#34d399') : '#fb7185';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  // 3) 2.5D 도트 입체 시설 렌더링 (깊이 정렬)
  const facilityScreenCenters = new Map<string, { sx: number; sy: number }>();
  const sortedFacs = [...facilities].sort((a, b) => a.gridX + a.gridY - (b.gridX + b.gridY));

  for (const fac of sortedFacs) {
    const spec = FACILITY_SPECS[fac.type];
    const wallH = (16 + fac.level * 6) * camera.zoom;
    const isSelected = fac.id === selectedFacilityId;
    const isBeingMoved = fac.id === movingFacilityId;

    if (isBeingMoved) {
      ctx.save();
      ctx.globalAlpha = 0.42;
    }

    const top = gridToScreen(fac.gridX, fac.gridY, tileW, tileH, originX, originY);
    const right = gridToScreen(fac.gridX + spec.width, fac.gridY, tileW, tileH, originX, originY);
    const bottom = gridToScreen(
      fac.gridX + spec.width,
      fac.gridY + spec.height,
      tileW,
      tileH,
      originX,
      originY
    );
    const left = gridToScreen(fac.gridX, fac.gridY + spec.height, tileW, tileH, originX, originY);

    // 그림자
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy + 3);
    ctx.lineTo(right.sx + 4, right.sy + 3);
    ctx.lineTo(bottom.sx, bottom.sy + 6);
    ctx.lineTo(left.sx - 4, left.sy + 3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fill();

    // 왼쪽 벽면 + 도트 창문 디테일
    ctx.beginPath();
    ctx.moveTo(left.sx, left.sy - wallH);
    ctx.lineTo(bottom.sx, bottom.sy - wallH);
    ctx.lineTo(bottom.sx, bottom.sy);
    ctx.lineTo(left.sx, left.sy);
    ctx.closePath();
    ctx.fillStyle = shadeHex(spec.color, -18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 오른쪽 벽면
    ctx.beginPath();
    ctx.moveTo(bottom.sx, bottom.sy - wallH);
    ctx.lineTo(right.sx, right.sy - wallH);
    ctx.lineTo(right.sx, right.sy);
    ctx.lineTo(bottom.sx, bottom.sy);
    ctx.closePath();
    ctx.fillStyle = shadeHex(spec.color, -34);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.stroke();

    // 지붕 / 오픈 탑 인테리어 바닥면
    ctx.beginPath();
    ctx.moveTo(top.sx, top.sy - wallH);
    ctx.lineTo(right.sx, right.sy - wallH);
    ctx.lineTo(bottom.sx, bottom.sy - wallH);
    ctx.lineTo(left.sx, left.sy - wallH);
    ctx.closePath();
    ctx.fillStyle = spec.color;
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#fbbf24' : spec.accentColor;
    ctx.lineWidth = isSelected ? 2.6 : 1.5;
    ctx.stroke();

    const cx = (top.sx + bottom.sx) / 2;
    const cy = (top.sy + bottom.sy) / 2 - wallH;
    facilityScreenCenters.set(fac.id, { sx: cx, sy: cy });

    // 픽셀아트 인테리어 소품 렌더링
    drawFacilityPixelDetails(ctx, fac, cx, cy, camera.zoom * (tileW / 44));

    // 시설명 + 레벨 배지
    const labelY = top.sy - wallH - 6;
    const labelText = `${spec.shortName} Lv.${fac.level}`;
    ctx.font = `700 ${Math.max(9, Math.round(10 * Math.min(1.2, camera.zoom)))}px Pretendard, sans-serif`;
    const lw = ctx.measureText(labelText).width + 10;
    ctx.fillStyle = isSelected ? 'rgba(217, 167, 62, 0.92)' : 'rgba(9, 13, 22, 0.85)';
    ctx.fillRect(cx - lw / 2, labelY - 7, lw, 15);
    ctx.strokeStyle = isSelected ? '#fde68a' : spec.accentColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - lw / 2, labelY - 7, lw, 15);
    ctx.fillStyle = isSelected ? '#090d16' : '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, cx, labelY + 0.5);

    // 인접 시너지 시각적 배지
    const facSyns = synByFac.get(fac.id);
    if (facSyns && facSyns.length > 0) {
      facSyns.forEach((syn, idx) => {
        const syY = labelY - 21 - idx * 16;
        ctx.font = '700 9px Pretendard, sans-serif';
        const sw = ctx.measureText(syn.label).width + 10;
        ctx.fillStyle = syn.positive ? 'rgba(6, 78, 59, 0.92)' : 'rgba(136, 19, 55, 0.92)';
        ctx.fillRect(cx - sw / 2, syY - 6.5, sw, 13);
        ctx.strokeStyle = syn.positive ? '#34d399' : '#fb7185';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - sw / 2, syY - 6.5, sw, 13);
        ctx.fillStyle = syn.positive ? '#a7f3d0' : '#fecdd3';
        ctx.fillText(syn.label, cx, syY + 0.5);
      });
    }

    if (isBeingMoved) {
      ctx.restore();
    }
  }

  // 4) 원장 도트 캐릭터 (열람실 순찰 ON 시 황금 오라 순회)
  if (deanPatrol) {
    const dx = gridSize * 0.5 + Math.cos(timeSec * 0.8) * (gridSize * 0.34);
    const dy = gridSize * 0.5 + Math.sin(timeSec * 0.6) * (gridSize * 0.34);
    const dp = gridToScreen(dx, dy, tileW, tileH, originX, originY);

    ctx.beginPath();
    ctx.arc(dp.sx, dp.sy - 7, (20 + Math.sin(timeSec * 4) * 2.5) * camera.zoom, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#d97706';
    ctx.fillRect(dp.sx - 4.5, dp.sy - 15, 9, 11);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(dp.sx - 3.5, dp.sy - 21, 7, 6);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(dp.sx - 4, dp.sy - 23, 8, 2);

    ctx.font = '700 10px Pretendard, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('⚖️ 원장 순찰 중', dp.sx, dp.sy - 29);
  }

  // 5) 학생 & 교수 도트 에이전트 렌더링 + 말풍선
  const sortedAgents = [...agents].sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const ag of sortedAgents) {
    const pos = gridToScreen(ag.x, ag.y, tileW, tileH, originX, originY);
    ag.screenX = pos.sx;
    ag.screenY = pos.sy - 7;

    const bob = Math.sin(timeSec * 5.2 + ag.x * 3.1) * 1.4;
    const isHovered = ag.id === hoveredAgentId;

    // 그림자
    ctx.beginPath();
    ctx.ellipse(pos.sx, pos.sy, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.fill();

    // 몸체 (교수는 롱코트/법복 느낌, 학생은 캐주얼)
    const bodyH = ag.kind === 'PROFESSOR' ? 10 : 8;
    ctx.fillStyle = ag.color;
    ctx.fillRect(pos.sx - 3.5, pos.sy - bodyH - 2 + bob, 7, bodyH);

    // 머리
    ctx.fillStyle = '#fde2c4';
    ctx.fillRect(pos.sx - 3, pos.sy - bodyH - 7 + bob, 6, 5);
    // 머리카락 / 안경
    ctx.fillStyle = ag.kind === 'PROFESSOR' ? '#cbd5e1' : '#1e293b';
    ctx.fillRect(pos.sx - 3, pos.sy - bodyH - 8 + bob, 6, 2);
    if (ag.kind === 'PROFESSOR' && !ag.isPractitioner) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(pos.sx - 2.5, pos.sy - bodyH - 5 + bob, 5, 1.5);
    }

    if (isHovered || ag.isSupernova) {
      ctx.beginPath();
      ctx.arc(pos.sx, pos.sy - 8 + bob, isHovered ? 12 : 9, 0, Math.PI * 2);
      ctx.strokeStyle = ag.isSupernova ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = isHovered ? 2 : 1.2;
      ctx.stroke();
    }

    if (ag.badge) {
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ag.badge, pos.sx, pos.sy - bodyH - 12 + bob);
    }

    // 말풍선 (활성 상태일 때)
    if (ag.speech && ag.speechUntil && timeSec < ag.speechUntil && !isHovered) {
      ctx.font = '600 9.5px Pretendard, sans-serif';
      const tw = ctx.measureText(ag.speech).width + 10;
      const bx = pos.sx - tw / 2;
      const by = pos.sy - bodyH - 33 + bob;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fillRect(bx, by, tw, 15);
      ctx.strokeStyle =
        ag.kind === 'PROFESSOR'
          ? 'rgba(168, 85, 247, 0.75)'
          : ag.isTransferRisk
          ? 'rgba(244, 63, 94, 0.75)'
          : 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, tw, 15);
      ctx.fillStyle = '#f1f5f9';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ag.speech, pos.sx, by + 7.5);
    }

    // 호버 또는 슈퍼노바 네임택
    if (isHovered || ag.isSupernova) {
      ctx.font = '700 10px Pretendard, sans-serif';
      const label = ag.isSupernova ? `👑 ${ag.name}` : ag.name;
      const w = ctx.measureText(label).width + 10;
      const by = pos.sy - bodyH - 34 + bob;
      ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
      ctx.fillRect(pos.sx - w / 2, by, w, 15);
      ctx.strokeStyle = ag.isSupernova ? '#fbbf24' : '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pos.sx - w / 2, by, w, 15);
      ctx.fillStyle = ag.isSupernova ? '#fde68a' : '#e0f2fe';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pos.sx, by + 7.5);
    }
  }

  return { facilityScreenCenters, synergies };
}

function shadeHex(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, (num >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}
