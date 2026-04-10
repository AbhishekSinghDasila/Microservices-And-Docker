import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { LogIn } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const [form, setForm]       = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await api.login(form)
      login(data.token, data.user)
      toast.success(`Welcome back, ${data.user.name}!`)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.page}>
      <div style={styles.glow} />
      <div className="card fade-in" style={styles.box}>
        <div style={styles.logo}>TaskFlow</div>
        <h1 style={styles.title}>Sign in</h1>
        <p style={styles.sub}>Welcome back. Let's get things done.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className="label">Password</label>
            <input
              className="input"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
            />
          </div>
          <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : <><LogIn size={16}/> Sign in</>}
          </button>
        </form>

        <p style={styles.footer}>
          No account? <Link to="/register" style={{ color:'var(--accent)' }}>Register</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page:  { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', position:'relative' },
  glow:  { position:'fixed', top:'-20%', left:'30%', width:'500px', height:'500px', background:'radial-gradient(circle, #7c6af720 0%, transparent 70%)', pointerEvents:'none' },
  box:   { width:'100%', maxWidth:'420px', position:'relative', zIndex:1 },
  logo:  { fontFamily:'var(--font-head)', fontWeight:800, fontSize:'1.4rem', color:'var(--accent)', marginBottom:'24px', letterSpacing:'-0.02em' },
  title: { fontFamily:'var(--font-head)', fontSize:'1.8rem', fontWeight:700, marginBottom:'8px' },
  sub:   { color:'var(--text2)', fontSize:'0.9rem', marginBottom:'32px' },
  form:  { display:'flex', flexDirection:'column', gap:'20px', marginBottom:'24px' },
  footer:{ textAlign:'center', color:'var(--text2)', fontSize:'0.875rem' },
}
