import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building,
  Coins,
  Landmark,
  LineChart as LineChartIcon,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { getMonthlyIncomePerUnit } from '../../data/investments';
import {
  calculateCampusBonuses,
  calculateFacultySummary,
  getPolicyMonthlyCost,
} from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';
import type { InvestmentCategory } from '../../types/game';
import { formatManWon } from '../../utils/format';

type AssetTab = InvestmentCategory | 'OWNED';

export function FinanceTab() {
  const budget = useGameStore((s) => s.budget);
  const tuition = useGameStore((s) => s.tuitionPerSemester);
  const students = useGameStore((s) => s.students);
  const professors = useGameStore((s) => s.professors);
  const facilities = useGameStore((s) => s.facilities);
  const policies = useGameStore((s) => s.policies);
  const investments = useGameStore((s) => s.investments);
  const financialLogs = useGameStore((s) => s.financialLogs);

  const buyInvestment = useGameStore((s) => s.buyInvestment);
  const sellInvestment = useGameStore((s) => s.sellInvestment);

  const [assetTab, setAssetTab] = useState<AssetTab>('BOND');

  const campus = useMemo(() => calculateCampusBonuses(facilities), [facilities]);
  const faculty = useMemo(() => calculateFacultySummary(professors), [professors]);
  const policyCost = useMemo(() => getPolicyMonthlyCost(policies), [policies]);
  const activeCount = useMemo(
    () => students.filter((s) => s.grade !== 'NSU').length,
    [students]
  );

  const semNetTuition = Math.round(activeCount * tuition * 0.62);
  const monthlyBurn =
    faculty.monthlyPayroll + campus.monthlyMaintenance + policyCost - campus.monthlyRevenue;

  const portfolioStats = useMemo(() => {
    let totalVal = 0;
    let totalPnl = 0;
    let highRiskVal = 0;
    let monthlyBondInterest = 0;
    let monthlyStockDiv = 0;
    let monthlyRent = 0;
    let ownedCount = 0;

    for (const a of investments) {
      if (a.ownedUnits > 0) {
        ownedCount++;
        const val = a.ownedUnits * a.currentPrice;
        totalVal += val;
        totalPnl += a.ownedUnits * (a.currentPrice - a.avgBuyPrice);
        if (a.isHighRisk) highRiskVal += val;

        const monthlyInc = a.ownedUnits * getMonthlyIncomePerUnit(a);
        if (a.category === 'BOND') monthlyBondInterest += monthlyInc;
        else if (a.category === 'STOCK') monthlyStockDiv += monthlyInc;
        else if (a.category === 'REAL_ESTATE') monthlyRent += monthlyInc;
      }
    }

    return {
      totalVal,
      totalPnl,
      highRiskVal,
      monthlyBondInterest,
      monthlyStockDiv,
      monthlyRent,
      totalMonthlyIncome: monthlyBondInterest + monthlyStockDiv + monthlyRent,
      ownedCount,
    };
  }, [investments]);

  const totalAssets = Math.max(0, budget) + portfolioStats.totalVal;
  const highRiskPct = totalAssets > 0 ? Math.round((portfolioStats.highRiskVal / totalAssets) * 100) : 0;

  const visibleAssets = useMemo(() => {
    if (assetTab === 'OWNED') return investments.filter((a) => a.ownedUnits > 0);
    return investments.filter((a) => a.category === assetTab);
  }, [investments, assetTab]);

  const categoryTabs: { id: AssetTab; label: string; count: number; icon: typeof Landmark }[] = [
    {
      id: 'BOND',
      label: '채권',
      count: investments.filter((a) => a.category === 'BOND').length,
      icon: Landmark,
    },
    {
      id: 'STOCK',
      label: '주식',
      count: investments.filter((a) => a.category === 'STOCK').length,
      icon: LineChartIcon,
    },
    {
      id: 'REAL_ESTATE',
      label: '부동산',
      count: investments.filter((a) => a.category === 'REAL_ESTATE').length,
      icon: Building,
    },
    {
      id: 'OWNED',
      label: '보유',
      count: portfolioStats.ownedCount,
      icon: Coins,
    },
  ];

  const yieldLabelByCategory: Record<InvestmentCategory, string> = {
    BOND: '이자',
    STOCK: '배당',
    REAL_ESTATE: '월세',
  };

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" />
          재정 리포트 & 발전기금 자산운용
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          채권 이자, 주식 배당, 부동산 월세로 안정적인 학교 현금흐름을 구축하세요.
        </p>
      </div>

      {/* Cashflow Summary */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-slate-800 space-y-2">
        <div className="flex justify-between items-center pb-2 border-b border-slate-800">
          <span className="text-slate-400">가용 현금 예산</span>
          <span
            className={`text-sm font-extrabold tabular-nums ${
              budget < 0 ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {formatManWon(budget)}원
          </span>
        </div>

        <div className="space-y-1 text-[11px] tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-400">학기 등록금 순수입 (3월, 9월)</span>
            <span className="text-emerald-300 font-bold">+{formatManWon(semNetTuition)}원</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">교수진 월 급여 ({faculty.totalHired}명)</span>
            <span className="text-rose-300">-{formatManWon(faculty.monthlyPayroll)}원</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">시설 월 유지비 ({facilities.length}동)</span>
            <span className="text-rose-300">-{formatManWon(campus.monthlyMaintenance)}원</span>
          </div>
          {policyCost > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-400">정책 월 운영비</span>
              <span className="text-rose-300">-{formatManWon(policyCost)}원</span>
            </div>
          )}
          {campus.monthlyRevenue > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-400">카페/복사실 월 부수입</span>
              <span className="text-emerald-300">+{formatManWon(campus.monthlyRevenue)}원</span>
            </div>
          )}
          {portfolioStats.totalMonthlyIncome > 0 && (
            <div className="flex justify-between">
              <span className="text-amber-300">월 투자 수익 (이자/배당/월세)</span>
              <span className="text-emerald-300 font-bold">
                +{formatManWon(portfolioStats.totalMonthlyIncome)}원
              </span>
            </div>
          )}
          <div className="pt-1.5 border-t border-slate-800 flex justify-between font-bold">
            <span className="text-slate-200">월간 순현금 수지</span>
            <span
              className={
                portfolioStats.totalMonthlyIncome - monthlyBurn >= 0
                  ? 'text-emerald-300'
                  : 'text-amber-300'
              }
            >
              {formatManWon(portfolioStats.totalMonthlyIncome - monthlyBurn, true)}원/월
            </span>
          </div>
        </div>
      </div>

      {/* Endowment Investments Section (채권 3 / 주식 5 / 부동산 4) */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-amber-500/25 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-200">📈 발전기금 포트폴리오</span>
          <div className="text-right text-[10px] tabular-nums">
            <span className="text-slate-400">평가액 </span>
            <strong className="text-amber-300">{formatManWon(portfolioStats.totalVal)}원</strong>
            {portfolioStats.totalVal > 0 && (
              <span
                className={`ml-1.5 font-bold ${
                  portfolioStats.totalPnl >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                ({formatManWon(portfolioStats.totalPnl, true)})
              </span>
            )}
          </div>
        </div>

        {/* Monthly Passive Cashflow Breakdown */}
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px] tabular-nums">
          <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400">월 채권이자</div>
            <div className="font-bold text-sky-300 mt-0.5">
              +{formatManWon(portfolioStats.monthlyBondInterest)}
            </div>
          </div>
          <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400">월 주식배당</div>
            <div className="font-bold text-emerald-300 mt-0.5">
              +{formatManWon(portfolioStats.monthlyStockDiv)}
            </div>
          </div>
          <div className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-800">
            <div className="text-slate-400">월 부동산월세</div>
            <div className="font-bold text-amber-300 mt-0.5">
              +{formatManWon(portfolioStats.monthlyRent)}
            </div>
          </div>
        </div>

        {/* High Risk MOE Audit Meter */}
        <div
          className={`p-2 rounded-lg border text-[10px] flex items-center justify-between ${
            highRiskPct > 40
              ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
              : 'bg-slate-900/70 border-slate-800 text-slate-400'
          }`}
        >
          <span className="flex items-center gap-1">
            {highRiskPct > 40 && <AlertTriangle className="w-3 h-3 text-rose-400" />}
            고위험 주식 비중 (40% 초과 손실 시 교육부 감사)
          </span>
          <strong className={`tabular-nums ${highRiskPct > 40 ? 'text-rose-300' : 'text-slate-200'}`}>
            {highRiskPct}%
          </strong>
        </div>

        {/* 3 Asset Categories + Owned Filter */}
        <div className="grid grid-cols-4 gap-1">
          {categoryTabs.map((tab) => {
            const Icon = tab.icon;
            const active = assetTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setAssetTab(tab.id)}
                className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{tab.label}</span>
                <span className="opacity-75 tabular-nums">({tab.count})</span>
              </button>
            );
          })}
        </div>

        {/* Asset Cards */}
        <div className="space-y-2.5">
          {visibleAssets.length === 0 ? (
            <div className="py-6 text-center text-[11px] text-slate-500 bg-slate-900/50 rounded-lg border border-slate-800/70">
              보유 중인 투자 자산이 없습니다. 채권, 주식, 부동산 탭에서 매수해 보세요.
            </div>
          ) : (
            visibleAssets.map((asset) => {
              const prev = asset.priceHistory[asset.priceHistory.length - 2] ?? asset.currentPrice;
              const diffPct = prev > 0 ? ((asset.currentPrice - prev) / prev) * 100 : 0;
              const pnl =
                asset.ownedUnits > 0
                  ? (asset.currentPrice - asset.avgBuyPrice) * asset.ownedUnits
                  : 0;
              const monthlyPerUnit = getMonthlyIncomePerUnit(asset);
              const annualPct = (asset.annualYieldRate * 100).toFixed(1);
              const chartData = asset.priceHistory.map((p, idx) => ({ idx, price: p }));
              const strokeColor =
                asset.category === 'BOND'
                  ? '#38bdf8'
                  : asset.category === 'REAL_ESTATE'
                  ? '#fbbf24'
                  : asset.isHighRisk
                  ? '#f43f5e'
                  : diffPct >= 0
                  ? '#34d399'
                  : '#fb7185';

              return (
                <div
                  key={asset.id}
                  className="p-2.5 rounded-lg bg-slate-900/85 border border-slate-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 flex items-center gap-1.5 flex-wrap">
                        <span>{asset.name}</span>
                        <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 text-[9px] font-semibold">
                          {asset.subLabel}
                        </span>
                        {asset.isHighRisk && (
                          <span className="px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[9px] font-bold">
                            고위험
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums flex items-center gap-1.5 mt-0.5 flex-wrap">
                        <span className="text-slate-200 font-semibold">
                          {formatManWon(asset.currentPrice)}원
                        </span>
                        <span
                          className={`inline-flex items-center font-semibold ${
                            diffPct >= 0 ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {diffPct >= 0 ? (
                            <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                          ) : (
                            <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
                          )}
                          {diffPct >= 0 ? '+' : ''}
                          {diffPct.toFixed(1)}%
                        </span>
                        <span className="text-amber-300/95 font-semibold">
                          연 {yieldLabelByCategory[asset.category]} {annualPct}% (월{' '}
                          {formatManWon(monthlyPerUnit)})
                        </span>
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <div className="text-[10px] text-slate-300 font-semibold">
                        보유 {asset.ownedUnits}
                        {asset.unitLabel}
                      </div>
                      {asset.ownedUnits > 0 && (
                        <div
                          className={`text-[10px] font-bold ${
                            pnl >= 0 ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {formatManWon(pnl, true)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recharts Mini Sparkline */}
                  <div className="h-11 w-full bg-slate-950/60 rounded px-1 pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <YAxis hide domain={['dataMin * 0.97', 'dataMax * 1.03']} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid #334155',
                            borderRadius: '6px',
                            fontSize: '10px',
                            padding: '2px 6px',
                          }}
                          labelFormatter={() => ''}
                          formatter={(val) => [`${formatManWon(Number(val))}원`, '시세']}
                        />
                        <Line
                          type="monotone"
                          dataKey="price"
                          stroke={strokeColor}
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-emerald-300/90 tabular-nums">
                      {asset.ownedUnits > 0
                        ? `매월 +${formatManWon(asset.ownedUnits * monthlyPerUnit)}원 수령`
                        : `1${asset.unitLabel} 보유 시 월 +${formatManWon(monthlyPerUnit)}원`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => buyInvestment(asset.id, 1)}
                        disabled={budget < asset.currentPrice}
                        className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                      >
                        +1 매수
                      </button>
                      {asset.category !== 'REAL_ESTATE' && (
                        <button
                          onClick={() => buyInvestment(asset.id, 5)}
                          disabled={budget < asset.currentPrice * 5}
                          className="px-2 py-0.5 rounded bg-emerald-700/80 hover:bg-emerald-600 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                        >
                          +5
                        </button>
                      )}
                      <button
                        onClick={() => sellInvestment(asset.id, 1)}
                        disabled={asset.ownedUnits < 1}
                        className="px-2 py-0.5 rounded bg-rose-600/80 hover:bg-rose-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                      >
                        -1 매도
                      </button>
                      {asset.ownedUnits > 1 && (
                        <button
                          onClick={() => sellInvestment(asset.id, asset.ownedUnits)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-900/60 text-slate-300 text-[10px] font-bold cursor-pointer"
                        >
                          전량
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Recent Financial Logs */}
      <div className="space-y-1.5">
        <div className="font-bold text-slate-200">최근 회계 장부</div>
        <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
          {financialLogs.slice(0, 14).map((log) => (
            <div
              key={log.id}
              className="px-2 py-1.5 rounded bg-slate-900/70 border border-slate-800/70 flex items-center justify-between gap-2 text-[10px]"
            >
              <div className="truncate text-slate-300">
                <span className="text-slate-500 mr-1 tabular-nums">
                  [{log.year}년 {log.month}월]
                </span>
                {log.label}
              </div>
              <span
                className={`shrink-0 font-bold tabular-nums ${
                  log.amount >= 0 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {formatManWon(log.amount, true)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
