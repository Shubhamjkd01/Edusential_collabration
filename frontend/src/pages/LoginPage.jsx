import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../utils/api'
import { Shield, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  async function handleLogin(e) {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      const { data } = await api.post('/login', { email, password })
      login(data)
      navigate(data.role === 'professor' ? '/professor' : '/student')
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed')
    } finally { setLoading(false) }
  }

  const fillDemo = (type) => {
    if (type === 'prof') { setEmail('professor@edu.com'); setPassword('prof123') }
    else { setEmail('student1@edu.com'); setPassword('student123') }
  }

  return (
    <div className="min-h-screen flex" style={{background:'linear-gradient(135deg,#0f172a 0%,#1e3a5f 50%,#0f172a 100%)'}}>
      {/* Left branding */}
      <div className="hidden lg:flex flex-col justify-center flex-1 px-16 text-white">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-blue-500 flex items-center justify-center">
            <Shield size={24} className="text-white"/>
          </div>
          <span className="text-2xl font-bold" style={{fontFamily:'Space Grotesk'}}>EduSentinel</span>
        </div>
        <h1 className="text-5xl font-bold mb-6 leading-tight" style={{fontFamily:'Space Grotesk'}}>
          AI-Powered<br/>Academic<br/>Monitoring
        </h1>
        <p className="text-blue-200 text-lg max-w-md leading-relaxed">
          Identify at-risk students early, intervene proactively, and improve academic outcomes across your institution.
        </p>
        <div className="mt-10 space-y-4">
          {[
            ['🎓','Smart Risk Detection','AI flags students before they fall behind'],
            ['📊','Real-time Analytics','Live performance dashboards for every class'],
            ['🤝','Intervention Tracking','Record and track every student support action'],
          ].map(([icon,title,desc])=>(
            <div key={title} className="flex items-start gap-4 bg-white/5 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
              <span className="text-2xl">{icon}</span>
              <div>
                <div className="text-white font-semibold">{title}</div>
                <div className="text-blue-300 text-sm mt-0.5">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-3xl shadow-2xl p-10">
            <div className="flex items-center gap-2 mb-2 lg:hidden">
              <Shield size={20} className="text-blue-500"/>
              <span className="font-bold text-gray-800">EduSentinel</span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-1" style={{fontFamily:'Space Grotesk'}}>Welcome back</h2>
            <p className="text-gray-500 mb-8">Sign in to your dashboard</p>

            {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 mb-6 text-sm">{error}</div>}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com" className="w-full" required/>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input type={showPw?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" className="w-full pr-10" required/>
                  <button type="button" onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPw?<EyeOff size={16}/>:<Eye size={16}/>}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={loading} className="w-full btn-primary py-3 text-center disabled:opacity-60">
                {loading?'Signing in...':'Sign In'}
              </button>
            </form>

            <div className="mt-6">
              <p className="text-xs text-gray-400 text-center mb-3">Quick demo access</p>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={()=>fillDemo('prof')} className="text-sm border border-blue-200 text-blue-600 rounded-xl py-2.5 font-medium hover:bg-blue-50 transition-colors">
                  👨‍🏫 Professor Demo
                </button>
                <button onClick={()=>fillDemo('student')} className="text-sm border border-green-200 text-green-600 rounded-xl py-2.5 font-medium hover:bg-green-50 transition-colors">
                  👨‍🎓 Student Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
