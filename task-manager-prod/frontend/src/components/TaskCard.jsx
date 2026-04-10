import { Pencil, Trash2, ChevronDown } from 'lucide-react'

const STATUS_COLORS   = { 'todo':'var(--text2)', 'in-progress':'var(--warning)', 'done':'var(--success)' }
const PRIORITY_COLORS = { high:'var(--danger)', medium:'var(--warning)', low:'var(--success)' }
const STATUS_NEXT     = { 'todo':'in-progress', 'in-progress':'done', 'done':'todo' }

export default function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const date = task.dueDate ? new Date(task.dueDate).toLocaleDateString('en-IN', { day:'numeric', month:'short' }) : null
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done'

  return (
    <div className="card fade-in" style={styles.card}>
      {/* Priority stripe */}
      <div style={{ ...styles.stripe, background: PRIORITY_COLORS[task.priority] }} />

      <div style={styles.header}>
        <button style={{ ...styles.status, color: STATUS_COLORS[task.status] }}
          onClick={() => onStatusChange(task._id, STATUS_NEXT[task.status])}
          title="Click to advance status">
          {task.status === 'todo' ? '○' : task.status === 'in-progress' ? '◑' : '●'}
          &nbsp;{task.status === 'in-progress' ? 'In Progress' : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
        </button>
        <div style={styles.actions}>
          <button className="btn btn-ghost" style={styles.iconBtn} onClick={() => onEdit(task)}>
            <Pencil size={13} />
          </button>
          <button className="btn btn-danger" style={styles.iconBtn} onClick={() => onDelete(task._id)}>
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <h3 style={styles.title}>{task.title}</h3>
      {task.description && <p style={styles.desc}>{task.description}</p>}

      <div style={styles.footer}>
        <span style={{ ...styles.badge, background: PRIORITY_COLORS[task.priority] + '22', color: PRIORITY_COLORS[task.priority] }}>
          {task.priority}
        </span>
        {date && (
          <span style={{ ...styles.date, color: overdue ? 'var(--danger)' : 'var(--text2)' }}>
            {overdue ? '⚠ ' : ''}{date}
          </span>
        )}
      </div>
    </div>
  )
}

const styles = {
  card:    { position:'relative', overflow:'hidden', paddingTop:'28px', transition:'transform 0.15s', cursor:'default' },
  stripe:  { position:'absolute', top:0, left:0, right:0, height:'3px' },
  header:  { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'12px' },
  status:  { background:'none', border:'none', fontSize:'0.78rem', fontFamily:'var(--font-head)', fontWeight:600, letterSpacing:'0.03em', cursor:'pointer', padding:0 },
  actions: { display:'flex', gap:'4px' },
  iconBtn: { padding:'5px 7px', fontSize:'0.75rem' },
  title:   { fontFamily:'var(--font-head)', fontWeight:700, fontSize:'1rem', marginBottom:'8px', lineHeight:1.3 },
  desc:    { color:'var(--text2)', fontSize:'0.85rem', lineHeight:1.5, marginBottom:'16px', display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden' },
  footer:  { display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:'auto' },
  badge:   { fontSize:'0.72rem', fontFamily:'var(--font-head)', fontWeight:700, letterSpacing:'0.06em', textTransform:'uppercase', padding:'3px 10px', borderRadius:'999px' },
  date:    { fontSize:'0.78rem' },
}
