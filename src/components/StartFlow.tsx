import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

/** 8-bit 도트 픽셀아트 천칭(저울) 아이콘 SVG */
function PixelScalesEmblem() {
  return (
    <svg
      viewBox="0 0 24 20"
      className="w-16 h-14 mx-auto drop-shadow-[0_0_16px_rgba(251,191,36,0.45)]"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* 중앙 기둥 & 받침 */}
      <rect x="11" y="1" width="2" height="15" fill="#fbbf24" />
      <rect x="8" y="16" width="8" height="2" fill="#d97706" />
      <rect x="6" y="18" width="12" height="2" fill="#f59e0b" />
      {/* 상단 가로 막대 */}
      <rect x="3" y="4" width="18" height="2" fill="#fde68a" />
      <rect x="10" y="2" width="4" height="2" fill="#fef3c7" />
      {/* 왼쪽 접시 줄 & 접시 */}
      <rect x="4" y="6" width="1" height="5" fill="#cbd5e1" />
      <rect x="7" y="6" width="1" height="5" fill="#cbd5e1" />
      <rect x="2" y="11" width="7" height="2" fill="#fbbf24" />
      <rect x="3" y="13" width="5" height="1" fill="#d97706" />
      {/* 오른쪽 접시 줄 & 접시 */}
      <rect x="16" y="6" width="1" height="5" fill="#cbd5e1" />
      <rect x="19" y="6" width="1" height="5" fill="#cbd5e1" />
      <rect x="15" y="11" width="7" height="2" fill="#fbbf24" />
      <rect x="16" y="13" width="5" height="1" fill="#d97706" />
    </svg>
  );
}

/** 도트 감성 픽셀 그리드 로고 배너 */
function PixelLogoHeader() {
  return (
    <div className="text-center space-y-3">
      <PixelScalesEmblem />
      <div className="inline-block px-6 py-4 rounded-xl bg-[#0d1527] border-2 border-amber-400/70 shadow-[4px_4px_0px_0px_rgba(217,167,62,0.55),0_0_40px_rgba(245,158,11,0.18)]">
        <div
          className="text-3xl sm:text-5xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-amber-600"
          style={{
            textShadow: '0 3px 0 rgba(120, 53, 15, 0.55)',
            letterSpacing: '0.14em',
          }}
        >
          로스쿨 타이쿤
        </div>
        <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-mono tracking-[0.28em] text-emerald-300/90 uppercase">
          <span className="inline-block w-2 h-2 bg-amber-400" />
          <span>LAW SCHOOL TYCOON</span>
          <span className="inline-block w-2 h-2 bg-amber-400" />
        </div>
      </div>
      <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
        지방 미니 로스쿨의 신임 원장이 되어
        <br />
        <strong className="text-amber-200">인가 정원 150명 & 전국 1위 초일류 로스쿨</strong>로 키워내세요!
      </p>
    </div>
  );
}

const PRESET_NAMES = ['한빛대', '청룡대', '서해대', '금강대', '백두대', '가람대'];

interface TutorialStep {
  title: string;
  badge: string;
  body: string;
  tip: string;
  icon: typeof Building2;
  applyPreview?: () => void;
}

export function StartFlow() {
  const onboardingPhase = useGameStore((s) => s.onboardingPhase);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);
  const savedSchoolName = useGameStore((s) => s.schoolName);
  const savedYear = useGameStore((s) => s.year);
  const savedMonth = useGameStore((s) => s.month);
  const savedRank = useGameStore((s) => s.rank);

  const goToNaming = useGameStore((s) => s.goToNaming);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const confirmSchoolName = useGameStore((s) => s.confirmSchoolName);
  const finishTutorial = useGameStore((s) => s.finishTutorial);
  const setMainView = useGameStore((s) => s.setMainView);
  const setManagementTab = useGameStore((s) => s.setManagementTab);

  const [inputName, setInputName] = useState('한빛대');
  const [tutStep, setTutStep] = useState(0);

  if (onboardingPhase === 'PLAYING') return null;

  // 1) 타이틀 스크린 (도트 로고 + 시작하기 / 이어하기)
  if (onboardingPhase === 'TITLE') {
    return (
      <div className="fixed inset-0 z-[70] bg-[#070b14] flex flex-col items-center justify-center p-6 overflow-hidden">
        {/* 픽셀 도트 그리드 배경 패턴 */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(217,167,62,0.55) 1px, transparent 1px), radial-gradient(rgba(56,189,248,0.25) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
            backgroundPosition: '0 0, 12px 12px',
          }}
        />

        <div className="relative z-10 max-w-lg w-full flex flex-col items-center gap-8">
          <PixelLogoHeader />

          <div className="w-full max-w-xs space-y-3">
            <button
              onClick={goToNaming}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-base shadow-[0_4px_0_0_#92400e,0_0_24px_rgba(245,158,11,0.35)] active:translate-y-0.5 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>새 게임 시작하기</span>
            </button>

            {hasSavedGame && (
              <button
                onClick={continueSavedGame}
                className="w-full py-3 px-5 rounded-xl bg-[#111a2e] hover:bg-[#17233d] border-2 border-emerald-500/50 text-emerald-200 font-bold text-sm transition-all flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  <span>이어하기 ({savedSchoolName})</span>
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {savedYear}년차 {savedMonth}월 / {savedRank}위
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-500">
            <span>2.5D 도트 캠퍼스 빌더</span>
            <span>/</span>
            <span>개별 재학생 시뮬레이션</span>
            <span>/</span>
            <span>20슬롯 교수 가챠</span>
            <span>/</span>
            <span>자동 저장 지원</span>
          </div>
        </div>
      </div>
    );
  }

  // 2) 학교 이름 정하기 화면
  if (onboardingPhase === 'NAMING') {
    const preview =
      inputName.trim().endsWith('로스쿨') || inputName.trim().endsWith('법학전문대학원')
        ? inputName.trim()
        : `${inputName.trim() || '한빛대'} 로스쿨`;

    return (
      <div className="fixed inset-0 z-[70] bg-[#070b14]/95 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#0e1526] border-2 border-amber-400/60 shadow-[0_0_50px_rgba(0,0,0,0.8)] p-6 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
              <Sparkles className="w-3 h-3" />
              신임 원장 임명장
            </div>
            <h2 className="text-xl font-black text-white">로스쿨 이름을 정해주세요</h2>
            <p className="text-xs text-slate-400">
              정원 40명의 지방 미니 로스쿨에서 출발해 전국 1위에 도전합니다.
            </p>
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-slate-300">학교명 입력</label>
            <input
              type="text"
              value={inputName}
              maxLength={14}
              onChange={(e) => setInputName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setTutStep(0);
                  confirmSchoolName(inputName);
                }
              }}
              placeholder="예: 한빛대"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-amber-100"
              autoFocus
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_NAMES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setInputName(preset)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    inputName === preset
                      ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
            <div className="text-[11px] text-slate-400">공식 교명 미리보기</div>
            <div className="text-base font-black text-amber-300 mt-0.5">⚖️ {preview}</div>
          </div>

          <button
            onClick={() => {
              setTutStep(0);
              confirmSchoolName(inputName);
            }}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>교명 확정하고 캠퍼스 둘러보기</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // 3) 인터랙티브 간단 튜토리얼 (실제 화면을 둘러보며 안내)
  const steps: TutorialStep[] = [
    {
      title: '1. 상단 HUD와 학사 사이클 안내',
      badge: '1 / 5',
      body: '상단 바에서 연도/월, 배속(0x~4x), 예산, 원장 AP, 정원, 전국 랭킹을 한눈에 볼 수 있습니다. 1년차는 2월 신입생(3기) 입학으로 시작하며, 1기 3학년들은 올해 6/8/10모와 졸시를 거쳐 내년 1월 첫 변호사시험에 응시합니다.',
      tip: '3월과 9월에 등록금이 수납되고 원장 AP(5포인트)가 완충됩니다.',
      icon: Trophy,
      applyPreview: () => {
        setMainView('CAMPUS');
        setManagementTab('FACULTY');
      },
    },
    {
      title: '2. 2.5D 도트 캠퍼스 빌더 & 시너지',
      badge: '2 / 5',
      body: '중앙 캠퍼스 뷰는 마우스 드래그로 이동, 휠로 줌할 수 있습니다. 우측 [건축] 탭에서 시설을 골라 원하는 타일에 직접 배치해 보세요! 열람실 옆에 카페를 두면 카페인 동선(+10%), 모의법정 옆에 연구실을 두면 실무 밀착(+15%) 시너지가 발동합니다.',
      tip: '건물을 클릭하면 Lv.1~3 리모델링과 철거가 가능하며, 캠퍼스 위 학생 캐릭터를 클릭하면 바로 프로필이 열립니다.',
      icon: Building2,
      applyPreview: () => {
        setMainView('CAMPUS');
        setManagementTab('BUILD');
      },
    },
    {
      title: '3. 재학생 명부 & 원장 직접 개입',
      badge: '3 / 5',
      body: '[재학생 명부] 탭에서는 1~3학년 120명 전원의 출신 학부, 학점, LEET, 특이정성(CPA, 변리사 등), 로스쿨 내신, 모의고사, 반수 위험도를 확인할 수 있습니다.',
      tip: '학생 행을 클릭하면 우측 프로필에서 1:1 면담(AP 1), 특별 장학금(500만), 검클빅 추천서, 10월 졸시 구제/유급을 직접 지시할 수 있습니다.',
      icon: ClipboardList,
      applyPreview: () => {
        setMainView('ROSTER');
      },
    },
    {
      title: '4. 교수 가챠(20슬롯) & 6대 경영 패널',
      badge: '4 / 5',
      body: '우측 경영 패널에서 입시/등록금, 교수 20슬롯(민9, 형5, 공4, 선2) 채용 가챠, 건축, 6대 학사 정책, 발전기금 실시간 차트 투자, 전국 26개교 랭킹을 언제든 관리할 수 있습니다.',
      tip: '변시 부적합 지뢰 학자 교수는 피하고, 민재실/검실 전관 실무가 교수를 영입하면 검클빅 배출이 크게 늘어납니다.',
      icon: Users,
      applyPreview: () => {
        setMainView('CAMPUS');
        setManagementTab('FACULTY');
      },
    },
    {
      title: '자, 이제 시작해 볼까요?',
      badge: '준비 완료',
      body: `이제 ${savedSchoolName}의 신임 원장으로서 첫 학기를 열 시간입니다! 1학년(3기) 신입생 40명이 캠퍼스에 도착했습니다. 정원 150명과 전국 1위를 향해 경영을 시작해 보세요.`,
      tip: '진행 중에는 8-bit 효과음(상단 스피커 버튼으로 ON/OFF)과 자동 저장이 함께 작동합니다.',
      icon: Sparkles,
      applyPreview: () => {
        setMainView('CAMPUS');
        setManagementTab('FACULTY');
      },
    },
  ];

  const current = steps[tutStep];
  const StepIcon = current.icon;

  const goStep = (nextIdx: number) => {
    setTutStep(nextIdx);
    steps[nextIdx]?.applyPreview?.();
  };

  return (
    <div className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-[#0e1526]/95 border-2 border-amber-400/65 shadow-[0_0_45px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-amber-950/50 via-[#131d36] to-sky-950/50 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StepIcon className="w-5 h-5 text-amber-300" />
            <h3 className="text-sm font-extrabold text-amber-100">{current.title}</h3>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-[11px] font-bold text-amber-300">
            {current.badge}
          </span>
        </div>

        <div className="p-5 space-y-3 text-xs">
          <p className="text-slate-200 leading-relaxed text-[13px]">{current.body}</p>
          <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/35 text-emerald-200 text-[11px] leading-relaxed">
            💡 {current.tip}
          </div>

          {/* 진행 점 */}
          <div className="flex items-center justify-center gap-1.5 pt-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => goStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === tutStep ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="px-5 py-3 bg-[#090f1d] border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={finishTutorial}
            className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
          >
            튜토리얼 건너뛰기
          </button>

          <div className="flex items-center gap-2">
            {tutStep > 0 && (
              <button
                onClick={() => goStep(tutStep - 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                이전
              </button>
            )}
            {tutStep < steps.length - 1 ? (
              <button
                onClick={() => goStep(tutStep + 1)}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
              >
                <span>다음</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={finishTutorial}
                className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span>3기 신입생 맞이하기!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
