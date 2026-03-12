import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import StatCard from '../components/StatCard'
import RiskBadge from '../components/RiskBadge'
import api from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, BookOpen, Users, AlertTriangle, Upload, Handshake, Bell, ChevronRight, Send, TrendingUp, Award, Clock } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'

const NAV = [
  { id:'overview', label:'Dashboard', icon:LayoutDashboard },
  { id:'classes', label:'Class Overview', icon:BookOpen },
  { id:'monitoring', label:'Student Monitoring', icon:Users },
  { id:'flagged', label:'Flagged Students', icon:AlertTriangle },
  { id:'upload', label:'Upload Data', icon:Upload },
  { id:'intervention', label:'Intervention', icon:Handshake },
  { id:'notifications', label:'Notifications', icon:Bell },
]

const RISK_COLORS = {'Safe':'#22c55e','Medium Risk':'#eab308','High Risk':'#ef4444'}

export default function ProfessorDashboard() {
  const [tab, setTab] = useState('overview')
  const [classes, setClasses] = useState([])
  const [selectedClass, setSelectedClass] = useState(null)
  const [students, setStudents] = useState([])
  const [stats, setStats] = useState(null)
  const [flagged, setFlagged] = useState([])
  const [allStudents, setAllStudents] = useState([])
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [notifMsg, setNotifMsg] = useState('')
  const [actionType, setActionType] = useState('Warning')
  const [actionNotes, setActionNotes] = useState('')
  const [uploadRows, setUploadRows] = useState([])
  const [uploadField, setUploadField] = useState('all')
  const [toast, setToast] = useState('')
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState('All')
  const { user } = useAuth()

  useEffect(() => {
    api.get('/classes').then(r => { setClasses(r.data); if(r.data.length>0) setSelectedClass(r.data[0]) })
    api.get('/professor/all_students').then(r => setAllStudents(r.data))
  }, [])

  useEffect(() => {
    if (!selectedClass) return
    api.get(`/classes/${selectedClass.id}/students`).then(r => setStudents(r.data))
    api.get(`/classes/${selectedClass.id}/stats`).then(r => setStats(r.data))
    api.get(`/classes/${selectedClass.id}/flagged`).then(r => setFlagged(r.data))
  }, [selectedClass])

  const showToast = (msg) => { setToast(msg); setTimeout(()=>setToast(''),3000) }

  const filteredStudents = students.filter(s => {
    const matchSearch = s.name?.toLowerCase().includes(search.toLowerCase())
    const matchRisk = riskFilter==='All' || s.risk_level===riskFilter
    return matchSearch && matchRisk
  })

  const riskData = stats ? [
    {name:'Safe', value:stats.safe_count||0},
    {name:'Medium Risk', value:stats.medium_count||0},
    {name:'High Risk', value:stats.high_count||0},
  ] : []

  const perfData = students.slice(0,10).map(s=>({
    name: s.name?.split(' ')[0],
    Attendance: s.attendance,
    Exam: s.exam_score,
    Assignment: s.assignment_score,
  }))

  const allClassStats = classes.map(c=>({ name: c.name?.split(' ')[0]||c.subject, students: c.student_count||0 }))

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar items={NAV} active={tab} onSelect={setTab}/>
      <main className="ml-64 flex-1 p-8">
        {toast && <div className="fixed top-6 right-6 bg-green-500 text-white px-5 py-3 rounded-2xl shadow-lg z-50 flex items-center gap-2">✓ {toast}</div>}

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900" style={{fontFamily:'Space Grotesk'}}>{NAV.find(n=>n.id===tab)?.label}</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome back, {user?.name}</p>
          </div>
          <select value={selectedClass?.id||''} onChange={e=>setSelectedClass(classes.find(c=>c.id===parseInt(e.target.value)))}
            className="text-sm font-medium bg-white border border-gray-200 rounded-xl px-4 py-2.5 shadow-sm">
            {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        {/* ── OVERVIEW ── */}
        {tab==='overview' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-4 gap-5">
              <StatCard title="Total Students" value={allStudents.length} sub="across all classes" icon={Users} color="blue"/>
              <StatCard title="Avg Attendance" value={`${stats.avg_attendance}%`} sub={selectedClass?.name} icon={BookOpen} color="green"/>
              <StatCard title="High Risk Students" value={stats.high_count||0} sub="need immediate help" icon={AlertTriangle} color="red"/>
              <StatCard title="Total Classes" value={classes.length} sub="you are teaching" icon={Award} color="purple"/>
            </div>

            <div className="grid grid-cols-3 gap-6">
              <div className="col-span-2 card p-6">
                <h3 className="font-bold text-gray-800 mb-4">Performance Overview — {selectedClass?.name}</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={perfData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                    <XAxis dataKey="name" tick={{fontSize:11}}/>
                    <YAxis domain={[0,100]} tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Legend/>
                    <Bar dataKey="Attendance" fill="#3b82f6" radius={[4,4,0,0]}/>
                    <Bar dataKey="Exam" fill="#8b5cf6" radius={[4,4,0,0]}/>
                    <Bar dataKey="Assignment" fill="#10b981" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">Risk Distribution</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={riskData} cx="50%" cy="50%" outerRadius={75} dataKey="value" label={({name,value})=>`${value}`}>
                      {riskData.map((entry,i)=><Cell key={i} fill={RISK_COLORS[entry.name]}/>)}
                    </Pie>
                    <Tooltip/>
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-2">
                  {riskData.map(d=>(
                    <div key={d.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{background:RISK_COLORS[d.name]}}/>
                        <span className="text-gray-600">{d.name}</span>
                      </div>
                      <span className="font-semibold text-gray-800">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">Students per Class</h3>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={allClassStats} layout="vertical">
                    <XAxis type="number" tick={{fontSize:11}}/>
                    <YAxis dataKey="name" type="category" tick={{fontSize:10}} width={80}/>
                    <Tooltip/>
                    <Bar dataKey="students" fill="#3b82f6" radius={[0,4,4,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-4">⚠️ Needs Attention</h3>
                <div className="space-y-2 overflow-y-auto max-h-44">
                  {flagged.slice(0,5).map(s=>(
                    <div key={s.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100"
                      onClick={()=>{ setSelectedStudent(s); setTab('intervention') }}>
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">{s.name?.charAt(0)}</div>
                        <div>
                          <div className="text-xs font-semibold text-gray-800">{s.name}</div>
                          <div className="text-xs text-gray-400 truncate max-w-[150px]">{s.risk_reason}</div>
                        </div>
                      </div>
                      <RiskBadge level={s.risk_level}/>
                    </div>
                  ))}
                  {flagged.length===0 && <p className="text-gray-400 text-sm text-center py-4">🎉 All students on track!</p>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── CLASS OVERVIEW ── */}
        {tab==='classes' && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-5">
              {classes.map(c=>(
                <div key={c.id} className={`card p-6 cursor-pointer transition-all hover:shadow-md ${selectedClass?.id===c.id?'ring-2 ring-blue-500':''}`}
                  onClick={()=>setSelectedClass(c)}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-gray-800">{c.name}</h3>
                      <p className="text-sm text-gray-500 mt-0.5">{c.subject}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{c.semester}</p>
                    </div>
                    <span className="bg-blue-50 text-blue-600 text-xs font-bold px-2.5 py-1 rounded-lg">{c.student_count}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Users size={12}/> {c.student_count} students enrolled
                  </div>
                  {selectedClass?.id===c.id && stats && (
                    <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2 text-center">
                      {[['Att.',stats.avg_attendance+'%'],['Exam',stats.avg_exam+'%'],['Risk',stats.high_count||0]].map(([k,v])=>(
                        <div key={k} className="bg-gray-50 rounded-xl p-2">
                          <div className="text-sm font-bold text-gray-800">{v}</div>
                          <div className="text-xs text-gray-400">{k}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {stats && selectedClass && (
              <div className="card p-6">
                <h3 className="font-bold text-gray-800 mb-5">{selectedClass.name} — Detailed Stats</h3>
                <div className="grid grid-cols-5 gap-4 mb-6">
                  {[
                    ['Total Students', stats.total_students, 'blue'],
                    ['Avg Attendance', `${stats.avg_attendance}%`, 'green'],
                    ['Avg Assignment', `${stats.avg_assignment}%`, 'purple'],
                    ['Avg Exam Score', `${stats.avg_exam}%`, 'yellow'],
                    ['Safe Students', stats.safe_count||0, 'green'],
                  ].map(([label,val,color])=>(
                    <div key={label} className="text-center p-4 bg-gray-50 rounded-2xl">
                      <div className="text-2xl font-bold text-gray-900" style={{fontFamily:'Space Grotesk'}}>{val}</div>
                      <div className="text-xs text-gray-500 mt-1">{label}</div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 mb-3">Performance Distribution</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={perfData.slice(0,8)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
                        <XAxis dataKey="name" tick={{fontSize:10}}/>
                        <YAxis domain={[0,100]} tick={{fontSize:10}}/>
                        <Tooltip/>
                        <Bar dataKey="Exam" fill="#6366f1" radius={[3,3,0,0]}/>
                        <Bar dataKey="Assignment" fill="#10b981" radius={[3,3,0,0]}/>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-gray-600 mb-3">Risk Breakdown</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={riskData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({name,value})=>`${name}: ${value}`} labelLine={false}>
                          {riskData.map((entry,i)=><Cell key={i} fill={RISK_COLORS[entry.name]}/>)}
                        </Pie>
                        <Tooltip/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── STUDENT MONITORING ── */}
        {tab==='monitoring' && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search student name..." className="flex-1 text-sm"/>
              <select value={riskFilter} onChange={e=>setRiskFilter(e.target.value)} className="text-sm">
                <option>All</option>
                <option>Safe</option>
                <option>Medium Risk</option>
                <option>High Risk</option>
              </select>
              <span className="text-sm text-gray-500">{filteredStudents.length} students</span>
            </div>

            <div className="card overflow-hidden">
              <div className="p-5 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-bold text-gray-800">Students — {selectedClass?.name}</h3>
                <span className="text-sm text-gray-400">{selectedClass?.semester}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>{['#','Student','Attendance','Assignment','Exam Score','Risk Level','Reason','Action'].map(h=>(
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStudents.map((s,i)=>(
                      <tr key={s.id} className="table-row">
                        <td className="px-5 py-3 text-sm text-gray-400">{i+1}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold">{s.name?.charAt(0)}</div>
                            <div>
                              <div className="text-sm font-semibold text-gray-800">{s.name}</div>
                              <div className="text-xs text-gray-400">{s.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <div className="progress-bar w-14">
                              <div className="progress-fill" style={{width:`${s.attendance}%`, background:s.attendance>=75?'#22c55e':s.attendance>=60?'#eab308':'#ef4444'}}/>
                            </div>
                            <span className="text-sm font-medium">{s.attendance}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-sm font-medium text-gray-700">{s.assignment_score}%</td>
                        <td className="px-5 py-3 text-sm font-medium text-gray-700">{s.exam_score}%</td>
                        <td className="px-5 py-3"><RiskBadge level={s.risk_level}/></td>
                        <td className="px-5 py-3 text-xs text-gray-500 max-w-[180px] truncate">{s.risk_reason}</td>
                        <td className="px-5 py-3">
                          <button onClick={()=>{ setSelectedStudent(s); setTab('intervention') }}
                            className="text-blue-500 hover:text-blue-700 text-xs font-medium flex items-center gap-1">
                            Action <ChevronRight size={12}/>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── FLAGGED STUDENTS ── */}
        {tab==='flagged' && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              {[['High Risk', flagged.filter(s=>s.risk_level==='High Risk').length, 'red'],
                ['Medium Risk', flagged.filter(s=>s.risk_level==='Medium Risk').length, 'yellow'],
                ['Total Flagged', flagged.length, 'blue']].map(([label,val,color])=>(
                <div key={label} className={`card p-5 border-l-4 ${color==='red'?'border-red-400':color==='yellow'?'border-yellow-400':'border-blue-400'}`}>
                  <div className="text-3xl font-bold text-gray-900" style={{fontFamily:'Space Grotesk'}}>{val}</div>
                  <div className="text-sm text-gray-500 mt-1">{label}</div>
                </div>
              ))}
            </div>

            {['High Risk','Medium Risk'].map(zone=>{
              const list = flagged.filter(s=>s.risk_level===zone)
              if (!list.length) return null
              const borderColor = zone==='High Risk'?'border-red-400':'border-yellow-400'
              const emoji = zone==='High Risk'?'🔴':'🟡'
              const headerBg = zone==='High Risk'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'
              return (
                <div key={zone}>
                  <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold mb-4 ${headerBg}`}>
                    {emoji} {zone} — {list.length} students
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    {list.map(s=>(
                      <div key={s.id} className={`card p-5 border-l-4 ${borderColor}`}>
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${zone==='High Risk'?'bg-red-400':'bg-yellow-400'}`}>{s.name?.charAt(0)}</div>
                            <div>
                              <div className="font-semibold text-gray-800">{s.name}</div>
                              <div className="text-xs text-gray-500 mt-0.5 max-w-[200px]">{s.risk_reason}</div>
                            </div>
                          </div>
                          <RiskBadge level={s.risk_level}/>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {[['Attendance',s.attendance+'%',s.attendance<75?'text-red-500':'text-green-600'],
                            ['Assignment',s.assignment_score+'%',s.assignment_score<55?'text-red-500':'text-green-600'],
                            ['Exam',s.exam_score+'%',s.exam_score<55?'text-red-500':'text-green-600']].map(([k,v,cls])=>(
                            <div key={k} className="text-center bg-white border border-gray-100 rounded-xl p-2.5">
                              <div className={`text-sm font-bold ${cls}`}>{v}</div>
                              <div className="text-xs text-gray-400">{k}</div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 flex gap-2">
                          <button onClick={()=>{ setSelectedStudent(s); setTab('intervention') }} className="flex-1 btn-primary text-xs py-2 text-center">Take Action</button>
                          <button onClick={async()=>{
                            await api.post('/send_notification',{student_id:s.id,message:`You are at ${s.risk_level}. Please meet your professor urgently.`,type:'alert'})
                            showToast(`Alert sent to ${s.name}`)
                          }} className="flex-1 text-xs py-2 bg-red-50 text-red-600 rounded-xl border border-red-200 font-medium hover:bg-red-100 transition-colors">
                            Send Alert
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
            {flagged.length===0 && (
              <div className="card p-12 text-center">
                <div className="text-5xl mb-4">🎉</div>
                <h3 className="font-bold text-gray-700 text-lg">All students are on track!</h3>
              </div>
            )}
          </div>
        )}

        {/* ── UPLOAD DATA ── */}
        {tab==='upload' && (
          <div className="max-w-3xl space-y-5">
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 text-lg mb-1">Upload Student Data</h3>
              <p className="text-gray-500 text-sm mb-5">Update marks and attendance. AI recalculates risk automatically.</p>

              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">Select Class</label>
                  <select className="w-full text-sm" value={selectedClass?.id||''} onChange={e=>setSelectedClass(classes.find(c=>c.id===parseInt(e.target.value)))}>
                    {classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-500 mb-1 block font-semibold">What to Update</label>
                  <select className="w-full text-sm" value={uploadField} onChange={e=>setUploadField(e.target.value)}>
                    <option value="all">All (Attendance + Assignment + Exam)</option>
                    <option value="attendance">Attendance Only</option>
                    <option value="assignment">Assignment Marks Only</option>
                    <option value="exam">Exam Marks Only</option>
                  </select>
                </div>
              </div>

              <button onClick={()=>{
                const rows = students.map(s=>({
                  student_id:s.id, class_id:selectedClass.id,
                  attendance:s.attendance||75, assignment_score:s.assignment_score||70, exam_score:s.exam_score||70
                }))
                setUploadRows(rows)
              }} className="btn-primary text-sm mb-5">Load All Students ({students.length})</button>

              {uploadRows.length>0 && (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {uploadRows.map((row,i)=>{
                    const s = students.find(st=>st.id===row.student_id)
                    return (
                      <div key={i} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">{s?.name?.charAt(0)}</div>
                          <span className="font-semibold text-gray-700 text-sm">{s?.name}</span>
                          <span className="text-xs text-gray-400 ml-auto">{s?.email}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          {(uploadField==='all'||uploadField==='attendance') && (
                            <div>
                              <label className="text-xs text-gray-500 mb-1 block">Attendance (%)</label>
                              <input type="number" min="0" max="100" value={row.attendance}
                                onChange={e=>setUploadRows(rows=>rows.map((r,j)=>j===i?{...r,attendance:parseFloat(e.target.value)||0}:r))}
                                className="w-full text-sm"/>
                            </div>
                          )}
                          {(uploadField==='all'||uploadField==='assignment') && (
                            <div>
                              <label className="text-xs text-gray-500 mb-1 block">Assignment (%)</label>
                              <input type="number" min="0" max="100" value={row.assignment_score}
                                onChange={e=>setUploadRows(rows=>rows.map((r,j)=>j===i?{...r,assignment_score:parseFloat(e.target.value)||0}:r))}
                                className="w-full text-sm"/>
                            </div>
                          )}
                          {(uploadField==='all'||uploadField==='exam') && (
                            <div>
                              <label className="text-xs text-gray-500 mb-1 block">Exam Score (%)</label>
                              <input type="number" min="0" max="100" value={row.exam_score}
                                onChange={e=>setUploadRows(rows=>rows.map((r,j)=>j===i?{...r,exam_score:parseFloat(e.target.value)||0}:r))}
                                className="w-full text-sm"/>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {uploadRows.length>0 && (
                <button onClick={async()=>{
                  await api.post('/upload_data', uploadRows)
                  const r = await api.get(`/classes/${selectedClass.id}/students`)
                  setStudents(r.data)
                  const s = await api.get(`/classes/${selectedClass.id}/stats`)
                  setStats(s.data)
                  const f = await api.get(`/classes/${selectedClass.id}/flagged`)
                  setFlagged(f.data)
                  showToast(`Updated ${uploadRows.length} students! Risk recalculated.`)
                  setUploadRows([])
                }} className="btn-primary w-full text-center mt-4">
                  ✅ Upload & Recalculate Risk ({uploadRows.length} students)
                </button>
              )}
            </div>

            <div className="card p-6 border-2 border-dashed border-gray-200">
              <div className="text-center">
                <Upload size={28} className="text-gray-300 mx-auto mb-2"/>
                <p className="text-gray-400 text-sm font-medium">CSV Bulk Upload</p>
                <p className="text-gray-300 text-xs mt-1">Format: student_id, attendance, assignment_score, exam_score</p>
                <p className="text-xs text-blue-400 mt-2">Coming soon</p>
              </div>
            </div>
          </div>
        )}

        {/* ── INTERVENTION ── */}
        {tab==='intervention' && (
          <div className="grid grid-cols-3 gap-6">
            <div className="col-span-1 card p-4 overflow-y-auto" style={{maxHeight:'80vh'}}>
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">At-Risk Students</h3>
              <div className="space-y-1">
                {flagged.map(s=>(
                  <button key={s.id} onClick={()=>setSelectedStudent(s)}
                    className={`w-full text-left flex items-center gap-3 p-3 rounded-xl transition-colors ${selectedStudent?.id===s.id?'bg-blue-50 border border-blue-200':'hover:bg-gray-50'}`}>
                    <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">{s.name?.charAt(0)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{s.name}</div>
                      <RiskBadge level={s.risk_level}/>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="col-span-2 space-y-5">
              {selectedStudent ? (
                <>
                  <div className="card p-6">
                    <div className="flex items-center gap-4 mb-5">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xl font-bold">{selectedStudent.name?.charAt(0)}</div>
                      <div>
                        <h3 className="font-bold text-gray-800 text-lg">{selectedStudent.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <RiskBadge level={selectedStudent.risk_level}/>
                          <span className="text-xs text-gray-400">{selectedStudent.risk_reason}</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[['Attendance',selectedStudent.attendance+'%',selectedStudent.attendance<75?'text-red-500':'text-green-600'],
                        ['Assignment',selectedStudent.assignment_score+'%',selectedStudent.assignment_score<55?'text-red-500':'text-green-600'],
                        ['Exam',selectedStudent.exam_score+'%',selectedStudent.exam_score<55?'text-red-500':'text-green-600']].map(([k,v,cls])=>(
                        <div key={k} className="bg-gray-50 rounded-xl p-3 text-center">
                          <div className={`text-xl font-bold ${cls}`}>{v}</div>
                          <div className="text-xs text-gray-500">{k}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="card p-6">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><Send size={16}/> Send Notification</h4>
                    <textarea value={notifMsg} onChange={e=>setNotifMsg(e.target.value)}
                      placeholder="Write a message to this student..." className="w-full h-24 resize-none text-sm"/>
                    <div className="flex gap-2 mt-3">
                      {['warning','alert','info'].map(t=>(
                        <button key={t} onClick={async()=>{
                          if(!notifMsg) return
                          await api.post('/send_notification',{student_id:selectedStudent.id,message:notifMsg,type:t})
                          setNotifMsg(''); showToast('Notification sent!')
                        }} className={`text-sm px-4 py-2 rounded-xl font-medium capitalize border transition-colors ${
                          t==='warning'?'bg-yellow-50 text-yellow-700 border-yellow-300 hover:bg-yellow-100':
                          t==='alert'?'bg-red-50 text-red-600 border-red-300 hover:bg-red-100':
                          'bg-blue-50 text-blue-600 border-blue-300 hover:bg-blue-100'}`}>
                          {t==='warning'?'⚠️':t==='alert'?'🚨':'ℹ️'} {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="card p-6">
                    <h4 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><Handshake size={16}/> Record Intervention</h4>
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {['Warning','Assign Mentor','Schedule Meeting','Extra Classes','Parent Meeting','Counseling'].map(a=>(
                        <button key={a} onClick={()=>setActionType(a)}
                          className={`text-xs px-3 py-2.5 rounded-xl border font-medium transition-colors ${actionType===a?'bg-blue-500 text-white border-blue-500':'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                          {a}
                        </button>
                      ))}
                    </div>
                    <textarea value={actionNotes} onChange={e=>setActionNotes(e.target.value)}
                      placeholder="Add notes about this intervention..." className="w-full h-20 resize-none text-sm"/>
                    <button onClick={async()=>{
                      if(!actionNotes) return
                      await api.post('/interventions',{student_id:selectedStudent.id,action_type:actionType,notes:actionNotes})
                      setActionNotes(''); showToast('Intervention recorded!')
                    }} className="btn-primary mt-3 text-sm">Record Action</button>
                  </div>
                </>
              ) : (
                <div className="card p-12 text-center">
                  <Users size={40} className="text-gray-300 mx-auto mb-3"/>
                  <p className="text-gray-400">Select a student from the list</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── NOTIFICATIONS ── */}
        {tab==='notifications' && (
          <div className="max-w-2xl space-y-4">
            <div className="card p-6">
              <h3 className="font-bold text-gray-800 mb-4">Bulk Notifications</h3>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={async()=>{
                  const highRisk = flagged.filter(s=>s.risk_level==='High Risk')
                  for(const s of highRisk) await api.post('/send_notification',{student_id:s.id,message:'URGENT: Your academic performance requires immediate attention. Please visit your professor.',type:'alert'})
                  showToast(`Alerted ${highRisk.length} high-risk students`)
                }} className="btn-danger text-sm py-3">🚨 Alert All High Risk ({flagged.filter(s=>s.risk_level==='High Risk').length})</button>
                <button onClick={async()=>{
                  const medRisk = flagged.filter(s=>s.risk_level==='Medium Risk')
                  for(const s of medRisk) await api.post('/send_notification',{student_id:s.id,message:'Your performance needs improvement. Please focus on attendance and assignments.',type:'warning'})
                  showToast(`Warned ${medRisk.length} medium-risk students`)
                }} className="text-sm py-3 bg-yellow-500 text-white rounded-xl font-semibold hover:bg-yellow-600 transition-colors">⚠️ Warn Medium Risk ({flagged.filter(s=>s.risk_level==='Medium Risk').length})</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
