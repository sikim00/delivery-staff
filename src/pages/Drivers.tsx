import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Driver } from '../db'
import { GRADES, UNASSIGNED_COLOR, getDriverDisplay } from '../grades'

export default function Drivers() {
  const drivers = useLiveQuery(() => db.drivers.orderBy('name').toArray()) ?? []
  const [editing, setEditing] = useState<Driver | null>(null)
  const [showForm, setShowForm] = useState(false)

  function openNew() {
    setEditing(null)
    setShowForm(true)
  }
  function openEdit(d: Driver) {
    setEditing(d)
    setShowForm(true)
  }
  async function toggleAvailable(d: Driver) {
    await db.drivers.update(d.id!, { isAvailable: !d.isAvailable })
  }
  async function remove(d: Driver) {
    if (!confirm(`"${d.name}" 기사를 삭제하시겠습니까?`)) return
    await db.drivers.delete(d.id!)
    await db.assignments.where('driverId').equals(d.id!).delete()
  }

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">기사 관리 ({drivers.length}명)</h1>
        <button
          onClick={openNew}
          className="bg-sky-600 hover:bg-sky-500 active:bg-sky-700 px-3 py-2 rounded text-white text-sm"
        >
          + 기사 추가
        </button>
      </div>

      {drivers.length === 0 ? (
        <p className="text-slate-400 text-center py-8">
          등록된 기사가 없습니다. 우측 상단 "+ 기사 추가"로 등록하세요.
        </p>
      ) : (
        <ul className="space-y-2">
          {drivers.map((d) => {
            const display = getDriverDisplay(d)
            return (
              <li
                key={d.id}
                className="bg-slate-800 rounded p-3 flex items-center gap-3 border-l-4"
                style={{ borderLeftColor: display.color }}
              >
                <button
                  onClick={() => toggleAvailable(d)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl shrink-0 ${
                    d.isAvailable
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-700 text-slate-500'
                  }`}
                  aria-label={d.isAvailable ? '출근 가능' : '출근 불가'}
                >
                  {d.isAvailable ? '✓' : '○'}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate flex items-center gap-2">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: display.color }}
                      aria-hidden
                    />
                    <span className="truncate">{d.name}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded shrink-0 font-semibold"
                      style={{ backgroundColor: display.color, color: display.textColor }}
                    >
                      {display.label}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {[d.phone, d.vehicleNumber].filter(Boolean).join(' · ') || '연락처 미등록'}
                  </div>
                </div>
                <button
                  onClick={() => openEdit(d)}
                  className="text-slate-400 px-2 py-1 text-sm"
                >
                  수정
                </button>
                <button
                  onClick={() => remove(d)}
                  className="text-red-400 px-2 py-1 text-sm"
                >
                  삭제
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {showForm && (
        <DriverForm
          driver={editing}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}

function DriverForm({
  driver,
  onClose,
}: {
  driver: Driver | null
  onClose: () => void
}) {
  const [name, setName] = useState(driver?.name ?? '')
  const [phone, setPhone] = useState(driver?.phone ?? '')
  const [vehicleNumber, setVehicleNumber] = useState(driver?.vehicleNumber ?? '')
  const [grade, setGrade] = useState<number | undefined>(driver?.grade)
  const [memo, setMemo] = useState(driver?.memo ?? '')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      alert('이름은 필수입니다')
      return
    }
    const data = {
      name: trimmed,
      phone: phone.trim() || undefined,
      vehicleNumber: vehicleNumber.trim() || undefined,
      grade,
      memo: memo.trim() || undefined,
    }
    if (driver) {
      await db.drivers.update(driver.id!, data)
    } else {
      await db.drivers.add({
        ...data,
        isAvailable: true,
        createdAt: new Date().toISOString(),
      })
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={save}
        className="bg-slate-800 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5"
        style={{ paddingBottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <h2 className="text-lg font-bold mb-4">
          {driver ? '기사 수정' : '기사 등록'}
        </h2>
        <Field label="이름 *">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
            autoFocus
          />
        </Field>
        <Field label="연락처">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
          />
        </Field>
        <Field label="차량번호">
          <input
            value={vehicleNumber}
            onChange={(e) => setVehicleNumber(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
          />
        </Field>
        <Field label="등급 (성실함: 보라=최고 → 빨강=최하)">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setGrade(undefined)}
              className={`min-w-[44px] min-h-[44px] px-3 rounded text-sm font-semibold ${
                grade === undefined ? 'ring-2 ring-white' : 'opacity-70'
              }`}
              style={{ backgroundColor: UNASSIGNED_COLOR, color: '#ffffff' }}
            >
              미지정
            </button>
            {GRADES.map((g) => (
              <button
                key={g.grade}
                type="button"
                onClick={() => setGrade(g.grade)}
                className={`min-w-[44px] min-h-[44px] px-3 rounded text-sm font-semibold ${
                  grade === g.grade ? 'ring-2 ring-white' : 'opacity-70'
                }`}
                style={{ backgroundColor: g.color, color: g.textColor }}
                aria-label={`${g.grade}등급 ${g.name}`}
              >
                {g.grade}
              </button>
            ))}
          </div>
        </Field>
        <Field label="비고 (특이사항)">
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={2}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
            placeholder="예: 무릎 부상 / 야간 가능 / 큰 차량만"
          />
        </Field>
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-slate-700 hover:bg-slate-600 py-2 rounded text-white"
          >
            취소
          </button>
          <button
            type="submit"
            className="flex-1 bg-sky-600 hover:bg-sky-500 py-2 rounded text-white font-semibold"
          >
            저장
          </button>
        </div>
      </form>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block mb-3">
      <span className="text-sm text-slate-400 mb-1 block">{label}</span>
      {children}
    </label>
  )
}
