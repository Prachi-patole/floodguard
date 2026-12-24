import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

function Compare({ before, after }) {
  const [x, setX] = useState(50);
  return <><div className="compare"><img src={after} alt="After" /><img src={before} alt="Before" style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} /></div>
    <label>Before (left) and after (right)<input type="range" value={x} onChange={e => setX(e.target.value)} /></label></>;
}
export default function IncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null), [msg, setMsg] = useState('');
  const load = () => api(`/incidents/${id}`).then(setData).catch(e => setMsg(e.message));
  useEffect(() => { load(); }, [id]);
  if (!data) return <p>{msg || 'Loading…'}</p>;
  const { incident: i, history, canEdit } = data;
  const run = task => { setMsg('Working…'); task.then(() => { setMsg(''); load(); }).catch(e => setMsg(e.message)); };
  const add = e => {
    e.preventDefault();
    const form = e.target;
    run(api(`/incidents/${id}/images`, 'POST', new FormData(form)).then(() => form.reset()));
  };
  return <>
    <div className="card"><span className="badge">{i.status}</span><h1>{i.title}</h1>
      <p>{i.location}, {i.category}, {i.severity} severity</p><p>{i.description}</p><small>{i.incidentId}</small></div>
    <div className="card"><h3>Photos</h3>{!i.images.length && <p>No photos attached.</p>}
      {i.images.map(p => <figure key={p.url}><a href={p.url} target="_blank"><img src={p.url} alt={p.filename} /></a>
        {canEdit && <button onClick={() => window.confirm('Delete this photo?') && run(api(`/incidents/${id}/images/${p.fileId}`, 'DELETE'))}>Delete</button>}</figure>)}
      {canEdit && i.images.length < 4 && <form onSubmit={add}><input type="file" name="images" accept=".jpg,.jpeg,.png,.webp" multiple required /><button>Upload photos</button></form>}
      <p role="status">{msg}</p></div>
    <div className="card"><h3>Resolution photos</h3>
      {!i.resolutionImages.length && <p>None uploaded yet.</p>}
      {i.resolutionImages.map(p => <a key={p.url} href={p.url} target="_blank"><img src={p.url} alt={p.filename} /></a>)}
      {i.images[0] && i.resolutionImages[0] && <Compare before={i.images[0].url} after={i.resolutionImages[0].url} />}
      {user.role !== 'citizen' && ['In Progress', 'Resolved'].includes(i.status) && <form onSubmit={e => { e.preventDefault(); run(api(`/manage/incidents/${id}/resolution`, 'POST', new FormData(e.target))); }}>
        <input type="file" name="images" accept=".jpg,.jpeg,.png,.webp" multiple required /><button>Upload resolution photos</button></form>}</div>
    <div className="card"><h3>Status history</h3>{history.map(h => <p key={h._id}>{new Date(h.createdAt).toLocaleString()}: {h.newStatus} {h.remarks}</p>)}</div>
  </>;
}
