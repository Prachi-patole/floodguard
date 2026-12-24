import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';
import Icon from '../components/Icon';
export default function AuditLog() {
  const audit = useLocation().pathname === '/audit';
  const [list, setList] = useState([]), [error, setError] = useState('');
  useEffect(() => { api(audit ? '/admin/audit' : '/notifications').then(setList).catch(e => setError(e.message)); }, [audit]);
  return <><h1>{audit ? 'Activity log' : 'My activity'}</h1><p className="error">{error}</p>
    {!error && !list.length && <p>No activity yet.</p>}
    <ol className="timeline">{list.map(a => <li key={a._id}><Icon name="clock" /><div className="card">
      <b>{a.action || a.title}</b> <small>{new Date(a.createdAt).toLocaleString()}</small>
      <p>{a.message || [a.userId?.name, a.incidentId?.incidentId].filter(Boolean).join(', ')}</p>
      {a.changes && <small>{Object.entries(a.changes).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' → ') : v}`).join(' | ')}</small>}</div></li>)}</ol></>;
}
