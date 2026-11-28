import { useEffect } from 'react';
import { Briefcase, Building2, ClipboardList, Trophy } from 'lucide-react';
import { CampusCanvas } from './components/CampusCanvas';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import { EndingModal } from './components/EndingModal';
import { EventPopup } from './components/EventPopup';
import { NewsTicker } from './components/NewsTicker';
import { StartFlow } from './components/StartFlow';
import { TopHud } from './components/TopHud';
import { ViewSwitcher } from './components/ViewSwitcher';
import { ManagementPanel } from './components/management/ManagementPanel';
import { HallOfFameView } from './components/roster/HallOfFameView';
import { StudentProfileDrawer } from './components/roster/StudentProfileDrawer';
import { StudentRosterView } from './components/roster/StudentRosterView';
import { useGameStore } from './store/useGameStore';

export default function App() {
  const mainView = useGameStore((s) => s.mainView);
  const mobileShowManagement = useGameStore((s) => s.mobileShowManagement);
  const selectedStudentId = useGameStore((s) => s.selectedStudentId);
  const students = useGameStore((s) => s.students);
  const alumniCount = useGameStore((s) => s.alumniHallOfFame.length);
  const setMainView = useGameStore((s) => s.setMainView);
  const setMobileShowManagement = useGameStore((s) => s.setMobileShowManagement);
  const tick = useGameStore((s) => s.tick);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const dismissToast = useGameStore((s) => s.dismissToast);

  const activeStudents = students.filter((s) => s.grade !== 'NSU').length;

  // 메인 시간 루프 (1개월 = 7.5초 @ 1x, 1년 = 90초)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const deltaMs = Math.min(120, now - lastTime);
      lastTime = now;
      tick(deltaMs);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [tick]);

  // 토스트 알림 자동 해제
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      dismissToast();
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage, dismissToast]);

  return (
    <div className="h-[100dvh] w-screen flex flex-col bg-[#070b14] text-slate-100 overflow-hidden">
      {/* 1. 고정 상단 HUD (모바일 2줄 컴팩트 / 데스크탑 풀 HUD) */}
      <TopHud />

      {/* 2. 메인 컨테이너 (데스크탑: 좌우 분할 / 모바일: 풀폭 탭 전환) */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* 중앙 메인 스테이지 (모바일에서 경영 패널 열려있으면 숨김, 데스크탑은 항상 표시) */}
        <main
          className={`flex-1 min-w-0 flex-col overflow-hidden ${
            mobileShowManagement ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* 데스크탑 상단 뷰 스위처 (모바일은 하단 네비게이션 사용) */}
          <div className="hidden lg:block">
            <ViewSwitcher />
          </div>
          <div className="flex-1 min-h-0 overflow-hidden relative">
            {mainView === 'CAMPUS' && <CampusCanvas />}
            {mainView === 'ROSTER' && <StudentRosterView />}
            {mainView === 'HALL_OF_FAME' && <HallOfFameView />}
          </div>
        </main>

        {/* 우측 도킹 6대 경영 패널 (데스크탑: 360~400px 고정 / 모바일: 경영 탭 선택 시 풀폭) */}
        <div
          className={`h-full overflow-hidden ${
            mobileShowManagement
              ? 'w-full lg:w-[360px] xl:w-[400px] lg:shrink-0 block'
              : 'hidden lg:block lg:w-[360px] xl:w-[400px] lg:shrink-0'
          }`}
        >
          {selectedStudentId ? (
            <div className="hidden lg:block h-full">
              <StudentProfileDrawer />
            </div>
          ) : (
            <ManagementPanel />
          )}
          {/* 모바일에서 경영 탭일 때 프로필이 열리면 아래 오버레이가 덮음 */}
          {selectedStudentId && (
            <div className="lg:hidden h-full">
              <ManagementPanel />
            </div>
          )}
        </div>

        {/* 모바일 전용 학생 상세 프로필 풀스크린 드로어 (< lg) */}
        {selectedStudentId && (
          <div className="lg:hidden fixed inset-0 z-40 bg-[#070b14]/95 backdrop-blur-sm flex flex-col">
            <StudentProfileDrawer />
          </div>
        )}
      </div>

      {/* 3. 하단 실시간 법률신문/로갤 속보 티커 */}
      <NewsTicker />

      {/* 4. 모바일 전용 하단 4대 메인 네비게이션 바 (< lg) */}
      <nav className="lg:hidden shrink-0 bg-[#0a101d] border-t border-slate-800/90 px-1.5 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 z-30">
        <button
          onClick={() => setMainView('CAMPUS')}
          className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            !mobileShowManagement && mainView === 'CAMPUS'
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
              : 'text-slate-400 border border-transparent'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>캠퍼스</span>
        </button>

        <button
          onClick={() => setMainView('ROSTER')}
          className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            !mobileShowManagement && mainView === 'ROSTER'
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
              : 'text-slate-400 border border-transparent'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>명부 ({activeStudents})</span>
        </button>

        <button
          onClick={() => setMobileShowManagement(true)}
          className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            mobileShowManagement
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
              : 'text-slate-400 border border-transparent'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>경영 패널</span>
        </button>

        <button
          onClick={() => setMainView('HALL_OF_FAME')}
          className={`py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors cursor-pointer ${
            !mobileShowManagement && mainView === 'HALL_OF_FAME'
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
              : 'text-slate-400 border border-transparent'
          }`}
        >
          <Trophy className="w-4 h-4" />
          <span>전당 ({alumniCount})</span>
        </button>
      </nav>

      {/* 5. 타이틀 로고 -> 교명 입력 -> 튜토리얼 온보딩 플로우 */}
      <StartFlow />

      {/* 6. 연간 핵심 모달 / 로생 공감 이벤트 / 원장 어드바이저 모달 */}
      <EventPopup />

      {/* 7. 도파민 축하 파티클 & 배너 */}
      <CelebrationOverlay />

      {/* 8. 승리 / 패배 엔딩 모달 */}
      <EndingModal />

      {/* 9. 액션 피드백 토스트 */}
      {toastMessage && (
        <div
          onClick={dismissToast}
          className={`fixed bottom-24 lg:bottom-12 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] px-4 py-2.5 rounded-xl border text-xs font-bold shadow-2xl backdrop-blur-md cursor-pointer transition-all text-center ${
            toastMessage.tone === 'gold'
              ? 'bg-amber-950/90 border-amber-400/70 text-amber-100'
              : toastMessage.tone === 'emerald'
              ? 'bg-emerald-950/90 border-emerald-400/70 text-emerald-100'
              : toastMessage.tone === 'rose'
              ? 'bg-rose-950/90 border-rose-400/70 text-rose-100'
              : 'bg-sky-950/90 border-sky-400/70 text-sky-100'
          }`}
        >
          {toastMessage.text}
        </div>
      )}
    </div>
  );
}
