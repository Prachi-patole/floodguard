import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { api } from '../services/api';
import useIncidents from '../services/useIncidents';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import { LEVELS } from '../utils/constants';
const FLOW = ['Submitted', 'Under Review', 'Verified', 'In Progress', 'Resolved'];
const COLORS = { Submitted: '#94A3B8', 'Under Review': '#7C5CDB', Verified: '#1554B8', 'In Progress': '#E9A23B', Resolved: '#22A06B', Rejected: '#DC5353' };
const level = i => i.priority || i.severity;
const Panel = ({ title, to, link, wide, children }) => <section className={`panel ${wide ? 'wide' : ''}`}><header><h3>{title}</h3>{to && <Link to={to}>{link}</Link>}</header>{children}</section>;

export default function Overview() {
  const { list, error } = useIncidents(), { user } = useAuth(), staff = user.role !== 'citizen';
  const [news, setNews] = useState([]), [notes, setNotes] = useState([]), [alerts, setAlerts] = useState(null);
  useEffect(() => {
    api('/announcements').then(setNews).catch(() => {});
    api('/notifications').then(setNotes).catch(() => {});
    if (staff) api('/manage/alerts').then(setAlerts).catch(() => {});
  }, [staff]);
  const count = s => list.filter(i => i.status === s).length;
  const active = list.filter(i => !['Resolved', 'Rejected'].includes(i.status));
  const valid = list.length - count('Rejected'), rate = valid ? Math.round(count('Resolved') / valid * 100) : 0;
  const kpis = [['Total incidents', list.length, 'list', 'blue'], ['Active', active.length, 'drop', 'orange'],
    ['Critical priority', active.filter(i => level(i) === 'Critical').length, 'alert', 'red'],
    ['Resolution rate', `${rate}%`, 'shield', 'green'],
    staff ? ['Overdue', alerts ? alerts.items.filter(i => i.overdue).length : '–', 'clock', 'purple'] : ['Awaiting review', count('Submitted'), 'clock', 'purple']];
  const months = [...Array(6)].map((_, n) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + n, 1);
    return { name: d.toLocaleString('en', { month: 'short' }), Reports: list.filter(i => { const c = new Date(i.createdAt); return c.getMonth() === d.getMonth() && c.getFullYear() === d.getFullYear(); }).length };
  });
  const pie = Object.keys(COLORS).map(name => ({ name, value: count(name) })).filter(p => p.value);
  const areas = Object.entries(active.reduce((a, i) => ({ ...a, [i.location]: (a[i.location] || 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return <div className="dash">
    <div className="context"><div><h1>{user.role === 'citizen' ? 'My flood reports' : user.role === 'admin' ? 'City incident overview' : 'My assigned incidents'}</h1>
      <small>{new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}{alerts && `, response limit ${alerts.hours} hours`}</small></div>
      <Link className="btn" to={user.role === 'citizen' ? '/report' : '/alerts'}>{user.role === 'citizen' ? 'Report incident' : 'Priority management'}</Link></div>
    {error && <p className="error">{error}</p>}
    <div className="kpis">{kpis.map(([t, v, icon, c]) => <div key={t} className="kpi"><div>{t}<strong>{v}</strong></div><span className={c}><Icon name={icon} /></span>
      {t === 'Resolution rate' && <progress value={rate} max="100" aria-label="Resolution rate" />}</div>)}</div>
    <div className="panels">
      <Panel wide title="Incidents at each stage" to="/incidents" link="View all"><ol className="flow">{FLOW.map(s => <li key={s} className={count(s) ? 'on' : ''}><b>{count(s)}</b>{s}</li>)}</ol>
        <small>{count('Rejected')} rejected</small></Panel>
      <Panel title="Status distribution">{pie.length ? <><ResponsiveContainer height={170}><PieChart><Pie data={pie} dataKey="value" innerRadius={52} outerRadius={78}>{pie.map(p => <Cell key={p.name} fill={COLORS[p.name]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
        <p className="legend">{pie.map(p => <span key={p.name}><i style={{ background: COLORS[p.name] }} />{p.name} ({p.value})</span>)}</p></> : <p>No data yet.</p>}</Panel>
      <Panel wide title="Recent incidents" to="/incidents" link="View all incidents"><div className="scroll"><table><thead><tr><th>ID</th><th>Title</th><th>Priority</th><th>Status</th></tr></thead>
        <tbody>{list.slice(0, 6).map(i => <tr key={i._id}><td><Link to={`/incidents/${i._id}`}>{i.incidentId}</Link></td><td>{i.title}</td><td><span className={`tag ${level(i)}`}>{level(i)}</span></td><td><span className={`tag ${i.status.replace(' ', '')}`}>{i.status}</span></td></tr>)}</tbody></table></div>{!list.length && <p>No incidents yet.</p>}</Panel>
      <Panel title="Active by priority">{[...LEVELS].reverse().map(l => { const n = active.filter(i => level(i) === l).length;
        return <div className="bar" key={l}><span>{l}</span><em><i className={l} style={{ width: `${active.length ? n / active.length * 100 : 0}%` }} /></em><b>{n}</b></div>; })}</Panel>
      <Panel title="Reports in the last 6 months"><ResponsiveContainer height={200}><BarChart data={months}><CartesianGrid vertical={false} stroke="#E5EAF1" /><XAxis dataKey="name" /><YAxis width={28} allowDecimals={false} /><Tooltip /><Bar dataKey="Reports" fill="#1554B8" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></Panel>
      <Panel title="Affected localities" to="/monitoring" link="Monitoring">{!areas.length && <p>No active reports.</p>}{areas.map(([a, n]) => <p className="row" key={a}>{a}<b>{n}</b></p>)}</Panel>
      <Panel title="Alerts and notifications" to={user.role === 'admin' ? '/audit' : '/activity'} link="Activity">{news.slice(0, 2).map(a => <p className="row" key={a._id}><span><b>{a.title}</b><br />{a.description}</span></p>)}
        {notes.slice(0, 3).map(n => <p className="row" key={n._id}>{n.message}</p>)}{!news.length && !notes.length && <p>Nothing new.</p>}</Panel>
    </div></div>;
}
