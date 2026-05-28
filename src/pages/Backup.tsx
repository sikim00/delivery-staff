import { useState } from 'react'
import { db } from '../db'
import { seedSampleDrivers, seedSampleWorksites } from '../devSeed'

const LAST_BACKUP_KEY = 'ds_last_backup_at'

export function getLastBackupAt(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY)
  } catch {
    return null
  }
}

function setLastBackupNow(): string {
  const iso = new Date().toISOString()
  try {
    localStorage.setItem(LAST_BACKUP_KEY, iso)
  } catch {
    /* ignore */
  }
  return iso
}

function formatLastBackup(iso: string | null): string {
  if (!iso) return '아직 백업한 적 없음'
  const ms = Date.now() - Date.parse(iso)
  if (Number.isNaN(ms)) return '아직 백업한 적 없음'
  const mins = Math.floor(ms / 60000)
  if (mins < 1) return '방금 백업함'
  if (mins < 60) return `${mins}분 전 백업`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}시간 전 백업`
  const days = Math.floor(hrs / 24)
  return `${days}일 전 백업`
}

interface BackupData {
  version: 1
  exportedAt: string
  drivers: any[]
  worksites: any[]
  assignments: any[]
}

export default function Backup() {
  const [msg, setMsg] = useState('')

  async function handleExport() {
    const data: BackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      drivers: await db.drivers.toArray(),
      worksites: await db.worksites.toArray(),
      assignments: await db.assignments.toArray(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = new Date().toISOString().split('T')[0]
    a.href = url
    a.download = `delivery-staff-backup-${stamp}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    setLastBackupNow()
    setMsg(`백업 완료: 기사 ${data.drivers.length} / 사업장 ${data.worksites.length} / 배정 ${data.assignments.length}`)
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const data = JSON.parse(text) as BackupData
      if (data.version !== 1 || !Array.isArray(data.drivers)) {
        throw new Error('백업 파일 형식이 올바르지 않습니다')
      }
      if (
        !confirm(
          `복원하시겠습니까?\n기사 ${data.drivers.length} / 사업장 ${data.worksites.length} / 배정 ${data.assignments.length}\n\n⚠️ 현재 데이터는 모두 삭제됩니다.`,
        )
      ) {
        e.target.value = ''
        return
      }
      await db.transaction('rw', db.drivers, db.worksites, db.assignments, async () => {
        await db.drivers.clear()
        await db.worksites.clear()
        await db.assignments.clear()
        await db.drivers.bulkAdd(data.drivers)
        await db.worksites.bulkAdd(data.worksites)
        await db.assignments.bulkAdd(data.assignments)
      })
      setMsg('복원 완료')
    } catch (err) {
      setMsg('복원 실패: ' + (err as Error).message)
    } finally {
      e.target.value = ''
    }
  }

  async function clearAll() {
    if (!confirm('정말 모든 데이터를 삭제하시겠습니까? (복구 불가)')) return
    await db.transaction('rw', db.drivers, db.worksites, db.assignments, async () => {
      await db.drivers.clear()
      await db.worksites.clear()
      await db.assignments.clear()
    })
    setMsg('전체 삭제 완료')
  }

  // ─── 테스트용 샘플 데이터 ───
  async function addSampleDrivers() {
    const n = await seedSampleDrivers()
    setMsg(`샘플 기사 ${n}명 추가 완료 (등급 1~7 + 신입)`)
  }

  async function addSampleWorksites() {
    const n = await seedSampleWorksites()
    setMsg(`샘플 사업장 ${n}개 추가 완료`)
  }

  const lastBackup = getLastBackupAt()

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-1">백업 / 복원</h1>
      <p className="text-xs text-slate-400 mb-4">
        📅 {formatLastBackup(lastBackup)}
        {lastBackup && (
          <span className="text-slate-600"> · {new Date(lastBackup).toLocaleString('ko-KR')}</span>
        )}
      </p>

      <div className="space-y-3">
        <button
          onClick={handleExport}
          className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 py-3 rounded text-white font-semibold"
        >
          💾 JSON 파일로 백업 (다운로드)
        </button>

        <label className="block">
          <span className="text-sm text-slate-400 mb-2 block">
            ⚠️ 복원 시 현재 데이터는 모두 덮어쓰기됩니다.
          </span>
          <div className="w-full bg-sky-700 hover:bg-sky-600 py-3 rounded text-white font-semibold text-center cursor-pointer">
            📂 JSON 파일에서 복원
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
          </div>
        </label>

        <button
          onClick={clearAll}
          className="w-full bg-red-800 hover:bg-red-700 py-3 rounded text-white font-semibold"
        >
          🗑️ 전체 데이터 삭제
        </button>

        {msg && (
          <div className="bg-slate-800 rounded p-3 text-sm text-emerald-400">
            {msg}
          </div>
        )}
      </div>

      {/* ─── 테스트용 샘플 데이터 (배포 전 제거 가능) ─── */}
      <div className="mt-8 pt-6 border-t border-dashed border-slate-700">
        <h2 className="text-sm font-semibold text-slate-400 mb-2">🧪 테스트용 샘플 데이터</h2>
        <p className="text-xs text-slate-500 mb-3">
          기존 데이터를 지우지 않고 <b>추가</b>만 합니다. 등급 색상 / DnD 동작 확인용.
        </p>
        <div className="space-y-2">
          <button
            onClick={addSampleDrivers}
            className="w-full bg-purple-800 hover:bg-purple-700 py-3 rounded text-white font-semibold"
          >
            + 샘플 기사 8명 추가 (등급별 7 + 신입 1)
          </button>
          <button
            onClick={addSampleWorksites}
            className="w-full bg-purple-800 hover:bg-purple-700 py-3 rounded text-white font-semibold"
          >
            + 샘플 사업장 3개 추가
          </button>
        </div>
      </div>

      <div className="mt-8 text-xs text-slate-500 space-y-1">
        <p>• 데이터는 폰의 브라우저 저장소(IndexedDB)에 저장됩니다.</p>
        <p>• Safari 데이터 삭제, 앱 재설치 시 사라질 수 있으니 주기적으로 백업하세요.</p>
        <p>• 백업 파일은 파일앱 / 아이클라우드 드라이브에 저장할 수 있습니다.</p>
      </div>
    </div>
  )
}
