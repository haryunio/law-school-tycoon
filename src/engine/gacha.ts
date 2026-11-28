import { generateProfessorName } from '../data/names';
import {
  PRACTITIONER_TITLES,
  RECRUIT_TIERS,
  SCHOLAR_TITLES,
  SUB_SUBJECTS_BY_GROUP,
} from '../data/professors';
import {
  SUBJECT_SLOT_CAPS,
  type ProfGrade,
  type ProfOrigin,
  type Professor,
  type RecruitTier,
  type SubjectGroup,
} from '../types/game';
import { clamp } from '../utils/format';

function pickWeighted<T>(items: { value: T; weight: number }[]): T {
  const total = items.reduce((acc, i) => acc + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[0].value;
}

function pickSubjectGroup(): SubjectGroup {
  return pickWeighted([
    { value: 'CIVIL' as SubjectGroup, weight: SUBJECT_SLOT_CAPS.CIVIL },
    { value: 'CRIMINAL' as SubjectGroup, weight: SUBJECT_SLOT_CAPS.CRIMINAL },
    { value: 'PUBLIC' as SubjectGroup, weight: SUBJECT_SLOT_CAPS.PUBLIC },
    { value: 'ELECTIVE' as SubjectGroup, weight: SUBJECT_SLOT_CAPS.ELECTIVE },
  ]);
}

function pickSubSubject(group: SubjectGroup, origin: ProfOrigin): string {
  const pool = SUB_SUBJECTS_BY_GROUP[group].filter(
    (s) => origin === 'PRACTITIONER' || !s.practitionerOnly
  );
  return pickWeighted(pool.map((p) => ({ value: p.name, weight: p.weight })));
}

function pickGrade(weights: Record<ProfGrade, number>): ProfGrade {
  const entries = (Object.keys(weights) as ProfGrade[])
    .filter((k) => weights[k] > 0)
    .map((k) => ({ value: k, weight: weights[k] }));
  return pickWeighted(entries);
}

const GRADE_BASE: Record<ProfGrade, { stat: number; salary: number; bonus: number }> = {
  C: { stat: 48, salary: 5800, bonus: 600 },
  B: { stat: 65, salary: 7600, bonus: 1500 },
  A: { stat: 78, salary: 10200, bonus: 3200 },
  S: { stat: 89, salary: 14000, bonus: 6500 },
  SSR: { stat: 96, salary: 19500, bonus: 12000 },
};

/** 3단계 채용 공고 실행 시 4명의 랜덤 교수 후보 생성 (GDD 5.2) */
export function rollRecruitCandidates(
  tier: RecruitTier,
  existingProfessors: (Professor | null)[]
): Professor[] {
  const config = RECRUIT_TIERS.find((t) => t.tier === tier) ?? RECRUIT_TIERS[0];
  const existingNames = new Set(
    existingProfessors.filter((p): p is Professor => p !== null).map((p) => p.name)
  );

  const candidates: Professor[] = [];
  for (let i = 0; i < 4; i++) {
    const subject = pickSubjectGroup();
    const grade = pickGrade(config.gradeWeights);
    const origin: ProfOrigin =
      Math.random() < config.practitionerChance ? 'PRACTITIONER' : 'SCHOLAR';
    const subSubject = pickSubSubject(subject, origin);
    const name = generateProfessorName(existingNames);

    const base = GRADE_BASE[grade];
    const jitter = () => Math.round((Math.random() - 0.5) * 12);

    const isBadScholar = origin === 'SCHOLAR' && (grade === 'C' || (grade === 'B' && Math.random() < 0.35));
    const isPractitionerSpecial =
      subSubject.includes('민재실') || subSubject.includes('검실') || subSubject.includes('형재실');

    let barSuitability: number;
    let outputPower: number;
    let researchScore: number;
    let studentLikability: number;
    const tags: string[] = [];

    const almaMaterPool: ('SNU' | 'SKY' | 'LOCAL' | 'OVERSEAS')[] =
      grade === 'SSR' || grade === 'S'
        ? ['SNU', 'SNU', 'SKY', 'OVERSEAS']
        : grade === 'A'
        ? ['SNU', 'SKY', 'SKY', 'OVERSEAS']
        : ['SKY', 'LOCAL', 'OVERSEAS', 'LOCAL'];
    const almaMater = almaMaterPool[Math.floor(Math.random() * almaMaterPool.length)];

    if (origin === 'PRACTITIONER') {
      barSuitability = clamp(base.stat + 8 + jitter(), 55, 100);
      outputPower = clamp(base.stat + 10 + (isPractitionerSpecial ? 6 : 0) + jitter(), 58, 100);
      researchScore = clamp(base.stat - 22 + jitter(), 25, 82);
      studentLikability = clamp(Math.round((base.stat - 50) * 0.45 + Math.random() * 8), 4, 28);

      if (grade === 'SSR') tags.push('대법관의 인맥');
      if (subSubject.includes('민재실')) tags.push('민재실 권위자');
      else if (subSubject.includes('검실')) tags.push('특수부 전관(검실)');
      else if (subSubject.includes('형재실')) tags.push('형재실 실무권위');
      else if (grade === 'S' || grade === 'A') tags.push('판례 족집게');

      if (grade === 'S' || grade === 'SSR') {
        tags.push(subject === 'ELECTIVE' || Math.random() < 0.4 ? '빅펌 전관' : '실무가 전관');
      } else {
        tags.push('기록형 특화');
      }
    } else if (isBadScholar) {
      // 변시 부적합 지뢰 학자파
      barSuitability = clamp(32 + Math.round(Math.random() * 20), 25, 54);
      outputPower = clamp(28 + Math.round(Math.random() * 18), 20, 48);
      researchScore = clamp(base.stat + 16 + jitter(), 62, 92);
      studentLikability = clamp(-18 + Math.round(Math.random() * 12), -20, -4);
      tags.push('변시 부적합', '소수설 집착');
      if (Math.random() < 0.55) tags.push('학점 폭격기');
    } else {
      barSuitability = clamp(base.stat - 2 + jitter(), 52, 96);
      outputPower = clamp(base.stat - 12 + jitter(), 40, 88);
      researchScore = clamp(base.stat + 10 + jitter(), 65, 100);
      studentLikability = clamp(Math.round((base.stat - 55) * 0.35 + Math.random() * 6), -2, 22);
      if (grade === 'S' || grade === 'SSR') tags.push('기본서 저자', '연구 석학');
      else tags.push('체계적 이론');
    }

    if (almaMater === 'SNU') tags.push('서울대 학벌');
    else if (almaMater === 'LOCAL' && grade === 'C') tags.push('비주류 학벌');

    const titlePool =
      origin === 'PRACTITIONER' ? PRACTITIONER_TITLES[grade][subject] : SCHOLAR_TITLES[grade];
    const title = titlePool[Math.floor(Math.random() * titlePool.length)];

    const salaryMultiplier = origin === 'PRACTITIONER' ? 1.2 : isBadScholar ? 0.85 : 1.0;
    const annualSalary = Math.round((base.salary * salaryMultiplier + (Math.random() - 0.5) * 800) / 100) * 100;
    const signingBonus = Math.round((base.bonus * salaryMultiplier + (Math.random() - 0.5) * 400) / 100) * 100;

    candidates.push({
      id: `prof-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      subject,
      subSubject,
      grade,
      origin,
      title,
      almaMater,
      stats: {
        barSuitability,
        outputPower,
        researchScore,
        studentLikability,
      },
      tags: tags.slice(0, 3),
      annualSalary: Math.max(4500, annualSalary),
      signingBonus: Math.max(300, signingBonus),
    });
  }

  return candidates;
}
