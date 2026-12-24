import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useIncidents from '../services/useIncidents';
import { LEVELS, options } from '../utils/constants';
const COLS = [['incidentId', 'ID'], ['title', 'Title'], ['location', 'Location'], ['severity', 'Severity'], ['priority', 'Priority'], ['createdAt', 'Reported'], ['status', 'Status']];
export default function Incidents() {
  const { list, error } = useIncidents();
  const [params] = useSearchParams(), query = params.get('q') || '';
  const [q, setQ] = useState(query), [sev, setSev] = useState(''), [status, setStatus] = useState(''), [sort, setSort] = useState(['createdAt', -1]), [page, setPage] = useState(0);
  useEffect(() => { setQ(query); setPage(0); }, [query]);
  const value = (i, k) => k === 'priority' ? i.priority || i.severity : i[k];
  const rank = (i, k) => ['priority', 'severity'].includes(k) ? LEVELS.indexOf(value(i, k)) : String(value(i, k));
  const rows = list.filter(i => `${i.incidentId} ${i.title} ${i.location}`.toLowerCase().includes(q.toLowerCase()) && (!sev || i.severity === sev) && (!status || i.status === status))
    .sort((a, b) => (rank(a, sort[0]) > rank(b, sort[0]) ? 1 : -1) * sort[1]);
  const pages = Math.max(1, Math.ceil(rows.length / 10)), at = Math.min(page, pages - 1);
  return <><h1>Incidents</h1><p className="error">{error}</p>
    <div className="filters"><input placeholder="Search ID, title or location" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
      <select value={sev} onChange={e => { setSev(e.target.value); setPage(0); }}><option value="">All severities</option>{options(LEVELS)}</select>
      <select value={status} onChange={e => { setStatus(e.target.value); setPage(0); }}><option value="">All statuses</option>{options(['Submitted', 'Under Review', 'Verified', 'In Progress', 'Resolved', 'Rejected'])}</select></div>
    <div className="card"><table><thead><tr>{COLS.map(([k, t]) => <th key={k}><button className="sort" onClick={() => setSort([k, sort[0] === k ? -sort[1] : 1])}>{t}{sort[0] === k ? (sort[1] > 0 ? ' ▲' : ' ▼') : ''}</button></th>)}<th>Action</th></tr></thead>
      <tbody>{rows.slice(at * 10, at * 10 + 10).map(i => <tr key={i._id}>{COLS.map(([k]) => <td key={k}>{['severity', 'priority', 'status'].includes(k) ? <span className={`tag ${value(i, k).replace(' ', '')}`}>{value(i, k)}</span> : k === 'createdAt' ? new Date(i[k]).toLocaleDateString() : i[k]}</td>)}
        <td><Link className="btn" to={`/incidents/${i._id}`}>View</Link></td></tr>)}</tbody></table>
      {!rows.length && <p>No matching incidents.</p>}</div>
    <button disabled={!at} onClick={() => setPage(at - 1)}>Previous</button> Page {at + 1} of {pages} <button disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button></>;
}
