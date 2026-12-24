import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { LEVELS } from '../utils/constants';
export default function Monitoring() {
  const [list, setList] = useState([]), [error, setError] = useState('');
  useEffect(() => { api('/incidents').then(setList).catch(e => setError(e.message)); }, []);
  const areas = {};
  list.filter(i => i.status !== 'Resolved').forEach(i => {
    const a = areas[i.location] ||= { n: 0, top: 0 };
    a.n++; a.top = Math.max(a.top, LEVELS.indexOf(i.severity));
  });
  return <><h1>Flood monitoring</h1><p className="notice">Based on community reports. No water-level sensors are connected, so no water depths are shown.</p><p className="error">{error}</p>
    <div className="stats">{Object.entries(areas).sort((a, b) => b[1].top - a[1].top).map(([name, a]) => <div className={LEVELS[a.top]} key={name}><strong>{a.n}</strong>{name}<br /><small>Highest severity: {LEVELS[a.top]}</small></div>)}</div>
    {!error && !Object.keys(areas).length && <p>No active reports.</p>}</>;
}
