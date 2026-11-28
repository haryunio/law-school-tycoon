import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Building2,
  Cpu,
  LocateFixed,
  Move,
  ShieldCheck,
  Trash2,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FACILITY_SPECS, calculateFacilitySynergies } from '../data/facilities';
import {
  buildProfessorAgents,
  getCampusMetrics,
  pickSpeechForAgent,
  renderIsometricCampus,
  screenToGrid,
  selectRepresentativeStudents,
  type CameraState,
  type CampusAgent,
} from '../engine/isometric';
import { calculateCampusBonuses } from '../engine/simulation';
import { useGameStore } from '../store/useGameStore';
import { clamp, formatManWon } from '../utils/format';

export function CampusCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const agentsRef = useRef<CampusAgent[]>([]);
  const hoveredAgentIdRef = useRef<string | null>(null);
  const hoveredTileRef = useRef<{ gx: number; gy: number } | null>(null);
  const cameraRef = useRef<CameraState>({ panX: 0, panY: 0, zoom: 1 });
  const dragRef = useRef<{ dragging: boolean; startX: number; startY: number; origPanX: number; origPanY: number; moved: boolean }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    moved: false,
  });
  const pinchRef = useRef<{ active: boolean; startDist: number; startZoom: number }>({
    active: false,
    startDist: 0,
    startZoom: 1,
  });

  const gridSize = useGameStore((s) => s.gridSize);
  const facilities = useGameStore((s) => s.facilities);
  const professors = useGameStore((s) => s.professors);
  const students = useGameStore((s) => s.students);
  const month = useGameStore((s) => s.month);
  const budget = useGameStore((s) => s.budget);
  const deanPatrol = useGameStore((s) => s.policies.deanPatrol);
  const speed = useGameStore((s) => s.speed);
  const placingFacilityType = useGameStore((s) => s.placingFacilityType);
  const movingFacilityId = useGameStore((s) => s.movingFacilityId);

  const selectStudent = useGameStore((s) => s.selectStudent);
  const setManagementTab = useGameStore((s) => s.setManagementTab);
  const setPlacingFacility = useGameStore((s) => s.setPlacingFacility);
  const setMovingFacility = useGameStore((s) => s.setMovingFacility);
  const placeFacilityAt = useGameStore((s) => s.placeFacilityAt);
  const moveFacilityTo = useGameStore((s) => s.moveFacilityTo);
  const upgradeFacility = useGameStore((s) => s.upgradeFacility);
  const demolishFacility = useGameStore((s) => s.demolishFacility);

  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(null);
  const [zoomDisplay, setZoomDisplay] = useState(100);

  const campusBonuses = useMemo(() => calculateCampusBonuses(facilities), [facilities]);
  const allSynergies = useMemo(() => calculateFacilitySynergies(facilities), [facilities]);
  const activeCount = useMemo(
    () => students.filter((s) => s.grade !== 'NSU').length,
    [students]
  );

  const selectedFacility = useMemo(
    () => facilities.find((f) => f.id === selectedFacilityId) ?? null,
    [facilities, selectedFacilityId]
  );
  const movingFacility = useMemo(
    () => (movingFacilityId ? facilities.find((f) => f.id === movingFacilityId) ?? null : null),
    [facilities, movingFacilityId]
  );
  const selectedFacSynergies = useMemo(
    () =>
      selectedFacilityId
        ? allSynergies.filter((syn) => syn.facilityId === selectedFacilityId)
        : [],
    [allSynergies, selectedFacilityId]
  );

  // ESC 키로 배치/이동 모드 또는 시설 팝오버 닫기
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPlacingFacility(null);
        setMovingFacility(null);
        setSelectedFacilityId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setPlacingFacility, setMovingFacility]);

  // 대표 학생(48명) + 재직 교수 도트 에이전트 동기화
  useEffect(() => {
    const reps = selectRepresentativeStudents(students, 48);
    const prevMap = new Map(agentsRef.current.map((a) => [a.id, a]));

    const studentAgents: CampusAgent[] = reps.map((s) => {
      const id = `agent-stu-${s.id}`;
      const prev = prevMap.get(id);
      const color = s.supernova
        ? '#f59e0b'
        : s.transferRisk >= 50
        ? '#f43f5e'
        : s.trait !== 'NONE'
        ? '#10b981'
        : s.grade === 3
        ? '#38bdf8'
        : '#64748b';
      const badge = s.supernova
        ? '👑'
        : s.transferRisk >= 50
        ? '🔥'
        : s.stress >= 78
        ? '💢'
        : s.trait !== 'NONE'
        ? '⭐'
        : undefined;

      if (prev) {
        return {
          ...prev,
          name: s.name,
          isSupernova: Boolean(s.supernova),
          isSpecialTrait: s.trait !== 'NONE',
          isTransferRisk: s.transferRisk >= 50,
          stress: s.stress,
          color,
          badge,
        };
      }

      return {
        id,
        kind: 'STUDENT',
        studentId: s.id,
        name: s.name,
        isSupernova: Boolean(s.supernova),
        isSpecialTrait: s.trait !== 'NONE',
        isTransferRisk: s.transferRisk >= 50,
        stress: s.stress,
        x: 0.6 + Math.random() * (gridSize - 1.2),
        y: 0.6 + Math.random() * (gridSize - 1.2),
        targetX: 0.6 + Math.random() * (gridSize - 1.2),
        targetY: 0.6 + Math.random() * (gridSize - 1.2),
        screenX: 0,
        screenY: 0,
        color,
        badge,
      };
    });

    const profAgents = buildProfessorAgents(professors, gridSize, prevMap);
    agentsRef.current = [...studentAgents, ...profAgents];
  }, [students, professors, gridSize]);

  // 60FPS 아이소메트릭 캠퍼스 렌더링 + 에이전트 AI & 말풍선 루프
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();
    let nextBubbleAt = performance.now() / 1000 + 1.5;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const targetW = Math.max(320, Math.floor(rect.width));
        const targetH = Math.max(240, Math.floor(rect.height));

        if (canvas.width !== Math.floor(targetW * dpr) || canvas.height !== Math.floor(targetH * dpr)) {
          canvas.width = Math.floor(targetW * dpr);
          canvas.height = Math.floor(targetH * dpr);
          canvas.style.width = `${targetW}px`;
          canvas.style.height = `${targetH}px`;
        }

        // 주기적으로 2~3명의 에이전트에게 상태별 말풍선 출력
        if (timeSec >= nextBubbleAt && agentsRef.current.length > 0) {
          nextBubbleAt = timeSec + 2.4;
          const activeBubbles = agentsRef.current.filter(
            (a) => a.speechUntil && timeSec < a.speechUntil
          ).length;
          if (activeBubbles < 3) {
            const pick = agentsRef.current[Math.floor(Math.random() * agentsRef.current.length)];
            pick.speech = pickSpeechForAgent(pick, month);
            pick.speechUntil = timeSec + 4.2;
          }
        }

        // 에이전트 이동 AI (시설 사이와 복도를 자연스럽게 순회)
        const moveScale = speed === 0 ? 0.12 : 0.75 + speed * 0.22;
        for (const ag of agentsRef.current) {
          const dx = ag.targetX - ag.x;
          const dy = ag.targetY - ag.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 0.16) {
            if (facilities.length > 0 && Math.random() < 0.72) {
              const targetFac = facilities[Math.floor(Math.random() * facilities.length)];
              const spec = FACILITY_SPECS[targetFac.type];
              ag.targetX = clamp(targetFac.gridX + Math.random() * spec.width, 0.4, gridSize - 0.4);
              ag.targetY = clamp(targetFac.gridY + Math.random() * spec.height, 0.4, gridSize - 0.4);
            } else {
              ag.targetX = 0.5 + Math.random() * (gridSize - 1);
              ag.targetY = 0.5 + Math.random() * (gridSize - 1);
            }
          } else {
            const step = dt * moveScale * 0.9;
            ag.x += (dx / dist) * step;
            ag.y += (dy / dist) * step;
          }
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          renderIsometricCampus({
            ctx,
            width: targetW,
            height: targetH,
            gridSize,
            camera: cameraRef.current,
            facilities,
            agents: agentsRef.current,
            deanPatrol,
            timeSec,
            hoveredTile: hoveredTileRef.current,
            hoveredAgentId: hoveredAgentIdRef.current,
            selectedFacilityId,
            placingFacilityType,
            movingFacilityId,
          });
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [gridSize, facilities, deanPatrol, speed, month, selectedFacilityId, placingFacilityType, movingFacilityId]);

  const getPointerCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const metrics = getCampusMetrics(rect.width, rect.height, gridSize, cameraRef.current);
    const tile = screenToGrid(mx, my, metrics.tileW, metrics.tileH, metrics.originX, metrics.originY);
    return { mx, my, tile };
  };

  const findStudentAgentAt = (mx: number, my: number): CampusAgent | null => {
    let closest: CampusAgent | null = null;
    let bestDist = 17;
    for (const ag of agentsRef.current) {
      if (ag.kind !== 'STUDENT') continue;
      const d = Math.hypot(ag.screenX - mx, ag.screenY - my);
      if (d < bestDist) {
        bestDist = d;
        closest = ag;
      }
    }
    return closest;
  };

  const findFacilityAtTile = (gx: number, gy: number) => {
    return (
      facilities.find((fac) => {
        const spec = FACILITY_SPECS[fac.type];
        return gx >= fac.gridX && gx < fac.gridX + spec.width && gy >= fac.gridY && gy < fac.gridY + spec.height;
      }) ?? null
    );
  };

  const adjustZoom = (delta: number) => {
    const next = clamp(Math.round((cameraRef.current.zoom + delta) * 100) / 100, 0.65, 1.9);
    cameraRef.current.zoom = next;
    setZoomDisplay(Math.round(next * 100));
  };

  const resetCamera = () => {
    cameraRef.current = { panX: 0, panY: 0, zoom: 1 };
    setZoomDisplay(100);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none bg-[#070b14]"
      onContextMenu={(e) => {
        if (placingFacilityType || movingFacilityId) {
          e.preventDefault();
          setPlacingFacility(null);
          setMovingFacility(null);
        }
      }}
    >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full touch-none ${
          placingFacilityType || movingFacilityId
            ? 'cursor-crosshair'
            : hoveredLabel
            ? 'cursor-pointer'
            : 'cursor-grab active:cursor-grabbing'
        }`}
        onWheel={(e) => {
          e.preventDefault();
          adjustZoom(e.deltaY < 0 ? 0.1 : -0.1);
        }}
        onTouchStart={(e) => {
          if (e.touches.length === 2) {
            const dist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            pinchRef.current = { active: true, startDist: dist, startZoom: cameraRef.current.zoom };
            dragRef.current.dragging = false;
            return;
          }
          if (e.touches.length === 1) {
            const t = e.touches[0];
            dragRef.current = {
              dragging: true,
              startX: t.clientX,
              startY: t.clientY,
              origPanX: cameraRef.current.panX,
              origPanY: cameraRef.current.panY,
              moved: false,
            };
            const pt = getPointerCoords(t.clientX, t.clientY);
            if (pt && pt.tile.gx >= 0 && pt.tile.gy >= 0 && pt.tile.gx < gridSize && pt.tile.gy < gridSize) {
              hoveredTileRef.current = pt.tile;
            }
          }
        }}
        onTouchMove={(e) => {
          if (e.touches.length === 2 && pinchRef.current.active) {
            const dist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            if (pinchRef.current.startDist > 0) {
              const nextZoom = clamp(
                Math.round((pinchRef.current.startZoom * (dist / pinchRef.current.startDist)) * 100) / 100,
                0.65,
                1.9
              );
              cameraRef.current.zoom = nextZoom;
              setZoomDisplay(Math.round(nextZoom * 100));
            }
            return;
          }
          if (e.touches.length === 1 && dragRef.current.dragging) {
            const t = e.touches[0];
            const dx = t.clientX - dragRef.current.startX;
            const dy = t.clientY - dragRef.current.startY;
            if (Math.hypot(dx, dy) > 8) {
              dragRef.current.moved = true;
              cameraRef.current.panX = dragRef.current.origPanX + dx;
              cameraRef.current.panY = dragRef.current.origPanY + dy;
            }
          }
        }}
        onTouchEnd={(e) => {
          if (pinchRef.current.active && e.touches.length < 2) {
            pinchRef.current.active = false;
            return;
          }
          const wasMoved = dragRef.current.moved;
          dragRef.current.dragging = false;
          if (wasMoved || e.changedTouches.length === 0) return;

          const t = e.changedTouches[0];
          const pt = getPointerCoords(t.clientX, t.clientY);
          if (!pt) return;

          if (movingFacilityId) {
            moveFacilityTo(movingFacilityId, pt.tile.gx, pt.tile.gy);
            return;
          }
          if (placingFacilityType) {
            placeFacilityAt(placingFacilityType, pt.tile.gx, pt.tile.gy);
            return;
          }
          const hitAgent = findStudentAgentAt(pt.mx, pt.my);
          if (hitAgent?.studentId) {
            setSelectedFacilityId(null);
            selectStudent(hitAgent.studentId);
            return;
          }
          const hitFac = findFacilityAtTile(pt.tile.gx, pt.tile.gy);
          if (hitFac) {
            setSelectedFacilityId(hitFac.id === selectedFacilityId ? null : hitFac.id);
          } else {
            setSelectedFacilityId(null);
          }
        }}
        onMouseDown={(e) => {
          if (e.button !== 0) return;
          dragRef.current = {
            dragging: true,
            startX: e.clientX,
            startY: e.clientY,
            origPanX: cameraRef.current.panX,
            origPanY: cameraRef.current.panY,
            moved: false,
          };
        }}
        onMouseMove={(e) => {
          if (dragRef.current.dragging) {
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            if (Math.hypot(dx, dy) > 5) {
              dragRef.current.moved = true;
              cameraRef.current.panX = dragRef.current.origPanX + dx;
              cameraRef.current.panY = dragRef.current.origPanY + dy;
            }
          }

          const pt = getPointerCoords(e.clientX, e.clientY);
          if (!pt) return;

          if (pt.tile.gx >= 0 && pt.tile.gy >= 0 && pt.tile.gx < gridSize && pt.tile.gy < gridSize) {
            hoveredTileRef.current = pt.tile;
          } else {
            hoveredTileRef.current = null;
          }

          if (!placingFacilityType && !movingFacilityId) {
            const hitAgent = findStudentAgentAt(pt.mx, pt.my);
            hoveredAgentIdRef.current = hitAgent?.id ?? null;
            if (hitAgent) {
              setHoveredLabel(`${hitAgent.name} 학생 프로필 열기`);
            } else {
              const hitFac = findFacilityAtTile(pt.tile.gx, pt.tile.gy);
              setHoveredLabel(hitFac ? `${FACILITY_SPECS[hitFac.type].name} 관리` : null);
            }
          } else {
            hoveredAgentIdRef.current = null;
            setHoveredLabel(null);
          }
        }}
        onMouseUp={(e) => {
          const wasMoved = dragRef.current.moved;
          dragRef.current.dragging = false;
          if (wasMoved || e.button !== 0) return;

          const pt = getPointerCoords(e.clientX, e.clientY);
          if (!pt) return;

          // 이동 모드인 경우 해당 타일로 건물 이동
          if (movingFacilityId) {
            moveFacilityTo(movingFacilityId, pt.tile.gx, pt.tile.gy);
            return;
          }

          // 배치 모드인 경우 해당 타일에 시설 신축
          if (placingFacilityType) {
            placeFacilityAt(placingFacilityType, pt.tile.gx, pt.tile.gy);
            return;
          }

          // 학생 도트 캐릭터 클릭 시 프로필 드로어 즉시 오픈
          const hitAgent = findStudentAgentAt(pt.mx, pt.my);
          if (hitAgent?.studentId) {
            setSelectedFacilityId(null);
            selectStudent(hitAgent.studentId);
            return;
          }

          // 시설 클릭 시 업그레이드/철거 팝오버 열기
          const hitFac = findFacilityAtTile(pt.tile.gx, pt.tile.gy);
          if (hitFac) {
            setSelectedFacilityId(hitFac.id === selectedFacilityId ? null : hitFac.id);
          } else {
            setSelectedFacilityId(null);
          }
        }}
        onMouseLeave={() => {
          dragRef.current.dragging = false;
          hoveredAgentIdRef.current = null;
          hoveredTileRef.current = null;
          setHoveredLabel(null);
        }}
      />

      {/* Top-Left Campus KPI Strip */}
      <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none max-w-[58%] sm:max-w-none">
        <div className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg bg-[#0b1222]/90 border border-slate-700/70 backdrop-blur-sm flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px]">
          <Building2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
          <span className="font-bold text-slate-100 tabular-nums">
            {gridSize}×{gridSize}
          </span>
          <span className="text-slate-600">|</span>
          <span className="font-bold text-amber-200 tabular-nums">{facilities.length}동</span>
          {campusBonuses.synergyCount > 0 && (
            <span className="px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-bold">
              +{campusBonuses.synergyCount}
            </span>
          )}
          {campusBonuses.noisePenaltyCount > 0 && (
            <span className="px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 font-bold">
              소음{campusBonuses.noisePenaltyCount}
            </span>
          )}
        </div>

        <div className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-[#0b1222]/90 border border-slate-700/70 backdrop-blur-sm items-center gap-2 text-[11px]">
          <Users className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-slate-400">열람실 수용</span>
          <span
            className={`font-bold tabular-nums ${
              activeCount > campusBonuses.studentCapacity ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {activeCount}/{campusBonuses.studentCapacity}명
          </span>
        </div>

        <div className="hidden md:flex px-2.5 py-1.5 rounded-lg bg-[#0b1222]/90 border border-slate-700/70 backdrop-blur-sm items-center gap-2 text-[11px]">
          <Cpu className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-slate-400">CBT</span>
          <span className="font-bold text-emerald-300 tabular-nums">+{campusBonuses.cbtBonus}%</span>
          <span className="text-slate-600">|</span>
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-slate-400">인프라</span>
          <span className="font-bold text-purple-200 tabular-nums">
            {Math.round(campusBonuses.infraScore)}점
          </span>
        </div>
      </div>

      {/* Moving Mode Banner */}
      {movingFacility && (
        <div className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 w-[92%] sm:w-auto px-3 sm:px-4 py-2 rounded-xl bg-sky-950/95 border-2 border-sky-400/75 shadow-2xl flex items-center justify-between sm:justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs">
          <span className="font-extrabold text-sky-200 truncate">
            📦 [{FACILITY_SPECS[movingFacility.type].shortName}] 이동 모드: 원하는 타일 터치
          </span>
          <button
            onClick={() => setMovingFacility(null)}
            className="shrink-0 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
          >
            취소
          </button>
        </div>
      )}

      {/* Placement Mode Banner */}
      {placingFacilityType && (
        <div className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 w-[92%] sm:w-auto px-3 sm:px-4 py-2 rounded-xl bg-emerald-950/95 border-2 border-emerald-400/75 shadow-2xl flex items-center justify-between sm:justify-center gap-2 sm:gap-3 text-[11px] sm:text-xs">
          <span className="font-extrabold text-emerald-200 truncate">
            🏗️ [{FACILITY_SPECS[placingFacilityType].shortName}] 배치 모드: 빈 타일 터치
          </span>
          <button
            onClick={() => setPlacingFacility(null)}
            className="shrink-0 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
          >
            취소
          </button>
        </div>
      )}

      {/* Top-Right Camera & Build Controls */}
      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
        <div className="flex items-center bg-[#0b1222]/90 border border-slate-700/70 rounded-lg p-0.5 backdrop-blur-sm">
          <button
            onClick={() => adjustZoom(-0.15)}
            title="축소"
            className="p-1 sm:p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="hidden sm:inline px-1.5 text-[10px] font-bold text-slate-300 tabular-nums">
            {zoomDisplay}%
          </span>
          <button
            onClick={() => adjustZoom(0.15)}
            title="확대"
            className="p-1 sm:p-1.5 text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={resetCamera}
            title="시점 초기화"
            className="p-1 sm:p-1.5 text-slate-400 hover:text-amber-300 border-l border-slate-700/70 cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          onClick={() => setManagementTab('BUILD')}
          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[11px] sm:text-xs font-bold backdrop-blur-sm transition-colors cursor-pointer"
        >
          🏗️ <span className="hidden sm:inline">건축 팔레트</span>
          <span className="sm:hidden">건축</span>
        </button>
      </div>

      {/* Selected Facility Upgrade/Move/Demolish Popover */}
      {selectedFacility && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:left-auto sm:bottom-14 sm:right-3 sm:w-72 rounded-xl bg-[#0e1526]/95 border-2 border-amber-400/65 shadow-2xl p-3.5 space-y-2.5 text-xs backdrop-blur-md">
          {(() => {
            const spec = FACILITY_SPECS[selectedFacility.type];
            const upgradeCost = Math.round(
              spec.buildCost * (selectedFacility.level === 1 ? 0.75 : 1.1)
            );
            const refund = Math.round(spec.buildCost * 0.5);

            return (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: spec.accentColor }}
                      />
                      <span className="font-extrabold text-amber-100">{spec.name}</span>
                      <span className="px-1.5 py-0.2 rounded bg-amber-500/25 text-amber-200 font-bold text-[10px]">
                        Lv.{selectedFacility.level}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">{spec.summary}</p>
                  </div>
                  <button
                    onClick={() => setSelectedFacilityId(null)}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {selectedFacSynergies.length > 0 && (
                  <div className="space-y-1">
                    {selectedFacSynergies.map((syn) => (
                      <div
                        key={syn.id}
                        className={`px-2 py-1 rounded text-[10px] border ${
                          syn.positive
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <strong>{syn.label}</strong>: {syn.description}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-1">
                  {selectedFacility.level < 3 ? (
                    <button
                      onClick={() => upgradeFacility(selectedFacility.id)}
                      disabled={budget < upgradeCost}
                      className="flex-1 py-1.5 px-2 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 disabled:opacity-40 text-amber-100 font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      Lv.{selectedFacility.level + 1} ({formatManWon(upgradeCost)})
                    </button>
                  ) : (
                    <div className="flex-1 py-1.5 text-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-[10px]">
                      MAX
                    </div>
                  )}

                  <button
                    onClick={() => {
                      setMovingFacility(selectedFacility.id);
                      setSelectedFacilityId(null);
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-sky-950/70 hover:bg-sky-900/70 border border-sky-400/50 text-sky-200 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    title="이 건물을 다른 타일로 이동"
                  >
                    <Move className="w-3.5 h-3.5" />
                    이동
                  </button>

                  <button
                    onClick={() => {
                      demolishFacility(selectedFacility.id);
                      setSelectedFacilityId(null);
                    }}
                    className="py-1.5 px-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/50 text-rose-200 font-bold text-[10px] flex items-center gap-1 cursor-pointer"
                    title={`철거 시 ${formatManWon(refund)}원 환급`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    철거
                  </button>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Bottom Legend & Interactive Hint (hidden on narrow phones to keep campus spacious) */}
      <div className="hidden sm:flex absolute bottom-3 left-3 right-3 flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-lg bg-[#0b1222]/85 border border-slate-800/80 text-[11px] text-slate-300 flex items-center gap-3">
          <span>👑 슈퍼노바</span>
          <span>⭐ 특이정성</span>
          <span>🔥 반수위험</span>
          <span>⚖️ 실무교수</span>
          <span>👓 학자교수</span>
        </div>
        <div className="px-3 py-1.5 rounded-lg bg-[#0b1222]/85 border border-amber-500/30 text-[11px] text-amber-200/90">
          {hoveredLabel
            ? `클릭: ${hoveredLabel}`
            : '드래그 이동 / 휠 줌 / 시설 클릭 업그레이드 / 학생 클릭 시 프로필 오픈'}
        </div>
      </div>
    </div>
  );
}
