import Dexie, { type Table } from 'dexie'

export interface Driver {
  id?: number
  name: string
  phone?: string
  vehicleNumber?: string
  isAvailable: boolean // 오늘 출근 가능 여부 (수동 토글)
  grade?: number // 성실함 등급 1(보라/최고)~7(빨강/최하). 미지정 가능. 신입(가입 7일 이내)은 등급 무관하게 회색 표시.
  memo?: string // 비고 / 특이사항
  createdAt: string
}

export interface Worksite {
  id?: number
  name: string
  address?: string
  contactPhone?: string
  requiredCount: number // 필요 인원수
  memo?: string
  createdAt: string
}

export interface Assignment {
  id?: number
  date: string // YYYY-MM-DD
  driverId: number
  worksiteId: number
  createdAt: string
}

class AppDB extends Dexie {
  drivers!: Table<Driver, number>
  worksites!: Table<Worksite, number>
  assignments!: Table<Assignment, number>

  constructor() {
    super('delivery-staff')
    this.version(1).stores({
      drivers: '++id, name, isAvailable',
      worksites: '++id, name',
      assignments: '++id, date, driverId, worksiteId, [date+driverId]',
    })
  }
}

export const db = new AppDB()

// 오늘 날짜 (YYYY-MM-DD)
export function todayStr(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
