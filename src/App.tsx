import { useEffect } from 'react';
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
  const selectedStudentId = useGameStore((s) => s.selectedStudentId);
  const tick = useGameStore((s) => s.tick);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const dismissToast = useGameStore((s) => s.dismissToast);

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
    <div className="h-screen w-screen flex flex-col bg-[#070b14] text-slate-100 overflow-hidden">
      {/* 1. 고정 상단 HUD */}
      <TopHud />

      {/* 2. 메인 3대 뷰 컨테이너 */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <ViewSwitcher />
          <div className="flex-1 min-h-0 overflow-hidden relative">
            {mainView === 'CAMPUS' && <CampusCanvas />}
            {mainView === 'ROSTER' && <StudentRosterView />}
            {mainView === 'HALL_OF_FAME' && <HallOfFameView />}
          </div>
        </main>

        <div className="w-[360px] xl:w-[400px] shrink-0 h-full overflow-hidden">
          {selectedStudentId ? <StudentProfileDrawer /> : <ManagementPanel />}
        </div>
      </div>

      {/* 3. 하단 실시간 법률신문/로갤 속보 티커 */}
      <NewsTicker />

      {/* 4. 타이틀 로고 -> 교명 입력 -> 튜토리얼 온보딩 플로우 */}
      <StartFlow />

      {/* 5. 연간 핵심 모달 / 로생 공감 이벤트 EV01~12 / 원장 어드바이저 모달 */}
      <EventPopup />

      {/* 6. 도파민 축하 파티클 & 배너 */}
      <CelebrationOverlay />

      {/* 7. 승리 / 패배 엔딩 모달 */}
      <EndingModal />

      {/* 8. 액션 피드백 토스트 */}
      {toastMessage && (
        <div
          onClick={dismissToast}
          className={`fixed bottom-12 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border text-xs font-bold shadow-2xl backdrop-blur-md cursor-pointer transition-all ${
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
