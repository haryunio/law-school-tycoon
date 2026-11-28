import type { InvestmentAsset } from '../types/game';

/**
 * 발전기금 투자 3대 자산군 (채권 3종 / 주식 5종 / 부동산 4종 = 총 12종)
 * - 채권: 연 3.5% ~ 4.8% 이자 + 금리/환율에 따른 시세 변동
 * - 주식: 연 0.5% ~ 3.4% 배당 + 종목별 시세 변동
 * - 부동산: 1억 원룸 ~ 25억 서초 오피스빌딩, 연 7.2% ~ 9.6% 월세 수익 + 시세 변동
 */
export const INITIAL_INVESTMENTS: InvestmentAsset[] = [
  // ===================== 1. 채권 (3종) =====================
  {
    id: 'bond-kr-short',
    name: '대한민국 국고채 3년물',
    category: 'BOND',
    subLabel: '국내 단기채',
    unitLabel: '구좌',
    currentPrice: 1000, // 1,000만 원
    priceHistory: [994, 996, 998, 997, 1000],
    volatility: 0.008,
    drift: 0.001,
    annualYieldRate: 0.036, // 연 3.6% (구좌당 월 3만)
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'bond-kr-long',
    name: '대한민국 국고채 10년물',
    category: 'BOND',
    subLabel: '국내 장기채',
    unitLabel: '구좌',
    currentPrice: 1500, // 1,500만 원
    priceHistory: [1470, 1495, 1480, 1510, 1500],
    volatility: 0.022,
    drift: 0.0015,
    annualYieldRate: 0.043, // 연 4.3%
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'bond-us-long',
    name: '미국 장기국채 (US 20Y)',
    category: 'BOND',
    subLabel: '해외 장기채',
    unitLabel: '구좌',
    currentPrice: 2000, // 2,000만 원
    priceHistory: [1940, 2030, 1970, 2040, 2000],
    volatility: 0.038,
    drift: 0.002,
    annualYieldRate: 0.049, // 연 4.9%
    ownedUnits: 0,
    avgBuyPrice: 0,
  },

  // ===================== 2. 주식 (5종) =====================
  {
    id: 'stock-kr-div',
    name: '국내 금융/통신 고배당주',
    category: 'STOCK',
    subLabel: '안정 배당주',
    unitLabel: '주',
    currentPrice: 800, // 800만 원
    priceHistory: [785, 795, 790, 810, 800],
    volatility: 0.042,
    drift: 0.0035,
    annualYieldRate: 0.032, // 연 3.2% 배당
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'stock-kr-semi',
    name: '국내 대형 반도체/전자',
    category: 'STOCK',
    subLabel: '국내 우량주',
    unitLabel: '주',
    currentPrice: 1200, // 1,200만 원
    priceHistory: [1130, 1180, 1150, 1240, 1200],
    volatility: 0.072,
    drift: 0.0055,
    annualYieldRate: 0.025, // 연 2.5% 배당
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'stock-us-sp500',
    name: '미국 S&P500 인덱스 ETF',
    category: 'STOCK',
    subLabel: '해외 지수 ETF',
    unitLabel: '주',
    currentPrice: 2500, // 2,500만 원
    priceHistory: [2380, 2420, 2465, 2450, 2500],
    volatility: 0.052,
    drift: 0.007,
    annualYieldRate: 0.021, // 연 2.1% 배당
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'stock-us-ai',
    name: '미국 빅테크 AI 성장주',
    category: 'STOCK',
    subLabel: '해외 성장주',
    unitLabel: '주',
    currentPrice: 3000, // 3,000만 원
    priceHistory: [2720, 3150, 2890, 3210, 3000],
    volatility: 0.13,
    drift: 0.009,
    annualYieldRate: 0.018, // 연 1.8% 배당
    isHighRisk: true,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 'stock-kr-bio',
    name: '국장 바이오/신약 테마주',
    category: 'STOCK',
    subLabel: '고위험 테마주',
    unitLabel: '주',
    currentPrice: 1000, // 1,000만 원
    priceHistory: [860, 1180, 920, 1090, 1000],
    volatility: 0.21,
    drift: 0.006,
    annualYieldRate: 0.008, // 연 0.8% 소액 배당
    isHighRisk: true,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },

  // ===================== 3. 부동산 (4종) =====================
  {
    id: 're-studio',
    name: '대학가 원룸',
    category: 'REAL_ESTATE',
    subLabel: '월세 수익형',
    unitLabel: '채',
    currentPrice: 10000, // 1억 원 -> 연 7.8% = 월세 약 65만 원
    priceHistory: [9850, 9900, 9940, 9980, 10000],
    volatility: 0.012,
    drift: 0.002,
    annualYieldRate: 0.078,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 're-retail',
    name: '대학가 상가',
    category: 'REAL_ESTATE',
    subLabel: '상권 임대형',
    unitLabel: '채',
    currentPrice: 30000, // 3억 원 -> 연 8.4% = 월세 약 210만 원
    priceHistory: [29400, 29650, 29500, 29850, 30000],
    volatility: 0.018,
    drift: 0.0025,
    annualYieldRate: 0.084,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 're-apt',
    name: '수도권 역세권 아파트',
    category: 'REAL_ESTATE',
    subLabel: '시세+임대형',
    unitLabel: '채',
    currentPrice: 80000, // 8억 원 -> 연 7.4% = 월세 약 493만 원
    priceHistory: [77800, 78500, 79100, 79600, 80000],
    volatility: 0.022,
    drift: 0.0038,
    annualYieldRate: 0.074,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
  {
    id: 're-office',
    name: '서초동 오피스 빌딩',
    category: 'REAL_ESTATE',
    subLabel: '대형 법조타운 빌딩',
    unitLabel: '동',
    currentPrice: 250000, // 25억 원 -> 연 9.6% = 월세 약 2,000만 원
    priceHistory: [244000, 246000, 247500, 249000, 250000],
    volatility: 0.025,
    drift: 0.004,
    annualYieldRate: 0.096,
    ownedUnits: 0,
    avgBuyPrice: 0,
  },
];

/** 특정 투자 종목의 1구좌당 월 예상 이자/배당/월세 (만원) */
export function getMonthlyIncomePerUnit(asset: InvestmentAsset): number {
  return Math.round((asset.currentPrice * asset.annualYieldRate) / 12);
}
