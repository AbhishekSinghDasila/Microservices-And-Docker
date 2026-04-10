import { useEffect, useState } from 'react'
import { X, Bell, CheckCheck } from 'lucide-react'
import { api } from '../services/api'
import toast from 'react-hot-toast'

export default function NotificationPanel({ userId, onClose }) {
  const [notifs,  setNotifs]  = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) { setLoading(false); return }
    api.getNotifications(userId)
      .then(setNotifs)
      .catch(() => toast.error('Could not load notifications'))
      .finally(() => setLoading(false))
  }, [userId])

  async function markRead(id) {
    try {
      await api.markRead(id)
      setNotifs(n => n.map(x => x._id === id ? { ...x, read: true } : x))
    } catch {}
  }

  const unread = notifs.filter(n => !n.read).length

  return (
    <div style={styles.panel} className="fade-in">
      <div style={styles.header}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          <Bell size={16} color="var(--accent)" />
          <span style={styles.title}>Notifications</span>
          {unread > 0 && <span style={styles.badge}>{unread}</span>}
        </div>
        <button className="btn btn-ghost" style={{ padding:'4px 8px' }} onClick={onClose}>
          <X size={15} />
        </button>
      </div>

      <div style={styles.list}>
        {loading && <div style={styles.center}><span className="spinner" /></div>}
        {!loading && notifs.length === 0 && (
          <div style={styles.empty}>
            <CheckCheck size={28} color="var(--text2)" />
            <p>All caught up!</p>
          </div>
        )}
        {notifs.map(n => (
          <div key={n._id} style={{ ...styles.item, ...(n.read ? {} : styles.unread) }}
            onClick={() => !n.read && markRead(n._id)}>
            <div style={styles.dot(n.read)} />
            <div>
              <div style={styles.itemTitle}>{n.title}</div>
              <div style={styles.itemMsg}>{n.message}</div>
              <div style={styles.itemTime}>{new Date(n.createdAt).toLocaleString()}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const styles = {
  panel:     { position:'fixed', top:'68px', right:'20px', width:'340px', maxHeight:'500px', background:'var(--surface)', border:'1px solid var(--border)', borderRadius:'var(--radius)', zIndex:150, display:'flex', flexDirection:'column', boxShadow:'0 8px 32px #00000060' },
  header:    { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px', borderBottom:'1px solid var(--border)' },
  title:     { fontFamily:'var(--font-head)', fontWeight:700, fontSize:'0.95rem' },
  badge:     { background:'var(--accent)', color:'#fff', fontSize:'0.7rem', fontWeight:700, padding:'2px 7px', borderRadius:'999px' },
  list:      { overflowY:'auto', flex:1 },
  center:    { display:'flex', justifyContent:'center', padding:'32px' },
  empty:     { display:'flex', flexDirection:'column', alignItems:'center', gap:'8px', padding:'40px', color:'var(--text2)', fontSize:'0.875rem' },
  item:      { display:'flex', gap:'12px', padding:'14px 16px', cursor:'pointer', borderBottom:'1px solid var(--border)', transition:'background 0.15s' },
  unread:    { background:'var(--accent)08' },
  dot:       (read) => ({ width:'8px', height:'8px', borderRadius:'50%', background: read ? 'var(--border)' : 'var(--accent)', flexShrink:0, marginTop:'5px' }),
  itemTitle: { fontFamily:'var(--font-head)', fontWeight:600, fontSize:'0.85rem', marginBottom:'2px' },
  itemMsg:   { color:'var(--text2)', fontSize:'0.8rem', marginBottom:'4px' },
  itemTime:  { color:'var(--text2)', fontSize:'0.72rem' },
}
