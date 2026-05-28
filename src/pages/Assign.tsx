import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { db, todayStr, type Assignment, type Driver, type Worksite } from '../db'
import { getDriverDisplay } from '../grades'
import { seedSampleDrivers, seedSampleWorksites } from '../devSeed'
import { getLastBackupAt } from './Backup'

// ---- DnD ID 컨벤션 ----
// droppable: 'waiting' | `worksite-<id>`
// draggable: `chip-<source>-<driverId>` (source = 'waiting' | worksiteId)
const WAITING_ID = 'waiting'
const worksiteDropId = (id: number) => `worksite-${id}`

interface ChipData {
  driverId: number
  source: 'waiting' | number // 'waiting' 또는 worksiteId
  assignmentId?: number // 사업장 → 다른 곳으로 이동/삭제 시 필요
}

// 등급 오름차순(1=보라 최고 → 7=빨강 최하), 미지정은 맨 뒤, 동률은 이름순(ko).
function compareByGradeName(da: Driver | undefined, dbb: Driver | undefined): number {
  const ga = da?.grade ?? 999
  const gb = dbb?.grade ?? 999
  if (ga !== gb) return ga - gb
  return (da?.name ?? '').localeCompare(dbb?.name ?? '', 'ko')
}

export default function Assign() {
  const [date, setDate] = useState(todayStr())
  const [active, setActive] = useState<{ driver: Driver; data: ChipData } | null>(null)

  const drivers = useLiveQuery(() => db.drivers.orderBy('name').toArray()) ?? []
  const worksites =
    useLiveQuery(() => db.worksites.orderBy('name').toArray()) ?? []
  const assignments =
    useLiveQuery(() => db.assignments.where('date').equals(date).toArray(), [date]) ?? []

  const driverById = new Map(drivers.map((d) => [d.id!, d]))
  const assignedIds = new Set(assignments.map((a) => a.driverId))
  const waitingDrivers = drivers
    .filter((d) => d.isAvailable && !assignedIds.has(d.id!))
    .sort(compareByGradeName) // 대기 인원도 등급순(보라→빨강) 정렬
  const availableTotal = drivers.filter((d) => d.isAvailable).length

  // 칩 탭 시 표시할 말풍선의 대상 driverId (드래그 시작/외부 탭 시 닫힘)
  const [popoverDriverId, setPopoverDriverId] = useState<number | null>(null)

  // 외부 클릭으로 말풍선 닫기 — 여는 클릭 자체는 setTimeout 0으로 한 틱 미뤄 회피
  useEffect(() => {
    if (popoverDriverId === null) return
    const close = () => setPopoverDriverId(null)
    const t = setTimeout(() => document.addEventListener('click', close), 0)
    return () => {
      clearTimeout(t)
      document.removeEventListener('click', close)
    }
  }, [popoverDriverId])

  // iOS Safari 호환: TouchSensor는 200ms 롱프레스로 페이지 스크롤과 분리
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  )

  function handleDragStart(e: DragStartEvent) {
    setPopoverDriverId(null) // 드래그 시작 시 열린 말풍선은 닫는다
    const data = e.active.data.current as ChipData | undefined
    if (!data) return
    const d = driverById.get(data.driverId)
    if (!d) return
    setActive({ driver: d, data })
  }

  async function handleDragEnd(e: DragEndEvent) {
    setActive(null)
    const overId = e.over?.id
    if (overId === undefined || overId === null) return
    const data = e.active.data.current as ChipData | undefined
    if (!data) return

    // 대기 영역에 드롭
    if (overId === WAITING_ID) {
      if (typeof data.source === 'number' && data.assignmentId !== undefined) {
        await db.assignments.delete(data.assignmentId)
      }
      return
    }

    // 사업장에 드롭
    if (typeof overId === 'string' && overId.startsWith('worksite-')) {
      const targetWorksiteId = Number(overId.slice('worksite-'.length))
      if (Number.isNaN(targetWorksiteId)) return
      if (data.source === 'waiting') {
        await db.assignments.add({
          date,
          driverId: data.driverId,
          worksiteId: targetWorksiteId,
          createdAt: new Date().toISOString(),
        })
      } else if (typeof data.source === 'number') {
        if (data.source === targetWorksiteId) return // 같은 사업장 → no-op
        if (data.assignmentId !== undefined) {
          await db.assignments.update(data.assignmentId, {
            worksiteId: targetWorksiteId,
          })
        }
      }
    }
  }

  async function removeAssignment(id: number) {
    await db.assignments.delete(id)
  }

  async function clearDay() {
    if (!confirm(`${date} 배정을 모두 삭제하시겠습니까?`)) return
    await db.assignments.where('date').equals(date).delete()
  }

  const showEmptyHelper = drivers.length === 0 || worksites.length === 0

  // 데이터가 있는데 백업이 오래됐으면 경고 (7일 또는 백업 이력 없음)
  const hasData = drivers.length > 0 || worksites.length > 0
  const lastBackup = hasData ? getLastBackupAt() : null
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000
  const showBackupWarning =
    hasData &&
    (!lastBackup ||
      Number.isNaN(Date.parse(lastBackup)) ||
      Date.now() - Date.parse(lastBackup) > sevenDaysMs)

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3 gap-2">
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="bg-slate-800 rounded px-3 py-2 text-white"
        />
        <div className="text-sm text-slate-400">
          대기 {waitingDrivers.length} / 가용 {availableTotal}
        </div>
        <button
          onClick={clearDay}
          disabled={assignments.length === 0}
          className="text-xs text-red-400 disabled:text-slate-600 px-2 py-1"
        >
          전체 해제
        </button>
      </div>

      {showBackupWarning && (
        <div className="bg-amber-900/40 border border-amber-700 rounded p-3 mb-3 text-sm">
          <div className="font-semibold text-amber-300 mb-1">⚠️ 백업이 오래되었습니다</div>
          <div className="text-amber-200/80 text-xs leading-relaxed">
            {lastBackup
              ? `마지막 백업: ${new Date(lastBackup).toLocaleDateString('ko-KR')}.`
              : '아직 백업한 적이 없습니다.'}{' '}
            데이터가 폰에만 있어서 앱 삭제·Safari 데이터 정리 시 사라집니다.{' '}
            <b>백업 탭에서 JSON 백업 후 iCloud 드라이브에 보관하세요.</b>
          </div>
        </div>
      )}

      {showEmptyHelper && (
        <div className="bg-slate-800 border border-purple-700 rounded p-4 mb-4">
          <h2 className="font-semibold mb-2">🧪 데이터가 없습니다 — 샘플로 시작하기</h2>
          <p className="text-xs text-slate-400 mb-3">
            기능을 확인할 수 있게 등급별 기사 8명 / 사업장 3개를 한 번에 채울 수 있습니다.
            실제 데이터는 "기사" / "사업장" 탭에서 직접 등록하세요.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={async () => {
                const n = await seedSampleDrivers()
                alert(`샘플 기사 ${n}명 추가됨`)
              }}
              disabled={drivers.length > 0}
              className="bg-purple-700 hover:bg-purple-600 disabled:bg-slate-700 disabled:text-slate-500 py-3 rounded text-white font-semibold"
            >
              + 샘플 기사 8명
            </button>
            <button
              onClick={async () => {
                const n = await seedSampleWorksites()
                alert(`샘플 사업장 ${n}개 추가됨`)
              }}
              disabled={worksites.length > 0}
              className="bg-purple-700 hover:bg-purple-600 disabled:bg-slate-700 disabled:text-slate-500 py-3 rounded text-white font-semibold"
            >
              + 샘플 사업장 3개
            </button>
          </div>
        </div>
      )}

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActive(null)}
      >
        <WaitingArea
          drivers={waitingDrivers}
          popoverDriverId={popoverDriverId}
          setPopoverDriverId={setPopoverDriverId}
        />

        {worksites.length === 0 ? (
          <p className="text-slate-400 text-center py-8">
            사업장이 없습니다. "사업장" 탭에서 먼저 등록하세요.
          </p>
        ) : (
          <ul className="space-y-3 mt-4">
            {worksites.map((w) => {
              const here = assignments.filter((a) => a.worksiteId === w.id)
              return (
                <WorksiteCard
                  key={w.id}
                  worksite={w}
                  assigned={here}
                  drivers={driverById}
                  onRemove={removeAssignment}
                  popoverDriverId={popoverDriverId}
                  setPopoverDriverId={setPopoverDriverId}
                />
              )
            })}
          </ul>
        )}

        <DragOverlay dropAnimation={null}>
          {active && (() => {
            const d = getDriverDisplay(active.driver)
            return (
              <div
                className="px-3 py-2 rounded text-sm font-bold shadow-2xl ring-2 ring-white scale-110 flex items-center gap-1.5"
                style={{ backgroundColor: d.color, color: d.textColor }}
              >
                <span className="text-[10px] opacity-80">{d.label}</span>
                <span>{active.driver.name}</span>
                {d.isRookie && <span className="text-[10px]">🆕</span>}
              </div>
            )
          })()}
        </DragOverlay>
      </DndContext>

      <p className="text-xs text-slate-500 mt-6 leading-relaxed">
        💡 기사 칩을 <b>꾹 눌렀다 끌어서</b> 사업장으로 옮기세요.
        사업장↔사업장, 사업장→대기 인원으로도 이동할 수 있습니다.
        ✕ 버튼으로 즉시 배정 해제도 가능합니다.
      </p>
    </div>
  )
}

// ───────── 대기 인원 영역 (드롭존) ─────────
function WaitingArea({
  drivers,
  popoverDriverId,
  setPopoverDriverId,
}: {
  drivers: Driver[]
  popoverDriverId: number | null
  setPopoverDriverId: (id: number | null) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: WAITING_ID })
  return (
    <div
      ref={setNodeRef}
      className={`rounded p-3 border-2 transition-colors ${
        isOver ? 'border-sky-400 bg-slate-800' : 'border-slate-700 bg-slate-900'
      }`}
    >
      <div className="text-xs text-slate-400 mb-2 flex justify-between">
        <span>🟢 대기 인원 ({drivers.length}명)</span>
        <span className="text-slate-500">탭=정보 / 꾹 눌러 끌기=배정</span>
      </div>
      {drivers.length === 0 ? (
        <p className="text-slate-500 text-sm py-1">
          배정 가능한 기사가 없습니다. ("기사" 탭에서 출근 가능 ✓ 체크)
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {drivers.map((d) => (
            <DriverChip
              key={d.id}
              driver={d}
              source="waiting"
              popoverDriverId={popoverDriverId}
              setPopoverDriverId={setPopoverDriverId}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ───────── 사업장 카드 (드롭존) ─────────
function WorksiteCard({
  worksite,
  assigned,
  drivers,
  onRemove,
  popoverDriverId,
  setPopoverDriverId,
}: {
  worksite: Worksite
  assigned: Assignment[]
  drivers: Map<number, Driver>
  onRemove: (id: number) => void | Promise<void>
  popoverDriverId: number | null
  setPopoverDriverId: (id: number | null) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: worksiteDropId(worksite.id!) })
  const filled = assigned.length
  const required = worksite.requiredCount
  const status = filled >= required ? 'full' : filled > 0 ? 'partial' : 'empty'

  return (
    <li
      ref={setNodeRef}
      className={`bg-slate-800 rounded p-3 border-2 transition-colors ${
        isOver
          ? 'border-sky-400'
          : status === 'full'
          ? 'border-emerald-700'
          : 'border-transparent'
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-12 h-12 rounded flex items-center justify-center font-bold shrink-0 ${
            status === 'full'
              ? 'bg-emerald-600'
              : status === 'partial'
              ? 'bg-amber-600'
              : 'bg-slate-700'
          }`}
        >
          {filled}/{required}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">{worksite.name}</div>
          <div className="text-xs text-slate-400 truncate">
            {assigned.length === 0
              ? '여기로 기사 칩을 끌어와 배정'
              : `${assigned.length}명 배정됨`}
          </div>
        </div>
      </div>

      {assigned.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {[...assigned]
            .sort((a, b) =>
              compareByGradeName(drivers.get(a.driverId), drivers.get(b.driverId)),
            )
            .map((a) => {
              const d = drivers.get(a.driverId)
              if (!d) return null
              return (
                <DriverChip
                  key={a.id}
                  driver={d}
                  source={worksite.id!}
                  assignmentId={a.id!}
                  onRemove={() => onRemove(a.id!)}
                  popoverDriverId={popoverDriverId}
                  setPopoverDriverId={setPopoverDriverId}
                />
              )
            })}
        </div>
      )}
    </li>
  )
}

// ───────── 기사 칩 (드래그 가능) ─────────
function DriverChip({
  driver,
  source,
  assignmentId,
  onRemove,
  popoverDriverId,
  setPopoverDriverId,
}: {
  driver: Driver
  source: 'waiting' | number
  assignmentId?: number
  onRemove?: () => void
  popoverDriverId: number | null
  setPopoverDriverId: (id: number | null) => void
}) {
  const data: ChipData = { driverId: driver.id!, source, assignmentId }
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `chip-${source}-${driver.id}`,
    data,
  })
  const display = getDriverDisplay(driver)
  const popoverOpen = popoverDriverId === driver.id

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        backgroundColor: display.color,
        color: display.textColor,
        opacity: isDragging ? 0.3 : 1,
        position: 'relative', // 말풍선 absolute 기준
      }}
      // touch-none: iOS에서 드래그 중 페이지 스크롤 충돌 방지
      className="rounded text-sm font-semibold flex items-center px-2 py-1.5 select-none touch-none shadow-sm cursor-pointer"
      onClick={(e) => {
        // 드래그가 활성화되지 않은 순수 탭일 때만 fire (PointerSensor distance=8 / TouchSensor delay=200)
        e.stopPropagation()
        e.nativeEvent.stopImmediatePropagation?.()
        setPopoverDriverId(popoverOpen ? null : driver.id!)
      }}
      {...attributes}
      {...listeners}
    >
      <span className="text-[10px] opacity-80 mr-1.5">{display.label}</span>
      <span>{driver.name}</span>
      {display.isRookie && <span className="ml-1 text-[10px]">🆕</span>}
      {onRemove && (
        <button
          type="button"
          // 드래그 시작 가로채지 않도록 PointerDown 단계에서 전파 차단
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation?.()
            onRemove()
          }}
          style={{ color: display.textColor }}
          className="ml-2 px-1.5 opacity-60 hover:opacity-100"
          aria-label="배정 해제"
        >
          ✕
        </button>
      )}
      {popoverOpen && (
        <div
          // 말풍선 — 칩 아래 절대 배치, 클릭은 외부로 새지 않게 차단
          onClick={(e) => {
            e.stopPropagation()
            e.nativeEvent.stopImmediatePropagation?.()
          }}
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute z-50 top-full left-0 mt-2 bg-slate-800 text-white border border-slate-600 rounded-lg shadow-2xl p-3 min-w-[200px] max-w-[260px] cursor-auto font-normal"
        >
          {/* 위로 향한 삼각 화살표 */}
          <div className="absolute -top-1.5 left-4 w-3 h-3 bg-slate-800 border-l border-t border-slate-600 rotate-45" />
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-base">{driver.name}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                e.nativeEvent.stopImmediatePropagation?.()
                setPopoverDriverId(null)
              }}
              className="text-slate-400 hover:text-white text-sm px-2"
              aria-label="닫기"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs mb-2">
            <span
              className="inline-block w-3 h-3 rounded-full"
              style={{ backgroundColor: display.color }}
              aria-hidden
            />
            <span className="font-semibold">{display.label}</span>
            {display.isRookie && (
              <span className="text-slate-400">· 가입 7일 이내</span>
            )}
          </div>
          {driver.phone && (
            <div className="text-sm text-slate-200 mb-0.5">📞 {driver.phone}</div>
          )}
          {driver.vehicleNumber && (
            <div className="text-sm text-slate-200 mb-0.5">🚚 {driver.vehicleNumber}</div>
          )}
          {!driver.phone && !driver.vehicleNumber && (
            <div className="text-xs text-slate-500">연락처 / 차량 미등록</div>
          )}
          {driver.memo && (
            <div className="text-sm text-slate-200 border-t border-slate-700 pt-2 mt-2 whitespace-pre-wrap">
              📝 {driver.memo}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
