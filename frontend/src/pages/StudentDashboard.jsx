import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import RiskBadge from '../components/RiskBadge'
import StatCard from '../components/StatCard'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, CalendarDays, Zap, Briefcase, Bell, Plus, TrendingUp, CheckSquare, Trash2, Target, BookOpen, Code, Globe, Brain, Trophy } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'

const NAV = [
  { id:'overview', label:'Overview', icon:LayoutDashboard },
  { id:'attendance', label:'Attendance', icon:CalendarDays },
  { id:'engagement', label:'Engagement', icon:Zap },
  { id:'career', label:'Career Insights', icon:Briefcase },
  { id:'notifications', label:'Notifications', icon:Bell },
]

const CATEGORIES = [
  { label:'DSA', icon:'🧮', color:'#6366f1', activities:['LeetCode','Competitive Programming','HackerRank','Codeforces'] },
  { label:'AI/ML', icon:'🤖', color:'#8b5cf6', activities:['Machine Learning','Deep Learning','NLP','Computer Vision'] },
  { label:'Web Dev', icon:'🌐', color:'#3b82f6', activities:['React Development','Node.js','HTML/CSS','Next.js'] },
  { label:'Architecture', icon:'🏗️', color:'#10b981', activities:['System Design','Database Design','Cloud Computing','DevOps'] },
  { label:'Academic', icon:'📚', color:'#f59e0b', activities:['Research Paper','Lab Work','Group Study','Revision'] },
  { label:'Misc', icon:'⭐', color:'#ec4899', activities:['Hackathon','Open Source','Certification','Workshop'] },
]

const DIFF_COLORS = { Easy:'#22c55e', Medium:'#eab308', Hard:'#ef4444' }
const CATEGORY_COLORS = { DSA:'#6366f1','AI/ML':'#8b5cf6','Web Dev':'#3b82f6',Architecture:'#10b981',Academic:'#f59e0b',Misc:'#ec4899' }

const SUBJECTS = ['Physics','Mathematics','Advanced English','Principles of Economics','CS50 - Intro to CS','Data Structures','Machine Learning','Web Technologies']

export default function StudentDashboard() {
  const [tab, setTab] = useState('overview')
  const [performance, setPerformance] = useState([])
  const [engagementLogs, setEngagementLogs] = useState([])
  const [insights, setInsights] = useState(null)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [newLog, setNewLog] = useState({ activity:'', category:'DSA', hours:'', tasks_completed:'', difficulty:'Medium', notes:'' })
  const [selectedCat, setSelectedCat] = useState(null)
  const [toast, setToast] = useState('')
  const { user } = useAuth()

  useEffect(() => {
    api.get('/student/performance').then(r => setPerformance(r.data))
    api.get('/student/engagement').then(r => setEngagementLogs(r.data))
    api.get('/notifications').then(r => setNotifications(r.data))
  }, [])

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(''),3000) }

  const avgAttendance = performance.length ? (performance.reduce((a,b)=>a+b.attendance,0)/performance.length).toFixed(1) : 0
  const avgExam = performance.length ? (performance.reduce((a,b)=>a+b.exam_score,0)/performance.length).toFixed(1) : 0
  const avgAssign = performance.length ? (performance.reduce((a,b)=>a+b.assignment_score,0)/performance.length).toFixed(1) : 0
  const overallRisk = performance.find(p=>p.risk_level==='High Risk')?'High Risk':performance.find(p=>p.risk_level==='Medium Risk')?'Medium Risk':'Safe'

  const perfChart = performance.map(p=>({
    name: p.class_name?.split(' ')[0]||'Subject',
    Exam: p.exam_score,
    Assignment: p.assignment_score,
    Attendance: p.attendance
  }))

  // Engagement analytics
  const totalHours = engagementLogs.reduce((a,l)=>a+l.hours,0)
  const totalTasks = engagementLogs.reduce((a,l)=>a+l.tasks_completed,0)

  const byCategory = CATEGORIES.map(cat => ({
    name: cat.label,
    hours: parseFloat(engagementLogs.filter(l=>l.category===cat.label).reduce((a,l)=>a+l.hours,0).toFixed(1)),
    tasks: engagementLogs.filter(l=>l.category===cat.label).reduce((a,l)=>a+l.tasks_completed,0),
    color: cat.color
  })).filter(c=>c.hours>0)

  const byDifficulty = ['Easy','Medium','Hard'].map(d=>({
    name: d,
    value: engagementLogs.filter(l=>l.difficulty===d).length,
    color: DIFF_COLORS[d]
  })).filter(d=>d.value>0)

  const weeklyData = Array.from({length:14},(_,i)=>{
    const d = new Date(); d.setDate(d.getDate()-(13-i))
    const day = d.toISOString().split('T')[0]
    const logs = engagementLogs.filter(l=>l.date===day)
    return {
      day: d.toLocaleDateString('en',{month:'short',day:'numeric'}),
      hours: parseFloat(logs.reduce((a,l)=>a+l.hours,0).toFixed(1)),
      tasks: logs.reduce((a,l)=>a+l.tasks_completed,0)
    }
  })

  const activityOptions = selectedCat
    ? CATEGORIES.find(c=>c.label===selectedCat)?.activities || []
    : CATEGORIES.flatMap(c=>c.activities)

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar items={NAV} active={tab} onSelect={setTab}/>
      <main className="ml-64 flex-1 p-8">
        {toast && <div className="fixed top-6 right-6 bg-green-500 text-white px-5 py-3 rounded-2xl shadow-lg z-50">✓ {toast}</div>}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900" style={{fontFamily:'Space Grotesk'}}>{NAV.find(n=>n.id===tab)?.label}</h1>
            <p className="text-gray-500 text-sm mt-1">Hello, {user?.name} 👋</p>
          </div>
          <RiskBadge level={overallRisk}/>
        </div>

        {/* ── OVERVIEW ── */}
        {tab==='overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-4 gap-5">
              <StatCard title="Avg Attendance" value={`${avgAttendance}%`} icon={CalendarDays} color={avgAttendance>=75?'green':'red'}/>
              <StatCard title="Avg Exam Score" value={`${avgExam}%`} icon={TrendingUp} color="blue"/>
              <StatCard title="Avg Assignment" value={`${avgAssign}%`} icon={CheckSquare} color="purple"/>
              <StatCard title="Subjects Enrolled" value={performance.length} icon={BookOpen} color="yellow"/>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">Performance by Subject</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={perfChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="name" tick={{fontSize:10}}/>
                    <YAxis domain={[0,100]} tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Legend/>
                    <Bar dataKey="Exam" fill="#6366f1" radius={[4,4,0,0]}/>
                    <Bar dataKey="Assignment" fill="#10b981" radius={[4,4,0,0]}/>
                    <Bar dataKey="Attendance" fill="#3b82f6" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">Subject-wise Risk Status</h3>
                <div className="space-y-2 overflow-y-auto max-h-52">
                  {performance.map(p=>(
                    <div key={p.class_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div className="flex-1 min-w-0 mr-3">
                        <div className="text-sm font-semibold text-gray-800 truncate">{p.class_name}</div>
                        <div className="flex gap-3 mt-1 text-xs text-gray-500">
                          <span>Att: <b className={p.attendance<75?'text-red-500':'text-green-600'}>{p.attendance}%</b></span>
                          <span>Exam: <b>{p.exam_score}%</b></span>
                          <span>Assign: <b>{p.assignment_score}%</b></span>
                        </div>
                      </div>
                      <RiskBadge level={p.risk_level}/>
                    </div>
                  ))}
                  {performance.length===0 && <p className="text-gray-400 text-sm text-center py-6">No subjects enrolled yet</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── ATTENDANCE ── */}
        {tab==='attendance' && (
          <div className="space-y-6">
            <div className="card p-6">
              <div className="flex items-end gap-4 mb-6">
                <div className="text-6xl font-bold" style={{fontFamily:'Space Grotesk',color:avgAttendance>=75?'#22c55e':'#ef4444'}}>{avgAttendance}%</div>
                <div className="pb-2">
                  <div className={`text-base font-semibold ${avgAttendance>=75?'text-green-600':'text-red-500'}`}>
                    {avgAttendance>=75 ? `✅ ${(avgAttendance-75).toFixed(1)}% above minimum` : `⚠️ Need ${(75-avgAttendance).toFixed(1)}% more to reach 75%`}
                  </div>
                  <div className="text-sm text-gray-400 mt-0.5">Overall attendance across all subjects</div>
                </div>
              </div>
              <div className="progress-bar h-4 mb-1">
                <div className="progress-fill h-4" style={{width:`${avgAttendance}%`,background:avgAttendance>=75?'linear-gradient(90deg,#22c55e,#16a34a)':'linear-gradient(90deg,#ef4444,#dc2626)'}}/>
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>0%</span><span className="text-yellow-600 font-semibold">75% Required</span><span>100%</span>
              </div>
            </div>

            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-5">Subject-wise Attendance</h3>
              <div className="space-y-5">
                {SUBJECTS.map((subject,idx)=>{
                  const p = performance.find(p=>p.class_name===subject)
                  const pct = p?.attendance || 0
                  const margin = (pct-75).toFixed(1)
                  const hasData = !!p
                  return (
                    <div key={idx} className={`p-4 rounded-2xl border ${!hasData?'opacity-40 bg-gray-50 border-gray-100':pct<75?'bg-red-50 border-red-100':'bg-white border-gray-100'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-800">{subject}</span>
                          {!hasData && <span className="text-xs text-gray-400">(not enrolled)</span>}
                        </div>
                        {hasData && (
                          <div className="flex items-center gap-3">
                            <span className={`text-xs font-medium ${pct>=75?'text-green-600':'text-red-500'}`}>
                              {pct>=75 ? `✓ +${margin}%` : `⚠ ${margin}%`}
                            </span>
                            <span className={`text-sm font-bold ${pct>=75?'text-green-600':'text-red-500'}`}>{pct}%</span>
                          </div>
                        )}
                      </div>
                      {hasData && (
                        <>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{width:`${pct}%`,background:pct>=75?'linear-gradient(90deg,#22c55e,#16a34a)':'linear-gradient(90deg,#ef4444,#dc2626)'}}/>
                          </div>
                          <div className="flex justify-between text-xs text-gray-300 mt-1">
                            <span>0%</span>
                            <span className="text-yellow-500">75%</span>
                            <span>100%</span>
                          </div>
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── ENGAGEMENT ── */}
        {tab==='engagement' && (
          <div className="space-y-6">
            {/* Stats row */}
            <div className="grid grid-cols-4 gap-4">
              <StatCard title="Total Hours" value={totalHours.toFixed(1)+'h'} icon={Zap} color="purple"/>
              <StatCard title="Tasks Completed" value={totalTasks} icon={CheckSquare} color="green"/>
              <StatCard title="Activities Logged" value={engagementLogs.length} icon={Target} color="blue"/>
              <StatCard title="Active Days" value={new Set(engagementLogs.map(l=>l.date)).size} icon={CalendarDays} color="yellow"/>
            </div>

            {/* Log form */}
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">📝 Log Learning Activity</h3>
              {/* Category picker */}
              <div className="flex gap-2 flex-wrap mb-4">
                {CATEGORIES.map(cat=>(
                  <button key={cat.label} onClick={()=>{ setSelectedCat(cat.label); setNewLog(l=>({...l,category:cat.label,activity:''})) }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${newLog.category===cat.label?'text-white border-transparent':'border-gray-200 text-gray-600 hover:border-gray-300'}`}
                    style={newLog.category===cat.label?{background:cat.color}:{}}>
                    {cat.icon} {cat.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">Activity</label>
                  <select value={newLog.activity} onChange={e=>setNewLog({...newLog,activity:e.target.value})} className="w-full text-sm">
                    <option value="">Select activity...</option>
                    {activityOptions.map(a=><option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">Difficulty</label>
                  <select value={newLog.difficulty} onChange={e=>setNewLog({...newLog,difficulty:e.target.value})} className="w-full text-sm">
                    <option>Easy</option><option>Medium</option><option>Hard</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">Hours Spent</label>
                  <input type="number" min="0.5" step="0.5" value={newLog.hours} onChange={e=>setNewLog({...newLog,hours:e.target.value})} placeholder="e.g. 2.5" className="w-full text-sm"/>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">Tasks / Problems Solved</label>
                  <input type="number" min="0" value={newLog.tasks_completed} onChange={e=>setNewLog({...newLog,tasks_completed:e.target.value})} placeholder="e.g. 5" className="w-full text-sm"/>
                </div>
              </div>
              <div className="mb-4">
                <label className="text-xs text-gray-500 mb-1 block font-semibold">Notes (optional)</label>
                <input type="text" value={newLog.notes} onChange={e=>setNewLog({...newLog,notes:e.target.value})} placeholder="What did you learn today?" className="w-full text-sm"/>
              </div>
              <button onClick={async()=>{
                if(!newLog.activity||!newLog.hours) return
                await api.post('/student/engagement',{
                  activity:newLog.activity, category:newLog.category,
                  hours:parseFloat(newLog.hours), tasks_completed:parseInt(newLog.tasks_completed)||0,
                  difficulty:newLog.difficulty, notes:newLog.notes
                })
                const r = await api.get('/student/engagement')
                setEngagementLogs(r.data)
                setNewLog({activity:'',category:'DSA',hours:'',tasks_completed:'',difficulty:'Medium',notes:''})
                showToast('Activity logged!')
              }} className="btn-primary flex items-center gap-2 text-sm">
                <Plus size={16}/> Log Activity
              </button>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">📅 14-Day Learning Hours</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <LineChart data={weeklyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="day" tick={{fontSize:9}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Line type="monotone" dataKey="hours" stroke="#6366f1" strokeWidth={2.5} dot={{fill:'#6366f1',r:3}}/>
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">📊 Hours by Category</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={byCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="name" tick={{fontSize:10}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Bar dataKey="hours" radius={[4,4,0,0]}>
                      {byCategory.map((entry,i)=><Cell key={i} fill={entry.color}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">🎯 Difficulty Breakdown</h3>
                {byDifficulty.length>0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <PieChart>
                      <Pie data={byDifficulty} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({name,value})=>`${name}: ${value}`}>
                        {byDifficulty.map((entry,i)=><Cell key={i} fill={entry.color}/>)}
                      </Pie>
                      <Tooltip/>
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-gray-400 text-sm text-center py-12">Log activities to see breakdown</p>}
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-3">📋 Recent Logs</h3>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {engagementLogs.slice(0,8).map(l=>(
                    <div key={l.id} className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl group">
                      <div className="flex items-center gap-2">
                        <span className="text-base">{CATEGORIES.find(c=>c.label===l.category)?.icon||'📌'}</span>
                        <div>
                          <div className="text-xs font-semibold text-gray-800">{l.activity}</div>
                          <div className="text-xs text-gray-400">{l.date} · {l.difficulty}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <div className="text-xs font-bold text-gray-700">{l.hours}h</div>
                          <div className="text-xs text-gray-400">{l.tasks_completed} tasks</div>
                        </div>
                        <button onClick={async()=>{
                          await api.delete(`/student/engagement/${l.id}`)
                          const r = await api.get('/student/engagement')
                          setEngagementLogs(r.data)
                        }} className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 ml-1">
                          <Trash2 size={13}/>
                        </button>
                      </div>
                    </div>
                  ))}
                  {engagementLogs.length===0 && <p className="text-gray-400 text-sm text-center py-6">No activities yet. Start logging!</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── CAREER INSIGHTS ── */}
        {tab==='career' && (
          <div className="space-y-6">
            <button onClick={async()=>{
              setInsightsLoading(true)
              const r = await api.get('/student/career_insights')
              setInsights(r.data)
              setInsightsLoading(false)
            }} className="btn-primary flex items-center gap-2">
              {insightsLoading ? '⏳ Analyzing...' : '🤖 Generate AI Insights'}
            </button>

            {insights && (
              <>
                {/* Section 1: College Academic Performance */}
                <div className="card p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 bg-blue-100 rounded-2xl flex items-center justify-center text-xl">🎓</div>
                    <div>
                      <h3 className="font-bold text-gray-800 text-lg">College Academic Performance</h3>
                      <p className="text-gray-400 text-sm">AI analysis based on your marks, attendance & assignments</p>
                    </div>
                  </div>

                  {insights.academic?.length>0 && (
                    <div className="mb-4">
                      {insights.academic.map((insight,i)=>(
                        <div key={i} className="flex items-start gap-3 p-4 bg-blue-50 rounded-xl mb-2 border border-blue-100">
                          <span className="text-blue-500 text-lg mt-0.5">💡</span>
                          <p className="text-sm text-blue-900">{insight}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <h4 className="font-semibold text-gray-700 mb-3 text-sm">Subject-wise Suggestions</h4>
                  {insights.subject_tips?.length>0 ? (
                    <div className="space-y-2">
                      {insights.subject_tips.map((tip,i)=>(
                        <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                          <span className="text-gray-400 text-sm mt-0.5">→</span>
                          <p className="text-sm text-gray-700">{tip}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-green-50 rounded-xl border border-green-100">
                      <p className="text-sm text-green-700 font-medium">✅ All subjects are performing well! Keep up the great work.</p>
                    </div>
                  )}

                  {/* Subject score cards */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {performance.map(p=>(
                      <div key={p.class_id} className={`p-4 rounded-xl border ${p.risk_level==='High Risk'?'bg-red-50 border-red-200':p.risk_level==='Medium Risk'?'bg-yellow-50 border-yellow-200':'bg-green-50 border-green-200'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-semibold text-gray-800 truncate max-w-[160px]">{p.class_name}</span>
                          <RiskBadge level={p.risk_level}/>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-center">
                          {[['Att.',p.attendance+'%'],['Exam',p.exam_score+'%'],['Assign',p.assignment_score+'%']].map(([k,v])=>(
                            <div key={k}>
                              <div className="text-xs font-bold text-gray-700">{v}</div>
                              <div className="text-xs text-gray-400">{k}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 2: Extra-curricular / Career */}
                <div className="card p-6">
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 bg-green-100 rounded-2xl flex items-center justify-center text-xl">🚀</div>
                    <div>
                      <h3 className="font-bold text-gray-800 text-lg">Extra-Curricular & Career Path</h3>
                      <p className="text-gray-400 text-sm">Based on your skill development & learning activities</p>
                    </div>
                  </div>

                  {insights.career?.length>0 ? (
                    <div className="space-y-3">
                      {insights.career.map((insight,i)=>(
                        <div key={i} className="flex items-start gap-3 p-4 bg-green-50 rounded-xl border border-green-100">
                          <span className="text-green-500 text-lg">🎯</span>
                          <p className="text-sm text-green-900">{insight}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 rounded-xl text-center">
                      <p className="text-gray-500 text-sm">Log more engagement activities to unlock career recommendations!</p>
                    </div>
                  )}

                  {/* Skill strength chart */}
                  {byCategory.length>0 && (
                    <div className="mt-5">
                      <h4 className="font-semibold text-gray-700 mb-3 text-sm">Your Skill Profile</h4>
                      <div className="grid grid-cols-3 gap-3">
                        {byCategory.map(cat=>(
                          <div key={cat.name} className="text-center p-3 rounded-xl border border-gray-100 bg-gray-50">
                            <div className="text-xl mb-1">{CATEGORIES.find(c=>c.label===cat.name)?.icon}</div>
                            <div className="text-sm font-bold text-gray-800">{cat.hours}h</div>
                            <div className="text-xs text-gray-500">{cat.name}</div>
                            <div className="mt-1.5 progress-bar h-1.5">
                              <div className="progress-fill h-1.5" style={{width:`${Math.min((cat.hours/20)*100,100)}%`,background:cat.color}}/>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {!insights && (
              <div className="card p-14 text-center">
                <div className="text-6xl mb-4">🤖</div>
                <h3 className="font-bold text-gray-700 text-lg">AI Career Insights</h3>
                <p className="text-gray-400 mt-2 text-sm max-w-md mx-auto">Click the button above to get personalized insights split into <b>College Academic Performance</b> and <b>Career Path Recommendations</b> based on your activities.</p>
              </div>
            )}
          </div>
        )}

        {/* ── NOTIFICATIONS ── */}
        {tab==='notifications' && (
          <div className="max-w-2xl space-y-3">
            {notifications.length===0 && (
              <div className="card p-12 text-center">
                <Bell size={36} className="text-gray-300 mx-auto mb-3"/>
                <p className="text-gray-400">No notifications yet</p>
              </div>
            )}
            {notifications.map(n=>(
              <div key={n.id} className={`card p-5 border-l-4 ${n.type==='warning'?'border-yellow-400':n.type==='alert'?'border-red-400':'border-blue-400'}`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-semibold text-gray-800">{n.from_name}</div>
                    <p className="text-sm text-gray-600 mt-1">{n.message}</p>
                    <div className="text-xs text-gray-400 mt-2">{new Date(n.created_at).toLocaleString()}</div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium capitalize ${n.type==='warning'?'bg-yellow-100 text-yellow-700':n.type==='alert'?'bg-red-100 text-red-700':'bg-blue-100 text-blue-700'}`}>{n.type}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
