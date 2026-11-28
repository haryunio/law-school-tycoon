import { useMemo } from 'react';
import { ArrowUpCircle, Building2, Expand, Hammer, MapPin, Move, Trash2 } from 'lucide-react';
import { FACILITY_LIST, FACILITY_SPECS, calculateFacilitySynergies } from '../../data/facilities';
import { useGameStore } from '../../store/useGameStore';
import { formatManWon } from '../../utils/format';

export function BuildTab() {
  const facilities = useGameStore((s) => s.facilities);
  const gridSize = useGameStore((s) => s.gridSize);
  const budget = useGameStore((s) => s.budget);
  const placingFacilityType = useGameStore((s) => s.placingFacilityType);
  const movingFacilityId = useGameStore((s) => s.movingFacilityId);

  const setPlacingFacility = useGameStore((s) => s.setPlacingFacility);
  const setMovingFacility = useGameStore((s) => s.setMovingFacility);
  const buildFacility = useGameStore((s) => s.buildFacility);
  const upgradeFacility = useGameStore((s) => s.upgradeFacility);
  const demolishFacility = useGameStore((s) => s.demolishFacility);
  const expandCampusGrid = useGameStore((s) => s.expandCampusGrid);
  const setMainView = useGameStore((s) => s.setMainView);

  const synergies = useMemo(() => calculateFacilitySynergies(facilities), [facilities]);
  const expandCost = gridSize === 12 ? 15000 : gridSize === 16 ? 30000 : 50000;

  return (
    <div className="space-y-3.5 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-amber-400" />
            캠퍼스 건축 & 부지 확장
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            현재 부지 {gridSize}×{gridSize} / 보유 시설 {facilities.length}동
          </p>
        </div>
        <button
          onClick={() => setMainView('CAMPUS')}
          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-amber-200 cursor-pointer"
        >
          캠퍼스 보기
        </button>
      </div>

      {/* Active Synergy Summary */}
      <div className="p-2.5 rounded-xl bg-[#10182b] border border-slate-800 space-y-1.5">
        <div className="text-[11px] font-bold text-slate-200">인접 배치 시너지 현황</div>
        {synergies.length === 0 ? (
          <p className="text-[10px] text-slate-400">
            열람실+카페(효율+10%), 열람실+스터디룸(+20%), 모의법정+연구실(실무+15%)을 인접 배치해 보세요!
          </p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {synergies.map((syn) => (
              <span
                key={syn.id}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                  syn.positive
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                }`}
              >
                {syn.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Campus Grid Expansion */}
      {gridSize < 24 && (
        <div className="p-2.5 rounded-xl bg-gradient-to-r from-[#131d36] to-[#0e1526] border border-amber-500/35 flex items-center justify-between gap-2">
          <div>
            <div className="font-bold text-amber-200 flex items-center gap-1.5">
              <Expand className="w-3.5 h-3.5 text-amber-400" />
              캠퍼스 부지 매입 ({gridSize}×{gridSize} → {gridSize + 4}×{gridSize + 4})
            </div>
            <p className="text-[10px] text-slate-400 mt-0.5">
              신규 건물 배치 공간을 대폭 확장합니다.
            </p>
          </div>
          <button
            onClick={expandCampusGrid}
            disabled={budget < expandCost}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/60 disabled:opacity-40 text-amber-100 font-bold text-[11px] tabular-nums cursor-pointer"
          >
            {formatManWon(expandCost)}원
          </button>
        </div>
      )}

      {/* Facility Build Palette */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200">신규 시설 건축 ({FACILITY_LIST.length}종)</span>
          {placingFacilityType && (
            <button
              onClick={() => setPlacingFacility(null)}
              className="text-[10px] text-rose-300 hover:underline cursor-pointer"
            >
              배치 취소
            </button>
          )}
        </div>
        {FACILITY_LIST.map((spec) => {
          const ownedCount = facilities.filter((f) => f.type === spec.type).length;
          const cantAfford = budget < spec.buildCost;
          const maxOfficeReached = spec.type === 'PROF_OFFICE' && ownedCount >= 10;
          const isPlacingThis = placingFacilityType === spec.type;

          return (
            <div
              key={spec.type}
              className={`p-2.5 rounded-lg border transition-colors ${
                isPlacingThis
                  ? 'bg-emerald-950/35 border-emerald-400/70'
                  : 'bg-[#10182b] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: spec.accentColor }}
                    />
                    <span className="font-bold text-slate-100">{spec.name}</span>
                    <span className="text-[10px] text-slate-500">
                      ({spec.width}×{spec.height})
                    </span>
                    {ownedCount > 0 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-sky-300 font-semibold">
                        보유 {ownedCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">{spec.summary}</p>
                  <div className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                    건설비 <strong className="text-amber-300">{formatManWon(spec.buildCost)}</strong> / 월 유지비 {formatManWon(spec.monthlyMaintenance)}원
                  </div>
                </div>

                <div className="flex flex-col gap-1 shrink-0">
                  <button
                    onClick={() => setPlacingFacility(isPlacingThis ? null : spec.type)}
                    disabled={cantAfford || maxOfficeReached}
                    className={`px-2 py-1 rounded-md font-bold text-[10px] flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 ${
                      isPlacingThis
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-emerald-600/80 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    {isPlacingThis ? '타일 클릭' : '직접 배치'}
                  </button>
                  <button
                    onClick={() => buildFacility(spec.type)}
                    disabled={cantAfford || maxOfficeReached}
                    className="px-2 py-0.5 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 font-semibold text-[10px] flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Hammer className="w-2.5 h-2.5" />
                    자동
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Existing Facilities Upgrade, Move & Demolish List */}
      <div className="space-y-1.5 pt-2 border-t border-slate-800">
        <div className="font-bold text-slate-200">보유 시설 리모델링 / 이동 / 철거</div>
        <div className="space-y-1.5">
          {facilities.map((fac) => {
            const spec = FACILITY_SPECS[fac.type];
            const upgradeCost = Math.round(spec.buildCost * (fac.level === 1 ? 0.75 : 1.1));
            const isMax = fac.level >= 3;
            const isMoving = movingFacilityId === fac.id;
            return (
              <div
                key={fac.id}
                className={`px-2.5 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                  isMoving
                    ? 'bg-sky-950/40 border-sky-400/70'
                    : 'bg-slate-900/70 border-slate-800'
                }`}
              >
                <div className="min-w-0 truncate">
                  <span className="font-semibold text-slate-200">{spec.name}</span>
                  <span className="ml-1.5 text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-bold">
                    Lv.{fac.level}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isMax ? (
                    <span className="text-[10px] font-bold text-emerald-400 px-1.5">MAX</span>
                  ) : (
                    <button
                      onClick={() => upgradeFacility(fac.id)}
                      disabled={budget < upgradeCost}
                      className="px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 disabled:opacity-40 text-amber-200 text-[10px] font-bold flex items-center gap-1 tabular-nums cursor-pointer"
                    >
                      <ArrowUpCircle className="w-3 h-3" />
                      Lv.{fac.level + 1} ({formatManWon(upgradeCost)})
                    </button>
                  )}
                  <button
                    onClick={() => setMovingFacility(isMoving ? null : fac.id)}
                    title="건물 위치 이동"
                    className={`p-1 rounded cursor-pointer ${
                      isMoving
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-800 hover:bg-sky-950/70 text-slate-300 hover:text-sky-300'
                    }`}
                  >
                    <Move className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => demolishFacility(fac.id)}
                    title="철거 (50% 환급)"
                    className="p-1 rounded bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
