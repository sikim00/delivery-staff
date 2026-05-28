// 샘플(데모) 데이터 시드 — 빈 상태에서 기능 확인용.
// 빌드 분기 없이 어디서든 호출 가능. 호출처(Backup, Assign 빈 상태)에서 명시적으로 트리거.

import { db, type Driver, type Worksite } from './db'

export function buildSampleDrivers(): Omit<Driver, 'id'>[] {
  const now = Date.now()
  const old = new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString() // 7일 이전 → 등급 색
  const today = new Date(now).toISOString() // 신입 → 회색
  return [
    { name: '김보라', grade: 1, phone: '010-1001-0001', vehicleNumber: '11가1001', isAvailable: true, createdAt: old, memo: '최고 성실, 야간 가능' },
    { name: '이남색', grade: 2, phone: '010-1002-0002', vehicleNumber: '22나2002', isAvailable: true, createdAt: old, memo: '꾸준한 출근' },
    { name: '박파랑', grade: 3, phone: '010-1003-0003', vehicleNumber: '33다3003', isAvailable: true, createdAt: old },
    { name: '정초록', grade: 4, phone: '010-1004-0004', vehicleNumber: '44라4004', isAvailable: true, createdAt: old, memo: '평균' },
    { name: '최노랑', grade: 5, phone: '010-1005-0005', vehicleNumber: '55마5005', isAvailable: true, createdAt: old },
    { name: '강주황', grade: 6, phone: '010-1006-0006', vehicleNumber: '66바6006', isAvailable: true, createdAt: old, memo: '지각 잦음' },
    { name: '윤빨강', grade: 7, phone: '010-1007-0007', vehicleNumber: '77사7007', isAvailable: true, createdAt: old, memo: '주의 관찰' },
    { name: '서신참', phone: '010-1008-0008', vehicleNumber: '88아8008', isAvailable: true, createdAt: today, memo: '오늘 합류, 1주일간 회색' },
  ]
}

export function buildSampleWorksites(): Omit<Worksite, 'id'>[] {
  const ts = new Date().toISOString()
  return [
    { name: '강남센터', address: '서울 강남구', contactPhone: '02-1234-5678', requiredCount: 3, createdAt: ts },
    { name: '송파센터', address: '서울 송파구', contactPhone: '02-2345-6789', requiredCount: 2, createdAt: ts },
    { name: '분당센터', address: '경기 성남시 분당구', requiredCount: 4, createdAt: ts, memo: '대형 차량 필요' },
  ]
}

export async function seedSampleDrivers(): Promise<number> {
  const list = buildSampleDrivers()
  await db.drivers.bulkAdd(list as Driver[])
  return list.length
}

export async function seedSampleWorksites(): Promise<number> {
  const list = buildSampleWorksites()
  await db.worksites.bulkAdd(list as Worksite[])
  return list.length
}

/** 양쪽 모두 비어 있을 때만 둘 다 시드. 사용자가 이미 데이터 있으면 아무것도 안 함. */
export async function seedIfEmpty(): Promise<{ drivers: number; worksites: number }> {
  const [dc, wc] = await Promise.all([db.drivers.count(), db.worksites.count()])
  if (dc > 0 || wc > 0) return { drivers: 0, worksites: 0 }
  const [d, w] = await Promise.all([seedSampleDrivers(), seedSampleWorksites()])
  return { drivers: d, worksites: w }
}
