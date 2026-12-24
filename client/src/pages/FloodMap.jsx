import { useEffect, useState } from 'react';
import { CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';
import Base from '../components/BaseMap';
import { api } from '../services/api';
import { CATS, LEVELS, color, options } from '../utils/constants';

function Heat({ points }) {
  const map = useMap();
  useEffect(() => {
    const layer = L.heatLayer(points, { radius: 30, blur: 20, minOpacity: 0.4 }).addTo(map);
    return () => { map.removeLayer(layer); };
  }, [map, points]);
  return null;
}

export function MapPage({ user }) {
  const [list, setList] = useState([]), [f, setF] = useState({ q: '', category: '', severity: '', status: '', from: '', to: '' });
  const [heat, setHeat] = useState(false);
  useEffect(() => { api('/incidents').then(setList).catch(e => alert(e.message)); }, []);
  const shown = list.filter(i => i.location.toLowerCase().includes(f.q.toLowerCase()) &&
    ['category', 'severity', 'status'].every(k => !f[k] || i[k] === f[k]) &&
    (!f.from || new Date(i.occurredAt) >= new Date(f.from + 'T00:00')) && (!f.to || new Date(i.occurredAt) <= new Date(f.to + 'T23:59')));
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const confirm = id => api(`/incidents/${id}/verify`, 'POST').then(d => alert(`Confirmations: ${d.count}`)).catch(e => alert(e.message));
  return <>
    <p>Community-submitted reports. They may not reflect current ground conditions.</p>
    <p>Fill shows severity: {LEVELS.map(l => <span key={l} className={`tag ${l}`}>{l}</span>)} Outline shows status.</p>
    <div className="filters"><input placeholder="Search locality" onChange={set('q')} />
    {[['category', CATS], ['severity', LEVELS], ['status', Object.keys(color)]].map(([k, l]) =>
      <select key={k} onChange={set(k)}><option value="">All {k}</option>{options(l)}</select>)}
    </div>
    <p>{Object.entries(color).map(([s, c]) => <span key={s} style={{ color: c }}>● {s} </span>)}</p>
    <label>From<input type="date" onChange={set('from')} /></label><label>To<input type="date" onChange={set('to')} /></label>
    <button onClick={() => setHeat(!heat)}>{heat ? 'Show markers' : 'Show heatmap'}</button>
    {heat && <p><b>Report density only.</b> Colour shows where more reports were submitted ({shown.length} shown). It does not predict flood risk.</p>}
    <Base>{heat && <Heat points={shown.map(i => [i.coordinates.coordinates[1], i.coordinates.coordinates[0], 0.6])} />}{!heat && shown.map(i => <CircleMarker key={i._id} center={[i.coordinates.coordinates[1], i.coordinates.coordinates[0]]} pathOptions={{ color: color[i.status], fillColor: { Low: '#16A34A', Medium: '#EAB308', High: '#F59E0B', Critical: '#DC3545' }[i.severity], fillOpacity: 0.9, weight: 3 }}>
      <Popup><b>{i.title}</b><br />{i.category}<br />{i.location}<br />{i.severity} · {i.status}
        {user?.role === 'citizen' && <><br /><button onClick={() => confirm(i._id)}>Still present</button></>}</Popup>
    </CircleMarker>)}</Base>
  </>;
}

