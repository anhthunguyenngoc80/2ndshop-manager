import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { groupService, sortedGroupItems } from '../services/groupService'
import { productService } from '../services/productService'
import { run } from '../lib/errors'
import { Spinner, Empty, Modal, Badge, PageHeader } from '../components/ui'
import GroupForm from '../features/schedule/GroupForm'
import { toISODate, mondayOf, addDays } from '../utils/dates'
import { coverOf, dateVN, confirmDelete } from '../utils/format'
import { SCHEDULE_STATUS } from '../utils/constants'

const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const tone = { planned: 'amber', posted: 'green', cancelled: 'red' }

function GroupCard({ g, onClick }) {
  const items = sortedGroupItems(g), shown = items.slice(0, 4)
  return (
    <button onClick={onClick} className="card overflow-hidden text-left">
      <div className={`grid aspect-square bg-slate-100 ${shown.length > 1 ? 'grid-cols-2 grid-rows-2 gap-px' : ''}`}>
        {shown.map((i) => <div key={i.id} className="overflow-hidden bg-slate-200">{coverOf(i.products) && <img src={coverOf(i.products)} className="h-full w-full object-cover" loading="lazy" />}</div>)}
      </div>
      <div className="space-y-1 p-2">
        <div className="truncate text-sm font-medium">{g.code}</div>
        <div className="text-xs text-slate-500">{items.length} sản phẩm</div>
        {g.scheduled_date && <div className="flex flex-wrap items-center gap-1"><span className="text-xs font-medium">Bán: {dateVN(g.scheduled_date)}</span><Badge tone={tone[g.status]}>{SCHEDULE_STATUS[g.status]}</Badge></div>}
        {g.note && <div className="line-clamp-2 text-xs text-slate-500">{g.note}</div>}
      </div>
    </button>
  )
}

export default function SchedulePage() {
  const nav = useNavigate()
  const { data: groups, loading, reload } = useAsync(groupService.list)
  const { data: products } = useAsync(productService.list)
  const [tab, setTab] = useState('groups'), [view, setView] = useState('month'), [cursor, setCursor] = useState(new Date())
  const [form, setForm] = useState(null) // { group?, date? }
  const [saving, setSaving] = useState(false)

  const days = useMemo(() => {
    if (view === 'week') return Array.from({ length: 7 }, (_, i) => addDays(mondayOf(cursor), i))
    const start = mondayOf(new Date(cursor.getFullYear(), cursor.getMonth(), 1))
    return Array.from({ length: 42 }, (_, i) => addDays(start, i))
  }, [view, cursor])
  const byDay = useMemo(() => (groups || []).filter((g) => g.scheduled_date).reduce((m, g) => ({ ...m, [g.scheduled_date]: [...(m[g.scheduled_date] || []), g] }), {}), [groups])
  const shift = (n) => setCursor((c) => (view === 'week' ? addDays(c, 7 * n) : new Date(c.getFullYear(), c.getMonth() + n, 1)))
  const title = view === 'week' ? `Tuần ${dateVN(toISODate(days[0]))} – ${dateVN(toISODate(days[6]))}` : `Tháng ${cursor.getMonth() + 1}/${cursor.getFullYear()}`

  const save = async (payload) => { setSaving(true); const ok = await run(() => groupService.save(form.group || null, payload), 'Đã lưu nhóm'); setSaving(false); if (ok) { setForm(null); reload() } }
  const del = async () => { if (confirmDelete('Xóa nhóm này? Các sản phẩm không bị xóa.') && (await run(() => groupService.remove(form.group.id), 'Đã xóa nhóm'))) { setForm(null); reload() } }

  return (
    <>
      <PageHeader title="Lịch đăng"><button className="btn-primary" onClick={() => setForm({})}><Plus size={16} />Tạo nhóm</button></PageHeader>
      <div className="mb-3 flex gap-2 text-sm">{[['groups', 'Nhóm sản phẩm'], ['calendar', 'Lịch']].map(([k, l]) => <button key={k} className={tab === k ? 'btn-primary' : 'btn-outline'} onClick={() => setTab(k)}>{l}</button>)}</div>
      {loading ? <Spinner /> : tab === 'groups' ? (
        !groups?.length ? <Empty text="Chưa có nhóm sản phẩm. Nhấn Tạo nhóm để bắt đầu." /> : <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{groups.map((g) => <GroupCard key={g.id} g={g} onClick={() => nav(`/groups/${g.id}`)} />)}</div>
      ) : (
        <>
          <div className="mb-2 flex items-center justify-between"><button onClick={() => shift(-1)}><ChevronLeft /></button><div className="flex items-center gap-2"><b>{title}</b><button className="btn-outline !py-0.5 text-xs" onClick={() => setView(view === 'month' ? 'week' : 'month')}>{view === 'month' ? 'Xem tuần' : 'Xem tháng'}</button></div><button onClick={() => shift(1)}><ChevronRight /></button></div>
          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border bg-slate-200 text-xs">
            {DOW.map((d) => <div key={d} className="bg-slate-50 p-1 text-center font-medium">{d}</div>)}
            {days.map((d) => {
              const iso = toISODate(d), items = byDay[iso] || [], dim = view === 'month' && d.getMonth() !== cursor.getMonth()
              return (
                <div key={iso} className={`cursor-pointer bg-white p-1 ${dim ? 'opacity-40' : ''} ${view === 'week' ? 'min-h-[160px]' : 'min-h-[72px]'}`} onClick={() => setForm({ date: iso })}>
                  <div className={iso === toISODate(new Date()) ? 'font-bold text-blue-600' : ''}>{d.getDate()}</div>
                  {items.map((g) => {
                    const first = sortedGroupItems(g)[0]
                    return (
                      <div key={g.id} onClick={(e) => { e.stopPropagation(); nav(`/groups/${g.id}`) }} className={`mt-1 flex items-center gap-1 rounded p-0.5 ${g.status === 'posted' ? 'bg-green-100' : 'bg-slate-100'} ${g.status === 'cancelled' ? 'line-through opacity-50' : ''}`}>
                        {coverOf(first?.products) && <img src={coverOf(first.products)} className="h-5 w-5 rounded object-cover" />}<span className="truncate">{g.code}</span>
                      </div>)
                  })}
                </div>)
            })}
          </div>
        </>)}
      {form && <Modal title={form.group ? `Sửa ${form.group.code}` : 'Tạo nhóm sản phẩm'} onClose={() => !saving && setForm(null)}><GroupForm group={form.group} defaultDate={form.date} products={products || []} submitting={saving} onSubmit={save} onDelete={form.group && del} /></Modal>}
    </>
  )
}