// 한국인 가상 이름 절차적 생성기 (성씨 30종 + 90~00년대생 현실적 이름 조합 200+종)

const SURNAMES: { name: string; weight: number }[] = [
  { name: '김', weight: 21.5 },
  { name: '이', weight: 14.7 },
  { name: '박', weight: 8.4 },
  { name: '최', weight: 4.7 },
  { name: '정', weight: 4.3 },
  { name: '강', weight: 2.4 },
  { name: '조', weight: 2.9 },
  { name: '윤', weight: 2.1 },
  { name: '장', weight: 2.0 },
  { name: '임', weight: 1.7 },
  { name: '한', weight: 1.6 },
  { name: '오', weight: 1.5 },
  { name: '서', weight: 1.5 },
  { name: '신', weight: 1.5 },
  { name: '권', weight: 1.4 },
  { name: '황', weight: 1.4 },
  { name: '안', weight: 1.3 },
  { name: '송', weight: 1.3 },
  { name: '류', weight: 1.2 },
  { name: '전', weight: 1.1 },
  { name: '홍', weight: 1.1 },
  { name: '고', weight: 1.0 },
  { name: '문', weight: 1.0 },
  { name: '양', weight: 0.9 },
  { name: '손', weight: 0.9 },
  { name: '배', weight: 0.8 },
  { name: '백', weight: 0.8 },
  { name: '허', weight: 0.7 },
  { name: '남', weight: 0.6 },
  { name: '심', weight: 0.6 },
];

const GIVEN_NAMES: string[] = [
  // 남성/중성 인기 이름
  '도윤', '서준', '하준', '시우', '민준', '지호', '주원', '준서', '유준', '예준',
  '현우', '지훈', '건우', '우진', '선우', '서진', '민재', '현준', '연우', '정우',
  '승현', '승우', '시윤', '준혁', '은우', '지환', '승민', '유찬', '윤우', '태윤',
  '동현', '재원', '재윤', '민성', '지성', '태현', '성민', '성현', '준영', '도현',
  '진우', '민수', '경민', '상현', '상우', '영준', '영호', '지용', '정민', '정훈',
  '찬영', '찬우', '호진', '규민', '기현', '대현', '동훈', '범수', '병준', '석현',
  '세준', '수현', '승호', '영민', '용현', '원준', '윤성', '인성', '재민', '재현',
  '정현', '종현', '주혁', '준호', '지민', '진혁', '태양', '태준', '한결', '해성',
  '현성', '형준', '호영', '효준', '경훈', '광현', '도훈', '민규', '상훈', '성준',
  '수빈', '시현', '연준', '영진', '우성', '유진', '윤호', '재훈', '정호', '지석',
  // 여성/중성 인기 이름
  '서연', '서윤', '지우', '서현', '민서', '하은', '하윤', '윤서', '지유', '지민',
  '채원', '지윤', '은서', '수아', '다은', '예은', '수빈', '지아', '소율', '예원',
  '지원', '예린', '소윤', '시은', '유나', '예진', '연서', '하린', '서영', '아린',
  '유빈', '가은', '민지', '채윤', '서아', '나연', '지현', '수연', '예지', '다인',
  '윤지', '수진', '혜원', '혜진', '주아', '보민', '세은', '소연', '소영', '소현',
  '승연', '아영', '연주', '영서', '예나', '예서', '유림', '유정', '윤아', '은비',
  '은지', '은채', '인영', '재희', '정연', '정원', '주연', '주은', '지영', '지혜',
  '진주', '채영', '채은', '태희', '하영', '한나', '해인', '현서', '현정', '현지',
  '혜린', '혜민', '혜수', '효린', '효원', '효진', '가영', '가현', '경은', '나윤',
  '나은', '다연', '다영', '다현', '도연', '민경', '민아', '민정', '민주', '보라',
  '서은', '서정', '서진', '선영', '세린', '세아', '세연', '수민', '수영', '수정',
  '시연', '아현', '여진', '연수', '연아', '연재', '영주', '예솔', '예주', '유경',
];

const PROFESSOR_GIVEN_NAMES: string[] = [
  '철수', '영수', '성호', '재석', '병철', '동석', '상철', '종수', '기철', '태수',
  '명수', '광수', '용호', '정수', '현철', '진호', '원석', '민호', '석진', '승철',
  '경수', '영철', '창호', '대성', '인호', '문수', '재호', '선호', '윤석', '성진',
  '미경', '은정', '숙희', '정숙', '영희', '혜경', '미선', '선희', '현주', '수경',
  '지영', '은주', '선영', '경희', '미영', '정희', '윤정', '소영', '혜영', '진영',
  '종훈', '성환', '태영', '기훈', '범석', '준석', '형석', '관우', '승환', '도영',
];

const TOTAL_SURNAME_WEIGHT = SURNAMES.reduce((acc, s) => acc + s.weight, 0);

function pickWeightedSurname(): string {
  let r = Math.random() * TOTAL_SURNAME_WEIGHT;
  for (const item of SURNAMES) {
    r -= item.weight;
    if (r <= 0) return item.name;
  }
  return SURNAMES[0].name;
}

export function generateKoreanName(existingNames?: Set<string>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const surname = pickWeightedSurname();
    const given = GIVEN_NAMES[Math.floor(Math.random() * GIVEN_NAMES.length)];
    const full = `${surname}${given}`;
    if (!existingNames || !existingNames.has(full)) {
      existingNames?.add(full);
      return full;
    }
  }
  const surname = pickWeightedSurname();
  const given = GIVEN_NAMES[Math.floor(Math.random() * GIVEN_NAMES.length)];
  return `${surname}${given}`;
}

export function generateProfessorName(existingNames?: Set<string>): string {
  for (let attempt = 0; attempt < 25; attempt++) {
    const surname = pickWeightedSurname();
    const given = PROFESSOR_GIVEN_NAMES[Math.floor(Math.random() * PROFESSOR_GIVEN_NAMES.length)];
    const full = `${surname}${given}`;
    if (!existingNames || !existingNames.has(full)) {
      existingNames?.add(full);
      return full;
    }
  }
  const surname = pickWeightedSurname();
  const given = PROFESSOR_GIVEN_NAMES[Math.floor(Math.random() * PROFESSOR_GIVEN_NAMES.length)];
  return `${surname}${given}`;
}
