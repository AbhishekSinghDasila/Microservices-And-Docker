import { Bell, LogOut, User } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function Navbar({ onNotifClick }) {
  const { user, logout } = useAuth()
  return (
    <nav style={styles.nav}>
      <div style={styles.inner}>
        <div style={styles.logo}>TaskFlow</div>
        <div style={styles.right}>
          <span style={styles.welcome}>Hey, {user?.name?.split(' ')[0]} 👋</span>
          <button className="btn btn-ghost" style={styles.iconBtn} onClick={onNotifClick} title="Notifications">
            <Bell size={18} />
          </button>
          <button className="btn btn-ghost" style={styles.iconBtn} onClick={logout} title="Sign out">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </nav>
  )
}

const styles = {
  nav:     { background:'var(--surface)', borderBottom:'1px solid var(--border)', position:'sticky', top:0, zIndex:100 },
  inner:   { maxWidth:'1200px', margin:'0 auto', padding:'0 20px', height:'60px', display:'flex', alignItems:'center', justifyContent:'space-between' },
  logo:    { fontFamily:'var(--font-head)', fontWeight:800, fontSize:'1.2rem', color:'var(--accent)', letterSpacing:'-0.02em' },
  right:   { display:'flex', alignItems:'center', gap:'8px' },
  welcome: { color:'var(--text2)', fontSize:'0.875rem', marginRight:'8px' },
  iconBtn: { padding:'8px', border:'1px solid var(--border)' },
}
