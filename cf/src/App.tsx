import { useEffect, useState, FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { LayoutDashboard, CalendarDays, CheckSquare, UserCheck, GraduationCap, NotebookPen, Timer, Settings, BookOpen, Pencil, Trash2, Plus, Moon } from 'lucide-react'
import './style.css'

type Item = Record<string, string>
type Kind = 'classes' | 'tasks' | 'exams' | 'attendance' | 'grades' | 'notes'
type DB = Record<Kind, Item[]> & { name: string; min: number; dark: boolean; focus: Record<string, number> }
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA') }
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const today = () => DAYS[(new Date().getDay() + 6) % 7]
const GP: Record<string, number> = { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, D: 1, F: 0 }
const rows = (keys: string, ...r: string[]) => r.map((line, i) => ({ id: 's' + i + keys, ...Object.fromEntries(line.split('|').map((v, j) => [keys.split(' ')[j], v])) }) as Item)
const seed = (): DB => ({
  name: 'Student', min: 75, dark: false,
  focus: Object.fromEntries([50,75,25,100,50,0,25].map((m, i) => [day(i - 6), m])),
  classes: rows('subject teacher room day start end color', `Data Structures|Dr. Khan|B-204|${today()}|09:00|10:30|#5b5bd6`, `Linear Algebra|Ms. Ali|A-101|${today()}|11:00|12:00|#0d9488`, 'Databases|Mr. Raza|Lab 3|Thursday|14:00|15:30|#d97706'),
  tasks: rows('title subject due priority status', `Binary tree lab|Data Structures|${day(2)}|High|Pending`, `Problem set 4|Linear Algebra|${day(5)}|Medium|Pending`, `ER diagram|Databases|${day(-1)}|Low|Pending`),
  exams: rows('subject date room', `Linear Algebra|${day(9)}|Hall 2`, `Databases|${day(16)}|Lab 3`),
  attendance: rows('subject total attended', 'Data Structures|24|22', 'Linear Algebra|20|14', 'Databases|18|15'),
  grades: rows('subject semester credits grade', 'Programming|1|4|A', 'Calculus|1|3|B+', 'Discrete Math|2|3|A-', 'OOP|2|4|B'),
  notes: rows('title subject body', 'Tree traversals|Data Structures|Inorder, preorder, postorder.'),
})
const load = (): DB => { try { return { ...seed(), ...JSON.parse(localStorage.getItem('campusflow') || '{}') } } catch { return seed() } }

type Field = [key: string, label: string, type?: string, options?: string[]]
const F: Record<Kind, Field[]> = {
  classes: [['subject','Subject'],['teacher','Teacher'],['room','Room'],['day','Day','select',DAYS],['start','Start time','time'],['end','End time','time'],['color','Color','color']],
  tasks: [['title','Title'],['subject','Subject'],['due','Due date','date'],['priority','Priority','select',['Low','Medium','High']],['status','Status','select',['Pending','Completed']]],
  exams: [['subject','Subject'],['date','Date','date'],['room','Room']],
  attendance: [['subject','Subject'],['total','Total classes','number'],['attended','Attended classes','number']],
  grades: [['subject','Subject'],['semester','Semester','number'],['credits','Credit hours','number'],['grade','Grade','select',Object.keys(GP)]],
  notes: [['title','Title'],['subject','Subject'],['body','Note','area']],
}
const NAV = [['dashboard','Dashboard',LayoutDashboard],['classes','Timetable',CalendarDays],['tasks','Assignments',CheckSquare],['exams','Exams',BookOpen],['attendance','Attendance',UserCheck],['grades','GPA',GraduationCap],['notes','Notes',NotebookPen],['focus','Focus',Timer],['settings','Settings',Settings]] as const
const status = (t: Item) => t.status === 'Completed' ? 'Completed' : t.due < day() ? 'Overdue' : 'Pending'
const pct = (a: Item) => +a.total ? Math.round(+a.attended / +a.total * 100) : 0
const gpa = (l: Item[]) => { const c = l.reduce((s, g) => s + +g.credits, 0); return c ? (l.reduce((s, g) => s + GP[g.grade] * +g.credits, 0) / c).toFixed(2) : '—' }

function App() {
  const [db, setDb] = useState(load)
  const [page, setPage] = useState(location.hash.slice(1))
  const [edit, setEdit] = useState<{ kind: Kind; item: Item } | null>(null)
  const [q, setQ] = useState(''), [filter, setFilter] = useState('All'), [err, setErr] = useState('')
  const [end, setEnd] = useState(0), [left, setLeft] = useState(1500)
  useEffect(() => { const h = () => { setPage(location.hash.slice(1)); setQ(''); setFilter('All') }; addEventListener('hashchange', h); return () => removeEventListener('hashchange', h) }, [])
  useEffect(() => { document.documentElement.dataset.theme = db.dark ? 'dark' : 'light'; try { localStorage.setItem('campusflow', JSON.stringify(db)); setErr('') } catch { setErr('Could not save. Browser storage is full or blocked.') } }, [db])
  useEffect(() => {
    if (!end) return
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000)); setLeft(s)
      if (!s) { setEnd(0); setLeft(1500); setDb(d => ({ ...d, focus: { ...d.focus, [day()]: (d.focus[day()] || 0) + 25 } })) }
    }, 250)
    return () => clearInterval(t)
  }, [end])

  const put = (kind: Kind, item: Item) => setDb(d => ({ ...d, [kind]: d[kind].some(x => x.id === item.id) ? d[kind].map(x => x.id === item.id ? item : x) : [...d[kind], item] }))
  const open = (kind: Kind, item?: Item) => setEdit({ kind, item: item || { id: crypto.randomUUID(), ...Object.fromEntries(F[kind].map(f => [f[0], f[3]?.[0] || (f[2] === 'color' ? '#5b5bd6' : '')])) } })
  const change = (k: string, v: string) => { const item = { ...edit!.item, [k]: v }; setEdit({ ...edit!, item }); if (edit!.kind === 'notes' && item.title.trim()) put('notes', item) }
  const save = (e: FormEvent) => {
    e.preventDefault(); const { kind, item } = edit!
    if (F[kind].some(f => !item[f[0]]?.trim())) return alert('Please fill in every field.')
    if (kind === 'classes' && item.end <= item.start) return alert('End time must be after start time.')
    if (kind === 'attendance' && +item.attended > +item.total) return alert('Attended cannot exceed total classes.')
    put(kind, item); setEdit(null)
  }
  const add = (kind: Kind) => <button className="btn" onClick={() => open(kind)}><Plus size={16}/>Add {({ classes:'class', tasks:'assignment', exams:'exam', attendance:'attendance', grades:'course', notes:'note' })[kind]}</button>
  const actions = (kind: Kind, x: Item) => <span className="actions"><button aria-label="Edit" onClick={() => open(kind, x)}><Pencil size={15}/></button><button aria-label="Delete" onClick={() => confirm('Delete this item?') && setDb(d => ({ ...d, [kind]: d[kind].filter(y => y.id !== x.id) }))}><Trash2 size={15}/></button></span>
  const card = (kind: Kind, x: Item) => <article className="card" key={x.id} style={x.color ? { borderLeft: `4px solid ${x.color}` } : {}}>
    <div className="row"><b>{x.title || x.subject}</b>{actions(kind, x)}</div>
    {kind === 'classes' && <small>{x.start}–{x.end} · {x.room} · {x.teacher}</small>}
    {kind === 'tasks' && <><small>{x.subject} · due {x.due} · {x.priority} priority</small><div className="row"><em className={status(x)}>{status(x)}</em><button className="link" onClick={() => put('tasks', { ...x, status: x.status === 'Completed' ? 'Pending' : 'Completed' })}>{x.status === 'Completed' ? 'Reopen' : 'Mark complete'}</button></div></>}
    {kind === 'exams' && <small>{x.date} · {x.room}</small>}
    {kind === 'attendance' && <><h2>{pct(x)}%</h2><progress className={pct(x) < db.min ? 'low' : ''} max={100} value={pct(x)}/><small>{x.attended} attended · {+x.total - +x.attended} missed · {x.total} total</small>{pct(x) < db.min && <em className="Overdue">Below {db.min}% minimum</em>}</>}
    {kind === 'grades' && <small>Semester {x.semester} · {x.credits} credits · grade {x.grade}</small>}
    {kind === 'notes' && <><small>{x.subject}</small><p>{x.body}</p></>}
  </article>
  const list = (kind: Kind, l: Item[]) => l.length ? <div className="grid">{l.map(x => card(kind, x))}</div> : <div className="card empty">Nothing here yet. Add an item or change your search.</div>

  const stats = () => { const week = [-6,-5,-4,-3,-2,-1,0].map(n => [day(n), db.focus[day(n)] || 0] as const), max = Math.max(25, ...week.map(w => w[1]))
    return <section className="card"><h3>Weekly focus · {week.reduce((s, w) => s + w[1], 0)} min</h3><div className="chart">{week.map(([d, m]) => <div key={d} title={`${m} min`}><i style={{ height: m / max * 100 }}/><small>{d.slice(8)}</small></div>)}</div></section> }

  if (!page) return <main className="landing">
    <nav className="row"><b className="logo">CampusFlow</b><a className="btn" href="#dashboard">Get Started</a></nav>
    <header><h1>Your University Life, Finally Organized.</h1><p>Classes, deadlines, attendance, grades and focus time in one calm workspace.</p><a className="btn" href="#dashboard">Get Started</a> <button className="btn ghost" onClick={() => document.getElementById('features')!.scrollIntoView({ behavior: 'smooth' })}>Explore Features</button></header>
    <div className="preview grid"><div className="card"><small>Next class</small><h3>Data Structures</h3>09:00 · B-204</div><div className="card"><small>Attendance</small><h2>85%</h2><progress max={100} value={85}/></div><div className="card"><small>Due soon</small><h3>Binary tree lab</h3><em className="Pending">High priority</em></div></div>
    <h2 id="features">Features</h2><div className="grid">{NAV.slice(1, 8).map(([k, l, I]) => <a className="card" href={'#' + k} key={k}><I/><h3>{l}</h3></a>)}</div>
    <h2>How it works</h2><div className="grid">{['Add your classes and subjects','Track deadlines and attendance','Check your dashboard each morning'].map((s, i) => <div className="card" key={s}><h2>{i + 1}</h2>{s}</div>)}</div>
    <h2>Testimonial</h2><blockquote className="card">“I finally know what is due this week.”<small>Sample content, not a real student</small></blockquote>
    <h2>FAQ</h2>{[['Where is my data?','In this browser’s local storage. It does not sync between devices.'],['Do I need an account?','No.']].map(([a, b]) => <details className="card" key={a}><summary>{a}</summary><p>{b}</p></details>)}
    <footer>CampusFlow · Your Entire University Life in One Place</footer></main>

  const current = NAV.find(n => n[0] === page) || NAV[0], key = current[0]
  const low = db.attendance.filter(a => pct(a) < db.min)
  const match = (x: Item) => Object.values(x).join(' ').toLowerCase().includes(q.toLowerCase())
  return <div className="shell">
    <aside><a className="logo" href="#">CampusFlow</a>{NAV.map(([k, l, I]) => <a key={k} href={'#' + k} className={k === key ? 'on' : ''}><I size={18}/><span>{l}</span></a>)}</aside>
    <main>
      <div className="row"><h1>{key === 'dashboard' ? `Welcome back, ${db.name}` : current[1]}</h1><button className="btn ghost" aria-label="Toggle theme" onClick={() => setDb({ ...db, dark: !db.dark })}><Moon size={16}/></button></div>
      {err && <p className="Overdue">{err}</p>}
      {key === 'dashboard' ? <>
        <p>{new Date().toDateString()}</p>
        <div className="row start">{add('tasks')}{add('classes')}{add('notes')}<a className="btn ghost" href="#focus">Start focus</a></div>
        <div className="grid"><div className="card"><small>Tasks completed</small><h2>{db.tasks.filter(t => t.status === 'Completed').length}/{db.tasks.length}</h2></div><div className="card"><small>Attendance</small><h2>{pct({ total: String(db.attendance.reduce((s, a) => s + +a.total, 0)), attended: String(db.attendance.reduce((s, a) => s + +a.attended, 0)) })}%</h2>{low.length} subject(s) below minimum</div><div className="card"><small>Cumulative GPA</small><h2>{gpa(db.grades)}</h2></div></div>
        {stats()}
        <h3>Today’s classes</h3>{list('classes', db.classes.filter(c => c.day === today()).sort((a, b) => a.start.localeCompare(b.start)))}
        <h3>Upcoming assignments</h3>{list('tasks', db.tasks.filter(t => status(t) === 'Pending').sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3))}
        <h3>Upcoming exams</h3>{list('exams', db.exams.filter(x => x.date >= day()).sort((a, b) => a.date.localeCompare(b.date)))}
      </> : key === 'focus' ? <><section className="card timer"><h2>{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</h2><button className="btn" onClick={() => setEnd(end ? 0 : Date.now() + left * 1000)}>{end ? 'Pause' : 'Start'}</button> <button className="btn ghost" onClick={() => { setEnd(0); setLeft(1500) }}>Reset</button><p>Today: {db.focus[day()] || 0} focused minutes</p></section>{stats()}</>
      : key === 'settings' ? <section className="card form">
        <label>Name<input value={db.name} onChange={e => setDb({ ...db, name: e.target.value })}/></label>
        <label>Minimum attendance %<input type="number" min={0} max={100} value={db.min} onChange={e => setDb({ ...db, min: Math.min(100, Math.max(0, +e.target.value)) })}/></label>
        <label>Theme<select value={db.dark ? 'Dark' : 'Light'} onChange={e => setDb({ ...db, dark: e.target.value === 'Dark' })}><option>Light</option><option>Dark</option></select></label>
        <button className="btn ghost" onClick={() => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db)])); a.download = 'campusflow.json'; a.click() }}>Export data</button>
        <button className="btn ghost" onClick={() => confirm('Replace all your data with sample data?') && setDb(seed())}>Reset to sample data</button></section>
      : <>
        <div className="row start">{add(key)}<input aria-label="Search" placeholder="Search" value={q} onChange={e => setQ(e.target.value)}/>{key === 'tasks' && <select aria-label="Filter" value={filter} onChange={e => setFilter(e.target.value)}>{['All','Pending','Completed','Overdue'].map(s => <option key={s}>{s}</option>)}</select>}</div>
        {key === 'grades' && <div className="grid">{[...new Set(db.grades.map(g => g.semester))].sort().map(s => <div className="card" key={s}><small>Semester {s} GPA</small><h2>{gpa(db.grades.filter(g => g.semester === s))}</h2></div>)}<div className="card"><small>Cumulative GPA</small><h2>{gpa(db.grades)}</h2></div></div>}
        {key === 'classes' ? DAYS.map(d => { const l = db.classes.filter(c => c.day === d && match(c)).sort((a, b) => a.start.localeCompare(b.start)); return <section key={d}><h3>{d}</h3>{l.length ? list('classes', l) : <small>No classes</small>}</section> })
          : list(key as Kind, db[key as Kind].filter(x => match(x) && (key !== 'tasks' || filter === 'All' || status(x) === filter)))}
      </>}
    </main>
    {edit && <div className="overlay"><form className="card form" onSubmit={save}>
      <h3>{edit.kind === 'notes' ? 'Note (autosaves once titled)' : 'Details'}</h3>
      {F[edit.kind].map(([k, label, type, opts]) => { const p = { required: true, value: edit.item[k] || '', onChange: (e: { target: { value: string } }) => change(k, e.target.value) }
        return <label key={k}>{label}{opts ? <select {...p}>{opts.map(o => <option key={o}>{o}</option>)}</select> : type === 'area' ? <textarea rows={6} {...p}/> : <input type={type || 'text'} min={type === 'number' ? (k === 'attended' || k === 'total' ? 0 : 1) : undefined} {...p}/>}</label> })}
      <div className="row"><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Close</button><button className="btn">Save</button></div>
    </form></div>}
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
