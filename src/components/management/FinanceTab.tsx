import { useMemo } from 'react';
import { AlertTriangle, Coins, TrendingDown, TrendingUp } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import {
  calculateCampusBonuses,
  calculateFacultySummary,
  getPolicyMonthlyCost,
} from '../../engine/simulation';
import { useGameStore } from '../../store/useGameStore';
import { formatManWon } from '../../utils/format';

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
  const totalPortfolioVal = investments.reduce(
    (acc, a) => acc + a.ownedUnits * a.currentPrice,
    0
  );
  const highRiskVal = investments
    .filter((a) => a.category === 'THEME_STOCK' || a.category === 'CRYPTO')
    .reduce((acc, a) => acc + a.ownedUnits * a.currentPrice, 0);
  const totalAssets = Math.max(0, budget) + totalPortfolioVal;
  const highRiskPct = totalAssets > 0 ? Math.round((highRiskVal / totalAssets) * 100) : 0;

  return (
    <div className="space-y-3.5 text-xs">
      <div>
        <h3 className="text-sm font-extrabold text-amber-200 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" />
          재정 리포트 & 발전기금 투자
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          3월, 9월 등록금 유입과 매월 고정 지출, 발전기금 운용 현황을 관리합니다.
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
          <div className="pt-1.5 border-t border-slate-800 flex justify-between font-bold">
            <span className="text-slate-200">월간 순고정 지출</span>
            <span className="text-amber-300">-{formatManWon(monthlyBurn)}원/월</span>
          </div>
        </div>
      </div>

      {/* Endowment Investments with Recharts Mini Line Charts */}
      <div className="p-3 rounded-xl bg-[#10182b] border border-amber-500/25 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-200">📈 발전기금 투자 (실시간 차트)</span>
          <span className="text-[10px] text-slate-300 tabular-nums">
            평가액 <strong className="text-amber-300">{formatManWon(totalPortfolioVal)}원</strong>
          </span>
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
            고위험 자산 비중 (40% 초과 손실 시 교육부 감사)
          </span>
          <strong className={`tabular-nums ${highRiskPct > 40 ? 'text-rose-300' : 'text-slate-200'}`}>
            {highRiskPct}%
          </strong>
        </div>

        <div className="space-y-2.5">
          {investments.map((asset) => {
            const prev = asset.priceHistory[asset.priceHistory.length - 2] ?? asset.currentPrice;
            const diffPct = prev > 0 ? ((asset.currentPrice - prev) / prev) * 100 : 0;
            const pnl =
              asset.ownedUnits > 0
                ? (asset.currentPrice - asset.avgBuyPrice) * asset.ownedUnits
                : 0;
            const chartData = asset.priceHistory.map((p, idx) => ({ idx, price: p }));
            const strokeColor =
              asset.category === 'CRYPTO'
                ? '#f59e0b'
                : asset.category === 'THEME_STOCK'
                ? '#f43f5e'
                : diffPct >= 0
                ? '#34d399'
                : '#fb7185';
            const isHighRisk = asset.category === 'THEME_STOCK' || asset.category === 'CRYPTO';

            return (
              <div
                key={asset.id}
                className="p-2.5 rounded-lg bg-slate-900/85 border border-slate-800 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-100 flex items-center gap-1.5">
                      <span>{asset.name}</span>
                      {isHighRisk && (
                        <span className="px-1 py-0.2 rounded bg-rose-500/20 text-rose-300 text-[9px] font-bold">
                          고위험
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-400 tabular-nums flex items-center gap-1.5 mt-0.5">
                      <span>현재가 {formatManWon(asset.currentPrice)}</span>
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
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[10px] text-slate-400">보유 {asset.ownedUnits}주</div>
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
                <div className="h-12 w-full bg-slate-950/60 rounded px-1 pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <YAxis hide domain={['dataMin * 0.96', 'dataMax * 1.04']} />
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

                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => buyInvestment(asset.id, 1)}
                    disabled={budget < asset.currentPrice}
                    className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                  >
                    +1 매수
                  </button>
                  <button
                    onClick={() => buyInvestment(asset.id, 5)}
                    disabled={budget < asset.currentPrice * 5}
                    className="px-2 py-0.5 rounded bg-emerald-700/80 hover:bg-emerald-600 disabled:opacity-35 text-white text-[10px] font-bold cursor-pointer"
                  >
                    +5
                  </button>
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
            );
          })}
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
