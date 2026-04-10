import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import Navbar from '../components/Navbar'
import TaskCard from '../components/TaskCard'
import TaskModal from '../components/TaskModal'
import NotificationPanel from '../components/NotificationPanel'
import { Plus, Filter } from 'lucide-react'

const FILTERS = ['all', 'todo', 'in-progress', 'done']
const PRIORITIES = ['all', 'high', 'medium', 'low']

export default function Dashboard() {
  const { user } = useAuth()
  const [tasks,          setTasks]          = useState([])
  const [loading,        setLoading]        = useState(true)
  const [showModal,      setShowModal]      = useState(false)
  const [editTask,       setEditTask]       = useState(null)
  const [showNotifs,     setShowNotifs]     = useState(false)
  const [statusFilter,   setStatusFilter]   = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')

  const fetchTasks = useCallback(async () => {
    try {
      const params = {}
      if (statusFilter   !== 'all') params.status   = statusFilter
      if (priorityFilter !== 'all') params.priority = priorityFilter
      const data = await api.getTasks(params)
      setTasks(data)
    } catch (err) {
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, priorityFilter])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  async function handleDelete(id) {
    try {
      await api.deleteTask(id)
      setTasks(t => t.filter(x => x._id !== id))
      toast.success('Task deleted')
    } catch (err) {
      toast.error(err.message)
    }
  }

  async function handleStatusChange(id, status) {
    try {
      const updated = await api.updateTask(id, { status })
      setTasks(t => t.map(x => x._id === id ? updated : x))
    } catch (err) {
      toast.error(err.message)
    }
  }

  function openCreate() { setEditTask(null); setShowModal(true) }
  function openEdit(task) { setEditTask(task); setShowModal(true) }

  async function handleSave(data) {
    try {
      if (editTask) {
        const updated = await api.updateTask(editTask._id, data)
        setTasks(t => t.map(x => x._id === editTask._id ? updated : x))
        toast.success('Task updated')
      } else {
        const created = await api.createTask(data)
        setTasks(t => [created, ...t])
        toast.success('Task created!')
      }
      setShowModal(false)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const stats = {
    total:      tasks.length,
    todo:       tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    done:       tasks.filter(t => t.status === 'done').length,
  }

  return (
    <div style={{ minHeight:'100vh' }}>
      <Navbar onNotifClick={() => setShowNotifs(v => !v)} />

      <div style={styles.layout}>
        {/* ─── Stats ─── */}
        <div className="fade-in" style={styles.stats}>
          {[
            { label:'Total', value: stats.total,      color:'var(--accent)' },
            { label:'To Do', value: stats.todo,       color:'var(--text2)' },
            { label:'In Progress', value: stats.inProgress, color:'var(--warning)' },
            { label:'Done', value: stats.done,        color:'var(--success)' },
          ].map(s => (
            <div className="card" key={s.label} style={styles.statCard}>
              <div style={{ ...styles.statVal, color: s.color }}>{s.value}</div>
              <div style={styles.statLabel}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ─── Toolbar ─── */}
        <div style={styles.toolbar}>
          <div style={styles.filters}>
            <Filter size={14} color="var(--text2)" />
            <div style={styles.filterGroup}>
              {FILTERS.map(f => (
                <button key={f} className="btn" onClick={() => setStatusFilter(f)}
                  style={{ ...styles.filterBtn, ...(statusFilter === f ? styles.filterActive : {}) }}>
                  {f === 'in-progress' ? 'In Progress' : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div style={styles.filterGroup}>
              {PRIORITIES.map(p => (
                <button key={p} className="btn" onClick={() => setPriorityFilter(p)}
                  style={{ ...styles.filterBtn, ...(priorityFilter === p ? styles.filterActive : {}) }}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> New Task
          </button>
        </div>

        {/* ─── Task Grid ─── */}
        {loading ? (
          <div style={styles.center}><span className="spinner" /></div>
        ) : tasks.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>📋</div>
            <p style={{ fontFamily:'var(--font-head)', fontSize:'1.1rem', marginBottom:'8px' }}>No tasks yet</p>
            <p style={{ color:'var(--text2)', fontSize:'0.875rem', marginBottom:'20px' }}>Create your first task to get started</p>
            <button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Create Task</button>
          </div>
        ) : (
          <div style={styles.grid}>
            {tasks.map(task => (
              <TaskCard
                key={task._id}
                task={task}
                onEdit={openEdit}
                onDelete={handleDelete}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <TaskModal task={editTask} onSave={handleSave} onClose={() => setShowModal(false)} />
      )}

      {showNotifs && (
        <NotificationPanel userId={user?._id} onClose={() => setShowNotifs(false)} />
      )}
    </div>
  )
}

const styles = {
  layout:      { maxWidth:'1200px', margin:'0 auto', padding:'24px 20px' },
  stats:       { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))', gap:'16px', marginBottom:'24px' },
  statCard:    { textAlign:'center', padding:'20px' },
  statVal:     { fontFamily:'var(--font-head)', fontSize:'2rem', fontWeight:800, lineHeight:1 },
  statLabel:   { color:'var(--text2)', fontSize:'0.8rem', marginTop:'6px', fontFamily:'var(--font-head)', textTransform:'uppercase', letterSpacing:'0.05em' },
  toolbar:     { display:'flex', alignItems:'center', justifyContent:'space-between', gap:'12px', marginBottom:'24px', flexWrap:'wrap' },
  filters:     { display:'flex', alignItems:'center', gap:'8px', flexWrap:'wrap' },
  filterGroup: { display:'flex', gap:'4px', background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:'4px' },
  filterBtn:   { padding:'6px 12px', fontSize:'0.78rem', background:'transparent', border:'none', color:'var(--text2)', borderRadius:'8px' },
  filterActive:{ background:'var(--accent)', color:'#fff' },
  grid:        { display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(320px, 1fr))', gap:'16px' },
  center:      { display:'flex', justifyContent:'center', padding:'60px' },
  empty:       { textAlign:'center', padding:'80px 20px' },
  emptyIcon:   { fontSize:'3rem', marginBottom:'16px' },
}
