import { useState, useMemo } from 'react'
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts'
import { Plus } from 'lucide-react'
import { useAsync } from '../hooks/useAsync'
import { productService } from '../services/productService'
import { orderService } from '../services/orderService'
import { expenseService } from '../services/expenseService'
import { materialService } from '../services/materialService'
import { materialTotal } from '../utils/materials'
import { Link } from 'react-router-dom'
import { computeStats } from '../services/statsService'
import { run } from '../lib/errors'
import { Spinner, Stat, Modal, PageHeader, Badge } from '../components/ui'
import ExpenseForm from '../features/stats/ExpenseForm'
import { money, dateVN, confirmDelete } from '../utils/format'

const COLORS = ['#0f172a', '#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#9333ea']
const Chart = ({ title, children }) => <div className="card p-3"><div className="mb-2 text-sm font-medium">{title}</div><div className="h-56"><ResponsiveContainer>{children}</ResponsiveContainer></div></div>
const compact = (v) => (Math.abs(v) >= 1e6 ? `${(v / 1e6).toFixed(1)}tr` : Math.abs(v) >= 1e3 ? `${Math.round(v / 1e3)}k` : v)

const ALL_TIME = { from: new Date(0), to: new Date(8.64e15) } // luôn thống kê từ lúc bắt đầu tới hiện tại

export default function StatsPage() {
  const { data, loading, reload } = useAsync(async () => {
    const [products, orders, expenses, categories, materials] = await Promise.all([productService.list(), orderService.list(), expenseService.list(), expenseService.categories(), materialService.list()])
    return { products, orders, expenses, categories, materials }
  })
  const [form, setForm] = useState(null), [saving, setSaving] = useState(false)
  const s = useMemo(() => data && computeStats({ ...data, range: ALL_TIME }), [data])
  const save = async (f) => { setSaving(true); const ok = await run(() => expenseService.save(form.id, f), 'Đã lưu chi phí'); setSaving(false); if (ok) { setForm(null); reload() } }
  const addCat = async (name) => { let c; await run(async () => { [c] = await expenseService.addCategory(name) }, 'Đã thêm loại chi phí'); if (c) await reload(); return c }
  if (loading || !s) return <Spinner />
  // Chi phí vốn: khoản chi phí + vật liệu (tự liệt kê), mới nhất lên trước
  const costRows = [...s.expensesInRange.map((e) => ({ type: 'expense', date: e.incurred_on, e })), ...s.materialsInRange.map((m) => ({ type: 'material', date: m.purchased_on, m }))].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div className="space-y-4">
      <PageHeader title="Thống kê"><button className="btn-primary" onClick={() => setForm({ initial: {} })}><Plus size={16} />Chi phí vốn</button></PageHeader>
      <h2 className="font-semibold">Sản phẩm</h2>
      <div className="grid grid-cols-3 gap-2"><Stat label="Tổng sản phẩm" value={s.products.total} /><Stat label="Đã bán" value={s.products.sold} /><Stat label="Chưa bán" value={s.products.unsold} /></div>
      <h2 className="font-semibold">Thu tiền</h2>
      <div className="grid grid-cols-2 gap-2"><Stat label="Đã thu" value={money(s.collection.collected)} /><Stat label="Còn phải thu" value={money(s.collection.receivable)} tone="text-amber-600" /></div>
      <h2 className="font-semibold">Giá vốn & lợi nhuận</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
        <Stat label="Chi phí vốn" value={money(s.summary.capital)} />
        <Stat label="Tổng giá bán ra dự kiến" value={money(s.summary.expectedSales)} />
        <Stat label="Tổng giá bán ra thực tế" value={money(s.summary.actualSales)} tone="text-green-600" />
        <Stat label="Lợi nhuận dự kiến" value={money(s.summary.expectedProfit)} tone={s.summary.expectedProfit >= 0 ? 'text-green-600' : 'text-red-600'} />
        <Stat label="Lợi nhuận thực tế" value={money(s.summary.actualProfit)} tone={s.summary.actualProfit >= 0 ? 'text-green-600' : 'text-red-600'} />
      </div>
      <p className="text-xs text-slate-500">Chi phí vốn = giá nhập các sản phẩm + các khoản chi phí bạn thêm (tag nào cũng tính) + vật liệu trong mục Vật liệu. Giá bán ra dự kiến = giá bán của số hàng đó; thực tế = các đơn đã giao. Lợi nhuận = giá bán ra − chi phí vốn. Nếu đã nhập giá nhập ở sản phẩm thì đừng nhập lại khoản đó ở chi phí vốn để tránh tính trùng.</p>

      <div className="grid gap-3 md:grid-cols-2">
        <Chart title="Doanh thu theo thời gian"><LineChart data={s.charts.series}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} tickFormatter={compact} /><Tooltip formatter={money} /><Line dataKey="revenue" name="Doanh thu" stroke={COLORS[1]} /></LineChart></Chart>
        <Chart title="Lợi nhuận"><BarChart data={s.charts.series}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={11} /><YAxis fontSize={11} tickFormatter={compact} /><Tooltip formatter={money} /><Bar dataKey="profit" name="Lợi nhuận" fill={COLORS[2]} /></BarChart></Chart>
        <Chart title="Chi phí theo loại"><PieChart><Pie data={s.charts.costByCat} dataKey="value" nameKey="name" outerRadius={70}>{s.charts.costByCat.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={money} /><Legend /></PieChart></Chart>
        <Chart title="Đã bán và tồn kho"><BarChart data={s.charts.stock}><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" name="Số lượng">{s.charts.stock.map((_, i) => <Cell key={i} fill={COLORS[i + 1]} />)}</Bar></BarChart></Chart>
      </div>

      <h2 className="font-semibold">Chi phí vốn</h2>
      <div className="card divide-y">{!costRows.length ? <div className="p-4 text-sm text-slate-400">Chưa có khoản chi phí</div> : costRows.map((r) => r.type === 'material' ? (
        <div key={`m-${r.m.id}`} className="flex items-center justify-between gap-2 p-3 text-sm">
          <div><div className="font-medium">{r.m.name} <Badge tone="blue">Vật liệu</Badge></div><div className="text-xs text-slate-500">{dateVN(r.m.purchased_on)} · {Number(r.m.quantity)}{r.m.unit ? ` ${r.m.unit}` : ''} × {money(r.m.unit_price)}</div></div>
          <div className="flex items-center gap-2"><b>{money(materialTotal(r.m))}</b><Link to="/materials" className="text-blue-600">Xem</Link></div>
        </div>) : (
        <div key={r.e.id} className="flex items-center justify-between gap-2 p-3 text-sm">
          <div><div className="font-medium">{r.e.name} <Badge tone="slate">{r.e.expense_categories?.name || 'Khác'}</Badge></div><div className="text-xs text-slate-500">{dateVN(r.e.incurred_on)}{r.e.note && ` · ${r.e.note}`}</div></div>
          <div className="flex items-center gap-2"><b>{money(r.e.amount)}</b><button className="text-blue-600" onClick={() => setForm({ id: r.e.id, initial: r.e })}>Sửa</button><button className="text-red-600" onClick={() => confirmDelete() && run(() => expenseService.remove(r.e.id), 'Đã xóa').then(reload)}>Xóa</button></div>
        </div>))}</div>
      {form && <Modal title={form.id ? 'Sửa chi phí vốn' : 'Thêm chi phí vốn'} onClose={() => setForm(null)}><ExpenseForm initial={form.initial} categories={data.categories} submitting={saving} onSubmit={save} onAddCategory={addCat} /></Modal>}
    </div>
  )
}