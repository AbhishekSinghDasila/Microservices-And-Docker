import { useState } from 'react'
import { X } from 'lucide-react'

export default function TaskModal({ task, onSave, onClose }) {
  const [form, setForm] = useState({
    title:       task?.title       || '',
    description: task?.description || '',
    priority:    task?.priority    || 'medium',
    status:      task?.status      || 'todo',
    dueDate:     task?.dueDate     ? new Date(task.dueDate).toISOString().slice(0,10) : '',
  })
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form, dueDate: form.dueDate || undefined }
    await onSave(payload)
    setSaving(false)
  }

  return (
    <div style={styles.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card fade-in" style={styles.modal}>
        <div style={styles.header}>
          <h2 style={styles.title}>{task ? 'Edit Task' : 'New Task'}</h2>
          <button className="btn btn-ghost" style={{ padding:'6px 8px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label className="label">Title *</label>
            <input className="input" type="text" placeholder="What needs to be done?"
              value={form.title} onChange={e => setForm(f=>({...f, title:e.target.value}))} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" placeholder="Optional details..." rows={3}
              style={{ resize:'vertical' }}
              value={form.description} onChange={e => setForm(f=>({...f, description:e.target.value}))} />
          </div>
          <div style={styles.row}>
            <div style={{ flex:1 }}>
              <label className="label">Priority</label>
              <select className="input" value={form.priority}
                onChange={e => setForm(f=>({...f, priority:e.target.value}))}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div style={{ flex:1 }}>
              <label className="label">Status</label>
              <select className="input" value={form.status}
                onChange={e => setForm(f=>({...f, status:e.target.value}))}>
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input className="input" type="date"
              value={form.dueDate} onChange={e => setForm(f=>({...f, dueDate:e.target.value}))}
              style={{ colorScheme:'dark' }} />
          </div>
          <div style={styles.btns}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner" /> : (task ? 'Save Changes' : 'Create Task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const styles = {
  overlay: { position:'fixed', inset:0, background:'#00000088', backdropFilter:'blur(4px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:200, padding:'20px' },
  modal:   { width:'100%', maxWidth:'500px' },
  header:  { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'24px' },
  title:   { fontFamily:'var(--font-head)', fontWeight:700, fontSize:'1.2rem' },
  form:    { display:'flex', flexDirection:'column', gap:'20px' },
  row:     { display:'flex', gap:'16px' },
  btns:    { display:'flex', gap:'12px', justifyContent:'flex-end', paddingTop:'8px' },
}
