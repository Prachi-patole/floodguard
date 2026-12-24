import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
export default function Dashboard() {
  const [list, setList] = useState([]), [notes, setNotes] = useState([]);
  useEffect(() => { api('/incidents/my-reports').then(setList); api('/notifications').then(setNotes); }, []);
  const readAll = () => api('/notifications/read-all', 'PUT').then(() => setNotes(notes.map(n => ({ ...n, isRead: true }))));
  const stats = [['Total', list.length], ...['Submitted', 'Verified', 'Resolved'].map(s => [s, list.filter(i => i.status === s).length])];
  return <>
    <h1>My reports</h1>
    <div className="stats">{stats.map(([k, v]) => <div key={k}><strong>{v}</strong>{k}</div>)}</div>
    {!list.length && <div className="card">You have not reported anything yet. <Link to="/report">Report an incident</Link></div>}
    {list.map(i => <article className="card" key={i._id}><span className="badge">{i.status}</span><h3>{i.title}</h3>
      <p>{i.location}<br /><small>{i.incidentId}, {i.severity} severity</small></p>
      <p><Link to={`/incidents/${i._id}`}>View details</Link></p>
      {i.images.map(p => <img key={p.url} src={p.url} alt="Incident" />)}</article>)}
    <div className="card"><h3>Notifications ({notes.filter(n => !n.isRead).length} unread)</h3>
      {notes.map(n => <p key={n._id} className={n.isRead ? '' : 'unread'}>{n.message}</p>)}
      <button onClick={readAll}>Mark all as read</button></div>
  </>;
}
