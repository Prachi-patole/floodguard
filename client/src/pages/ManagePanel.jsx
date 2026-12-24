import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { api, values } from '../services/api';

function Assign({ incident, team, onAssign }) {
  const [pick, setPick] = useState(incident.assignedTo || ''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const submit = async e => {
    e.preventDefault(); setBusy(true); setDone(false);
    const ok = await onAssign(incident._id, { assignedTo: pick });
    setBusy(false); setDone(ok);
  };
  return <form onSubmit={submit}>
    <select value={pick} onChange={e => { setPick(e.target.value); setDone(false); }} required><option value="">Choose coordinator…</option>{team.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}</select>
    <button disabled={busy || !pick || pick === incident.assignedTo}>{busy ? 'Assigning…' : 'Assign'}</button>
    {done && <span role="status"> Assigned. The coordinator has been notified.</span>}
  </form>;
}
export default function Manage({ user }) {
  const admin = user.role === 'admin';
  const [list, setList] = useState([]), [team, setTeam] = useState([]);
  const load = () => {
    api('/manage/incidents').then(setList);
    if (admin) api('/admin/coordinators').then(setTeam);
  };
  useEffect(load, []);
  const update = (id, body) => api(`/manage/incidents/${id}`, 'PUT', body).then(() => { load(); return true; }).catch(e => { alert(e.message); return false; });
  const send = path => e => {
    e.preventDefault();
    api(path, 'POST', values(e)).then(() => { e.target.reset(); load(); alert('Saved'); }).catch(x => alert(x.message));
  };
  const group = key => Object.entries(list.reduce((a, i) => ({ ...a, [i[key]]: (a[i[key]] || 0) + 1 }), {})).map(([name, count]) => ({ name, count }));
  const statuses = admin ? ['Submitted', 'Under Review', 'Verified', 'In Progress', 'Resolved', 'Rejected'] : ['In Progress', 'Resolved'];
  return <>
    <h2>{admin ? 'Admin dashboard' : 'Assigned incidents'}</h2>
    {['status', 'category'].map(k => <div className="card" key={k}><b>By {k} (total {list.length})</b>
      <ResponsiveContainer height={220}><BarChart data={group(k)}><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" fill="#0b1f3a" /></BarChart></ResponsiveContainer></div>)}
    {list.map(i => <div className="card" key={i._id}><b>{i.title}</b> ({i.incidentId})<p>{i.location} · {i.severity} · {i.status}<br />{i.description}</p>
      <p><Link to={`/incidents/${i._id}`}>View details</Link></p>
      {i.images.map(p => <a key={p.url} href={p.url}><img src={p.url} alt="Incident" /></a>)}
      <select value="" onChange={e => update(i._id, { status: e.target.value })}><option value="">Change status…</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
      {admin && <Assign incident={i} team={team} onAssign={update} />}
    </div>)}
    {admin && <>
      <form className="card" onSubmit={send('/admin/coordinators')}><h3>Add coordinator</h3>
        {['name', 'email', 'phone', 'password'].map(f => <input key={f} name={f} placeholder={f} type={f === 'password' ? f : 'text'} required />)}<button>Create</button></form>
      <form className="card" onSubmit={send('/admin/announcements')}><h3>Announcement</h3>
        <input name="title" placeholder="Title" required /><textarea name="description" placeholder="Message" required /><button>Publish</button></form>
    </>}
  </>;
}
