// 기사 성실함 등급 색상 체계
// 1등급(보라/최고) → 7등급(빨강/최하), 신입(가입 7일 이내)은 회색.
// 색상값은 dynamic이라 Tailwind 클래스 대신 hex inline-style로 적용 (purge 회피).

export interface GradeDef {
  grade: number // 1..7
  color: string // hex
  textColor: string // 색상 위에 얹을 글자색 (가독성)
  name: string // 한글 색상명
}

export const GRADES: readonly GradeDef[] = [
  { grade: 1, color: '#a855f7', textColor: '#ffffff', name: '보라' },
  { grade: 2, color: '#6366f1', textColor: '#ffffff', name: '남색' },
  { grade: 3, color: '#3b82f6', textColor: '#ffffff', name: '파랑' },
  { grade: 4, color: '#22c55e', textColor: '#0f172a', name: '초록' },
  { grade: 5, color: '#facc15', textColor: '#0f172a', name: '노랑' },
  { grade: 6, color: '#f97316', textColor: '#ffffff', name: '주황' },
  { grade: 7, color: '#ef4444', textColor: '#ffffff', name: '빨강' },
] as const

export const ROOKIE_COLOR = '#94a3b8' // slate-400, 신입(7일 이내)
export const UNASSIGNED_COLOR = '#64748b' // slate-500, 등급 미지정
export const ROOKIE_DAYS = 7
const ROOKIE_WINDOW_MS = ROOKIE_DAYS * 24 * 60 * 60 * 1000

export interface DriverDisplay {
  color: string
  textColor: string // 위 색상 배경에 얹을 글자색 (대비 보장)
  label: string // '신입' | '미지정' | 'N등급'
  isRookie: boolean
  hasGrade: boolean
}

/** 기사 표시용 색상/라벨 계산. 신입(가입 7일 이내)이면 등급 무관하게 회색. */
export function getDriverDisplay(driver: {
  createdAt: string
  grade?: number
}): DriverDisplay {
  const createdMs = Date.parse(driver.createdAt)
  const isRookie =
    !Number.isNaN(createdMs) && Date.now() - createdMs < ROOKIE_WINDOW_MS
  if (isRookie) {
    return {
      color: ROOKIE_COLOR,
      textColor: '#0f172a', // 회색 배경엔 검정 글자가 가독성 더 좋음
      label: '신입',
      isRookie: true,
      hasGrade: false,
    }
  }
  const g = GRADES.find((x) => x.grade === driver.grade)
  if (g) {
    return {
      color: g.color,
      textColor: g.textColor,
      label: `${g.grade}등급`,
      isRookie: false,
      hasGrade: true,
    }
  }
  return {
    color: UNASSIGNED_COLOR,
    textColor: '#ffffff',
    label: '미지정',
    isRookie: false,
    hasGrade: false,
  }
}
