import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '../services/api'
import { useAuth } from '../hooks/useAuth'
import { UserPlus } from 'lucide-react'

export default function Register() {
  const { login } = useAuth()
  const [form, setForm]       = useState({ name:'', email:'', password:'' })
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    setLoading(true)
    try {
      const data = await api.register(form)
      login(data.token, data.user)
      toast.success(`Account created! Welcome, ${data.user.name}!`)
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
        <h1 style={styles.title}>Create account</h1>
        <p style={styles.sub}>Start managing tasks like a pro.</p>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div>
            <label className="label">Full Name</label>
            <input className="input" type="text" placeholder="Jane Doe"
              value={form.name} onChange={e => setForm(f=>({...f, name:e.target.value}))} required />
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="you@example.com"
              value={form.email} onChange={e => setForm(f=>({...f, email:e.target.value}))} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="min 6 characters"
              value={form.password} onChange={e => setForm(f=>({...f, password:e.target.value}))} required />
          </div>
          <button className="btn btn-primary" style={{ width:'100%', justifyContent:'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : <><UserPlus size={16}/> Create Account</>}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account? <Link to="/login" style={{ color:'var(--accent)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}

const styles = {
  page:  { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'20px', position:'relative' },
  glow:  { position:'fixed', top:'-20%', right:'20%', width:'500px', height:'500px', background:'radial-gradient(circle, #4fd1c520 0%, transparent 70%)', pointerEvents:'none' },
  box:   { width:'100%', maxWidth:'420px', position:'relative', zIndex:1 },
  logo:  { fontFamily:'var(--font-head)', fontWeight:800, fontSize:'1.4rem', color:'var(--accent)', marginBottom:'24px', letterSpacing:'-0.02em' },
  title: { fontFamily:'var(--font-head)', fontSize:'1.8rem', fontWeight:700, marginBottom:'8px' },
  sub:   { color:'var(--text2)', fontSize:'0.9rem', marginBottom:'32px' },
  form:  { display:'flex', flexDirection:'column', gap:'20px', marginBottom:'24px' },
  footer:{ textAlign:'center', color:'var(--text2)', fontSize:'0.875rem' },
}
