import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { LEVELS, options } from '../utils/constants';
export default function PriorityAlerts() {
  const { user } = useAuth(), admin = user.role === 'admin';
  const [data, setData] = useState(null), [error, setError] = useState('');
  const load = () => api('/manage/alerts').then(setData).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  if (!data) return <p>{error || 'Loading…'}</p>;
  const save = (path, body) => api(path, 'PUT', body).then(() => { setError(''); load(); }).catch(e => setError(e.message));
  const group = (title, list) => <><h2>{title} ({list.length})</h2>{list.map(i => <div className={`card ${i.overdue ? 'late' : ''}`} key={i._id}>
    <span className={`badge ${i.priority}`}>{i.priority}{i.override ? ' (set by admin)' : ''}</span>
    <h3><Link to={`/incidents/${i._id}`}>{i.title}</Link></h3><p>{i.location}, {i.status}{i.overdue ? ', overdue' : ''}</p>
    <small>Suggested {i.level}, score {i.score}: {i.reasons.join('; ')}</small>
    {admin && <select value={i.override || ''} onChange={e => save(`/admin/incidents/${i._id}/priority`, { priority: e.target.value })}>
      <option value="">Use suggested priority</option>{options(LEVELS)}</select>}</div>)}</>;
  return <><h1>Priority and alerts</h1><p>Response time limit: {data.hours} hours. Confirmations are not yet reviewed.</p>
    {admin && <form className="card" onSubmit={e => { e.preventDefault(); save('/admin/settings', { hours: e.target.hours.value }); }}>
      <label>Response time (hours)<input name="hours" type="number" min="1" max="720" defaultValue={data.hours} required /></label><button>Save limit</button></form>}
    {error && <p className="error">{error}</p>}
    {group('Overdue', data.items.filter(i => i.overdue))}
    {group('Critical, not overdue', data.items.filter(i => !i.overdue && i.priority === 'Critical'))}
    {group('Other open incidents', data.items.filter(i => !i.overdue && i.priority !== 'Critical'))}</>;
}
