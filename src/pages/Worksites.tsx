import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Worksite } from '../db'

export default function Worksites() {
  const worksites = useLiveQuery(() => db.worksites.orderBy('name').toArray()) ?? []
  const [editing, setEditing] = useState<Worksite | null>(null)
  const [showForm, setShowForm] = useState(false)

  function openNew() {
    setEditing(null)
    setShowForm(true)
  }
  function openEdit(w: Worksite) {
    setEditing(w)
    setShowForm(true)
  }
  async function remove(w: Worksite) {
    if (!confirm(`"${w.name}" 사업장을 삭제하시겠습니까?`)) return
    await db.worksites.delete(w.id!)
    await db.assignments.where('worksiteId').equals(w.id!).delete()
  }

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold">사업장 관리 ({worksites.length}곳)</h1>
        <button
          onClick={openNew}
          className="bg-sky-600 hover:bg-sky-500 active:bg-sky-700 px-3 py-2 rounded text-white text-sm"
        >
          + 사업장 추가
        </button>
      </div>

      {worksites.length === 0 ? (
        <p className="text-slate-400 text-center py-8">
          등록된 사업장이 없습니다. 우측 상단 "+ 사업장 추가"로 등록하세요.
        </p>
      ) : (
        <ul className="space-y-2">
          {worksites.map((w) => (
            <li
              key={w.id}
              className="bg-slate-800 rounded p-3 flex items-center gap-3"
            >
              <div className="w-12 h-12 rounded bg-amber-600 flex items-center justify-center text-lg font-bold">
                {w.requiredCount}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold truncate">{w.name}</div>
                <div className="text-xs text-slate-400 truncate">
                  {[w.address, w.contactPhone].filter(Boolean).join(' · ') || '주소 미등록'}
                </div>
              </div>
              <button
                onClick={() => openEdit(w)}
                className="text-slate-400 px-2 py-1 text-sm"
              >
                수정
              </button>
              <button
                onClick={() => remove(w)}
                className="text-red-400 px-2 py-1 text-sm"
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}

      {showForm && (
        <WorksiteForm
          worksite={editing}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}

function WorksiteForm({
  worksite,
  onClose,
}: {
  worksite: Worksite | null
  onClose: () => void
}) {
  const [name, setName] = useState(worksite?.name ?? '')
  const [address, setAddress] = useState(worksite?.address ?? '')
  const [contactPhone, setContactPhone] = useState(worksite?.contactPhone ?? '')
  const [requiredCount, setRequiredCount] = useState(
    String(worksite?.requiredCount ?? 1),
  )
  const [memo, setMemo] = useState(worksite?.memo ?? '')

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      alert('사업장 이름은 필수입니다')
      return
    }
    const count = parseInt(requiredCount, 10)
    if (isNaN(count) || count < 0) {
      alert('필요 인원수는 0 이상의 숫자여야 합니다')
      return
    }
    const data = {
      name: trimmed,
      address: address.trim() || undefined,
      contactPhone: contactPhone.trim() || undefined,
      requiredCount: count,
      memo: memo.trim() || undefined,
    }
    if (worksite) {
      await db.worksites.update(worksite.id!, data)
    } else {
      await db.worksites.add({
        ...data,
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
          {worksite ? '사업장 수정' : '사업장 등록'}
        </h2>
        <Field label="이름 *">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
            autoFocus
          />
        </Field>
        <Field label="필요 인원수 *">
          <input
            value={requiredCount}
            onChange={(e) => setRequiredCount(e.target.value)}
            type="number"
            min="0"
            inputMode="numeric"
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
          />
        </Field>
        <Field label="주소">
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
          />
        </Field>
        <Field label="연락처">
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
          />
        </Field>
        <Field label="메모">
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            rows={2}
            className="w-full bg-slate-900 rounded px-3 py-2 text-white"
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
