import type { AlumniRecord, Professor, RandomEventModalData, Student } from '../types/game';

interface EventBuildContext {
  students: Student[];
  professors: (Professor | null)[];
  alumni: AlumniRecord[];
  quota: number;
  month: number;
  recentEventIds: string[];
}

export function buildAuditEvent(): RandomEventModalData {
  return {
    kind: 'RANDOM_EVENT',
    eventId: 'EV11',
    title: '교육부 적립금 특별 감사',
    badge: '긴급 감사',
    description:
      '총자산 대비 고위험 투자 비중이 40%를 넘긴 상태에서 누적 손실이 발생해 교육부 감사관이 급파되었습니다. 즉시 대응 방침을 결정해야 합니다.',
    choiceA: {
      label: '즉시 전량 회수 및 소명',
      detail: '고위험 종목 강제 매도, 과태료 3,000만 원 납부 (안전 종결)',
    },
    choiceB: {
      label: '대형로펌 선임 법적 대응',
      detail: '선임료 5,000만 원 지출, 60% 확률로 무혐의 (실패 시 법전협 평가 -15점 및 해임 위기)',
    },
  };
}

/** 기획서 섹션 6의 로생 공감 랜덤 이벤트 EV01~EV12 동적 실명 바인딩 생성기 */
export function pickDynamicRandomEvent(ctx: EventBuildContext): RandomEventModalData | null {
  const { students, professors, alumni, quota, month, recentEventIds } = ctx;
  const activeStudents = students.filter((s) => s.grade !== 'NSU');
  const grade1Top = [...students.filter((s) => s.grade === 1)].sort(
    (a, b) => b.leetScore - a.leetScore
  )[0];
  const grade3Top = [...students.filter((s) => s.grade === 3)].sort(
    (a, b) => b.lawGpa - a.lawGpa
  )[0];
  const hiredProfs = professors
    .map((p, idx) => ({ p, idx }))
    .filter((item): item is { p: Professor; idx: number } => item.p !== null);
  const badScholar =
    hiredProfs.find((item) => item.p.origin === 'SCHOLAR' && item.p.tags.includes('변시 부적합')) ??
    hiredProfs.find((item) => item.p.origin === 'SCHOLAR');
  const topAlum = alumni[0];

  const pool: RandomEventModalData[] = [];

  // EV01: 1학기 종료 후 반수 열풍
  if (grade1Top && (month >= 5 && month <= 7)) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV01',
      title: '1학기 종료 후 반수 열풍',
      badge: '반수 위기',
      description: `1학년 리트 최상위권 ${grade1Top.name}(LEET ${grade1Top.leetScore.toFixed(
        1
      )}) 학생 외 4명이 단체 휴학계를 내고 LEET 시험장으로 떠날 준비를 하고 있습니다.`,
      choiceA: {
        label: '강경 대응 (휴학 반려)',
        detail: `${grade1Top.name} 반수 위험 대폭 감소, 학교 만족도 -10, 로갤 여론 악화`,
      },
      choiceB: {
        label: '유화책 (장학금 약속)',
        detail: '예산 2,000만 원 지출, 1학년 반수 위험 대폭 방어, 만족도 +5',
      },
      targetStudentId: grade1Top.id,
    });
  }

  // EV02: 소수설 교수의 역습
  if (badScholar) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV02',
      title: '소수설 교수의 역습',
      badge: '학사 갈등',
      description: `학자파 ${badScholar.p.name} 교수(${badScholar.p.subSubject})가 기말고사에 통설과 판례에 반하는 본인 박사논문 내용을 출제해 에브리타임이 불타고 있습니다.`,
      choiceA: {
        label: '교수님 편 들기',
        detail: '교수 연구 분위기 유지, 향후 3개월 변시 학습효율 소폭 하락, 만족도 -8',
      },
      choiceB: {
        label: '원장 직권 중재',
        detail: '학생 만족도 +8 및 스트레스 완화, 해당 교수 20% 확률로 사직',
      },
      targetProfessorSlot: badScholar.idx,
    });
  }

  // EV03: 열람실 빌런 출몰
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV03',
    title: '열람실 빌런 출몰',
    badge: '캠퍼스 민원',
    description:
      '지정석 열람실에서 청축 기계식 키보드 샷건과 독서대 2자리 알박기 빌런이 등장해 원장실로 민원이 빗발치고 있습니다.',
    choiceA: {
      label: '강력 징계 (열람실 출입정지)',
      detail: '향후 3개월 열람실 학습 효율 상승, 학생 만족도 +6',
    },
    choiceB: {
      label: '구두 주의 조치',
      detail: '갈등 지속, 향후 3개월 학습 효율 소폭 하락, 스트레스 +5',
    },
  });

  // EV04: 족보 유출 스캔들
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV04',
    title: '족보 유출 스캔들',
    badge: '시험 공정성',
    description:
      '특정 학회만 수년 치 기출 족보를 독점 공유하다 적발되어 학내 시험 공정성 논란이 터졌습니다.',
    choiceA: {
      label: '전체 재시험 강행',
      detail: '공정성 회복(명성 +2), 전교생 스트레스 +12',
    },
    choiceB: {
      label: '족보 공식 양성화 및 공유',
      detail: '학생 만족도 +5, 향후 2개월 학습 밀도 소폭 하락',
    },
  });

  // EV05: 대형로펌 리크루팅 설명회
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV05',
    title: '대형로펌 리크루팅 설명회',
    badge: '아웃풋 기회',
    description:
      '국내 최상위 대형로펌 파트너 변호사가 우리 로스쿨 방문 리크루팅 설명회를 제안했습니다.',
    choiceA: {
      label: '최고급 다과와 모의법정 행사 지원',
      detail: '예산 1,500만 원 지출, 올해 빅펌 진출 확률 +8%, 명성 +2',
    },
    choiceB: {
      label: '소박한 강의실 대관 제공',
      detail: '추가 비용 없음, 올해 빅펌 진출 확률 +2%',
    },
  });

  // EV06: 변시 CBT 키보드 대란
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV06',
    title: '변시 CBT 키보드 대란',
    badge: '수험 인프라',
    description:
      '전면 CBT 시험 대비용 저소음 기계식/팬터그래프 키보드로 전산실 장비를 교체해 달라는 청원이 올라왔습니다.',
    choiceA: {
      label: '전면 최신화 교체 승인',
      detail: '예산 3,000만 원 지출, 영구 CBT 실전 보너스 +3%, 만족도 +5',
    },
    choiceB: {
      label: '예산 부족으로 보류',
      detail: '만족도 -7, 3학년 스트레스 +6',
    },
  });

  // EV07: 오탈(5탈) 졸업생 면담
  if (activeStudents.length > 0) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV07',
      title: '오탈(5탈) 졸업생 면담 요청',
      badge: '학교 평판',
      description:
        '마지막 다섯 번째 변호사시험에서 2점 차로 아쉽게 낙방한 졸업생이 진로 상담을 위해 원장실을 찾아왔습니다.',
      choiceA: {
        label: '법률 유관 진로 및 기업 법무팀 알선',
        detail: '지원비 500만 원 지출, 학교 명성 +2, 재학생 만족도 +5',
      },
      choiceB: {
        label: '규정상 추가 지원 불가 통보',
        detail: '비용 없음, 명성 -2, 재학생 스트레스 +4',
      },
    });
  }

  // EV08: 사설 1타 강사 초빙 청원
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV08',
    title: '사설 1타 강사 초빙 청원',
    badge: '변시 전략',
    description:
      '3학년 학생들이 신림동 민사법 1타 변호사 특강 초빙을 청원했으나 교수회가 학문적 권위를 이유로 거세게 반대합니다.',
    choiceA: {
      label: '특강 강행 (변시 합격이 우선)',
      detail: '예산 1,000만 원 지출, 3학년 실력 +3.5 상승, 만족도 +6',
    },
    choiceB: {
      label: '교수회 의견 존중 (청원 반려)',
      detail: '명성 +1, 학생 만족도 -7',
    },
  });

  // EV09: 검찰실무(검실) 대박 조짐
  if (grade3Top) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV09',
      title: '검찰실무(검실) A+ 대박 조짐',
      badge: '검사 아웃풋',
      description: `3학년 ${grade3Top.name}(내신 ${grade3Top.lawGpa.toFixed(
        2
      )}) 학생을 필두로 이번 학기 검찰실무 과목 성적이 역대 최고치를 기록 중입니다.`,
      choiceA: {
        label: '검사 임용 특훈반 집중 가동',
        detail: '예산 1,200만 원 지출, 올해 신규 검사 합격 확률 대폭 상승',
      },
      choiceB: {
        label: '자율 스터디에 맡기기',
        detail: '비용 없음, 소폭 상승',
      },
      targetStudentId: grade3Top.id,
    });
  }

  // EV10: 명예의 전당 동문의 기부
  if (topAlum) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV10',
      title: '명예의 전당 동문의 모교 기부',
      badge: '동문 발전기금',
      description: `${topAlum.organization}에서 활약 중인 ${topAlum.cohortNumber}기 졸업생 ${topAlum.name} 동문이 모교 발전을 위해 8,000만 원을 쾌척했습니다.`,
      choiceA: {
        label: '전액 재학생 장학금으로 환원',
        detail: '명성 +4, 학생 만족도 +10, 전교생 스트레스 -8',
      },
      choiceB: {
        label: '시설 및 교수 영입 자금 편입',
        detail: '학교 예산 +8,000만 원 즉시 확보',
      },
      targetAlumniName: topAlum.name,
    });
  }

  // EV12: 가짜 뉴스 '미니 로스쿨 통폐합설'
  if (quota <= 60) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV12',
      title: '루머 확산: 미니 로스쿨 통폐합설',
      badge: '언론 위기',
      description:
        '정원 50명 안팎의 소규모 로스쿨을 권역별로 통폐합한다는 확인되지 않은 지라시가 수험 커뮤니티에 퍼져 지원자들이 동요하고 있습니다.',
      choiceA: {
        label: '공격적 언론 반박 및 홍보 캠페인',
        detail: '홍보비 2,500만 원 지출, 지원율 방어 및 명성 +3',
      },
      choiceB: {
        label: '변시 성과로 증명하겠다 (무대응)',
        detail: '명성 -3, 대신 내부 결속으로 전교생 실력 +1.2 상승',
      },
    });
  }

  // EV13: 기말고사 '변시형' vs '학설형' 대립
  const anyProf = hiredProfs[Math.floor(Math.random() * Math.max(1, hiredProfs.length))];
  if (anyProf) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV13',
      title: '기말고사 출제 방식 논란 (변시형 vs 학설형)',
      badge: '학사 갈등',
      description: `학생회가 ${anyProf.p.name} 교수(${anyProf.p.subSubject})를 비롯한 교수진에 기말고사를 100% 변시 사례/기록형으로 전환해 달라고 공식 건의했습니다.`,
      choiceA: {
        label: '변시형 출제 전면 권고',
        detail: '3개월간 변시 학습 효율 상승, 학생 만족도 +6, 명성(연구평판) -1',
      },
      choiceB: {
        label: '교수 재량권 존중',
        detail: '명성 +2, 학생 만족도 -6 및 스트레스 +4',
      },
    });
  }

  // EV14: 2학년 여름방학 대형로펌 인턴 컨펌 대란
  const grade2Top = [...students.filter((s) => s.grade === 2)].sort(
    (a, b) => b.lawGpa - a.lawGpa
  )[0];
  if (grade2Top && (month >= 6 && month <= 8)) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV14',
      title: '2학년 대형로펌 여름 인턴 컨펌 대란',
      badge: '빅펌 실무',
      description: `2학년 최상위권 ${grade2Top.name}(내신 ${grade2Top.lawGpa.toFixed(
        2
      )}) 학생을 포함해 여러 재학생이 대형로펌 하계 인턴십 지원을 위해 원장실에 실무 모의면접을 요청했습니다.`,
      choiceA: {
        label: '전관 교수진 총동원 모의면접 캠프 개최',
        detail: '운영비 800만 원 지출, 올해 빅펌 확률 +6%, 2학년 실력 +1.5',
      },
      choiceB: {
        label: '자기소개서 첨삭 자료만 배포',
        detail: '비용 없음, 만족도 +2',
      },
      targetStudentId: grade2Top.id,
    });
  }

  // EV15: 에브리타임 '학점 인플레 vs 짠 학점' 논쟁
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV15',
    title: '학내 학점 비율 완화 청원',
    badge: '내신 정책',
    description:
      '타교에 비해 우리 로스쿨의 A학점 비율이 너무 짜서 로클럭과 대형로펌 서류 전형에서 불이익을 본다는 학생회 청원이 올라왔습니다.',
    choiceA: {
      label: '상대평가 A학점 비율 소폭 완화',
      detail: '학생 만족도 +8, 스트레스 -7, 대신 법전협 학사관리 평판 -2',
    },
    choiceB: {
      label: '엄격한 상대평가 원칙 유지',
      detail: '명성 +2, 학생 만족도 -7 및 스트레스 +5',
    },
  });

  // EV16: 열람실 에어컨 온도 내전 (18도파 vs 26도파)
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV16',
    title: '열람실 에어컨 온도 내전 발발',
    badge: '캠퍼스 일상',
    description:
      '"잠 깨려면 18도 강냉이가 진리"라는 파와 "냉방병으로 공부 못하겠다"는 26도 담요파가 열람실 단톡방에서 밤새 설전을 벌이고 있습니다.',
    choiceA: {
      label: '구역별 냉방 분리 설비(칸막이) 긴급 시공',
      detail: '예산 1,200만 원 지출, 만족도 +8, 전교생 스트레스 -6',
    },
    choiceB: {
      label: '공공기관 적정온도 24도 강제 고정',
      detail: '비용 없음, 양쪽 다 불만(만족도 -4)',
    },
  });

  // EV17: 대법원 가인 법정변론 경연대회 결선 진출
  if (grade3Top || grade2Top) {
    const star = grade3Top ?? grade2Top;
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV17',
      title: '가인 법정변론 경연대회 본선 진출!',
      badge: '전국 대회',
      description: `${star.name} 학생이 이끄는 우리 로스쿨 팀이 대법원 주최 전국 가인 법정변론 경연대회 결선에 진출했습니다! 변론 합숙과 자문 지원이 필요합니다.`,
      choiceA: {
        label: '모의법정 야간 개방 및 전액 합숙 지원',
        detail: '예산 1,000만 원 지출, 수상 시 명성 +4, 실무 아웃풋 상승',
      },
      choiceB: {
        label: '격려금 소액만 전달하고 자율 준비',
        detail: '비용 200만 원, 명성 +1',
      },
      targetStudentId: star.id,
    });
  }

  // EV18: 지자체 지역인재 장학 협약 제안
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV18',
    title: '지자체 지역인재 장학금 협약 제안',
    badge: '지자체 협력',
    description:
      '관할 지자체에서 지역 법률봉사 클리닉을 운영하는 조건으로 로스쿨 발전기금 4,000만 원을 지원하겠다고 제안했습니다.',
    choiceA: {
      label: '협약 체결 및 무료 법률상담 클리닉 개설',
      detail: '예산 +4,000만 원 확보, 명성 +2, 단 학생 봉사 부담으로 스트레스 +4',
    },
    choiceB: {
      label: '수험 집중을 위해 정중히 사양',
      detail: '재학생 학습 분위기 유지 (전교생 스트레스 -3)',
    },
  });

  // EV19: 신입생 법전 & CBT 거치대 웰컴키트
  if (grade1Top) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV19',
      title: '신입생 최신 법전 & CBT 거치대 선물',
      badge: '학생 복지',
      description: `입학 초기 적응에 애를 먹는 ${grade1Top.name} 학생 등 1학년 기수 전원에게 원장 명의로 최신 법전과 CBT 독서대 세트를 선물하자는 제안이 들어왔습니다.`,
      choiceA: {
        label: '1학년 전원 웰컴키트 통 크게 지원',
        detail: '예산 900만 원 지출, 1학년 반수 위험 -12 감소 및 만족도 +6',
      },
      choiceB: {
        label: '예산 절약을 위해 선배 물려주기 장려',
        detail: '비용 없음, 만족도 -2',
      },
    });
  }

  // EV20: 변시 D-100 원장실 간식차(커피차) 출동
  if (month >= 9 && month <= 11) {
    pool.push({
      kind: 'RANDOM_EVENT',
      eventId: 'EV20',
      title: '변시 D-100 원장실 커피차 & 야식 출동',
      badge: '수험 응원',
      description:
        '10모와 졸시 압박으로 3학년 열람실 분위기가 극도로 무거워졌습니다. 원장님이 직접 커피차와 간식을 쏘면 사기가 크게 오를 것 같습니다.',
      choiceA: {
        label: '프리미엄 커피차 + 전 학년 야식 풀코스',
        detail: '예산 800만 원 지출, 3학년 스트레스 -18, 3학년 실력 +1.8, 만족도 +7',
      },
      choiceB: {
        label: '격려 현수막만 정문에 게시',
        detail: '비용 없음, 소소한 반응(스트레스 -2)',
      },
    });
  }

  // EV21: 졸업생 사내변호사 실무 멘토링 데이
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV21',
    title: '현직 졸업생 변호사 실무 멘토링 데이',
    badge: '동문 네트워크',
    description: `${
      topAlum ? `${topAlum.organization} 소속 ${topAlum.name} 동문` : 'IT 대기업 법무팀에 재직 중인 선배 동문'
    }이 주말을 내어 후배들에게 진로와 기록형 답안 작성법 특강을 열고 싶어 합니다.`,
    choiceA: {
      label: '대강의실 공식 행사로 확대 및 만찬 대접',
      detail: '예산 600만 원 지출, 전교생 실력 +1.5, 만족도 +5, 명성 +1',
    },
    choiceB: {
      label: '소규모 간담회로 간소하게 진행',
      detail: '비용 없음, 전교생 스트레스 -4',
    },
  });

  // EV22: 법학도서관 24시간 심야 개방 청원
  pool.push({
    kind: 'RANDOM_EVENT',
    eventId: 'EV22',
    title: '시험 기간 열람실 24시간 심야 개방 청원',
    badge: '시설 운영',
    description:
      '야행성 수험생들이 자정 폐관 규정 때문에 새벽마다 카페를 전전한다며 열람실 24시간 심야 개방을 강력히 요구하고 있습니다.',
    choiceA: {
      label: '야간 경비 및 냉난방 추가 투입해 24시간 개방',
      detail: '예산 1,000만 원 지출, 3개월간 학습 효율 상승, 만족도 +6',
    },
    choiceB: {
      label: '건강과 안전을 위해 자정 폐관 원칙 고수',
      detail: '비용 없음, 전교생 스트레스 -5, 만족도 -4',
    },
  });

  const eligible = pool.filter((ev) => !recentEventIds.includes(ev.eventId));
  const finalPool = eligible.length > 0 ? eligible : pool;
  if (finalPool.length === 0) return null;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
