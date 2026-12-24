import { useEffect, useRef, useState } from 'react';
import { CircleMarker, useMap, useMapEvents } from 'react-leaflet';
import Base from '../components/BaseMap';
import { api } from '../services/api';
import { CATS, LEVELS, options } from '../utils/constants';

const Recenter = ({ pos }) => { const map = useMap(); useEffect(() => { if (pos) map.setView(pos, 16); }, [pos, map]); return null; };
const Picker = ({ pick }) => { useMapEvents({ click: e => pick(e.latlng) }); return null; };

export function Report() {
  const [pos, setPos] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const [gps, setGps] = useState(null);
  const form = useRef(null);
  const [drafts, setDrafts] = useState([]), [draftId, setDraftId] = useState('');
  const loadDrafts = () => api('/drafts').then(setDrafts).catch(() => {});
  useEffect(() => { loadDrafts(); }, []);
  const clear = () => { form.current.reset(); setPos(null); setDraftId(''); };
  const saveDraft = async () => {
    const data = Object.fromEntries([...new FormData(form.current)].filter(([, v]) => typeof v === 'string'));
    Object.assign(data, pos ? { latitude: String(pos.lat), longitude: String(pos.lng) } : {});
    try {
      const d = await api(draftId ? `/drafts/${draftId}` : '/drafts', draftId ? 'PUT' : 'POST', data);
      setDraftId(d._id); loadDrafts(); setMsg('Draft saved. Photos are not saved in drafts.');
    } catch (x) { setMsg(x.message); }
  };
  const openDraft = d => {
    clear(); setDraftId(d._id);
    for (const [k, v] of Object.entries(d.data)) if (v && form.current.elements[k]) form.current.elements[k].value = v;
    if (d.data.latitude) { const p = { lat: Number(d.data.latitude), lng: Number(d.data.longitude) }; setPos(p); setGps(p); }
    setMsg('Draft loaded.');
  };
  const removeDraft = id => api(`/drafts/${id}`, 'DELETE').then(() => { if (id === draftId) clear(); loadDrafts(); }).catch(x => setMsg(x.message));
  const locate = () => {
    if (!navigator.geolocation) return setMsg('This browser cannot detect location. Click the map instead.');
    setMsg('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { const p = { lat: coords.latitude, lng: coords.longitude }; setPos(p); setGps(p);
        setMsg(`Accuracy about ${Math.round(coords.accuracy)} m. Click the map to correct it.`); },
      () => setMsg('Location unavailable or permission denied. Click the map instead.'),
      { enableHighAccuracy: true, timeout: 10000 });
  };
  const submit = async e => {
    e.preventDefault();
    if (!pos) return setMsg('Click the map to choose a location.');
    const data = new FormData(e.target);
    data.set('latitude', pos.lat); data.set('longitude', pos.lng);
    data.set('occurredAt', new Date(data.get('occurredAt')).toISOString());
    setBusy(true);
    try {
      const near = await api(`/incidents/similar?lat=${pos.lat}&lng=${pos.lng}&category=${encodeURIComponent(data.get('category'))}`);
      if (near.length && !window.confirm(`Similar report nearby: "${near[0].title}". Submit anyway?`)) return;
      const d = await api('/incidents', 'POST', data);
      setMsg(`Submitted. Incident ID: ${d.incidentId}`); if (draftId) await removeDraft(draftId);
      clear();
    } catch (x) { setMsg(x.message); } finally { setBusy(false); }
  };
  return <>{drafts.length > 0 && <div className="card"><h3>Saved drafts</h3>{drafts.map(d => <p key={d._id}>{d.data.title || 'Untitled'} ({new Date(d.updatedAt).toLocaleString()}){' '}
      <button type="button" onClick={() => openDraft(d)}>Edit</button> <button type="button" onClick={() => removeDraft(d._id)}>Delete</button></p>)}</div>}
  <form className="card" ref={form} onSubmit={submit}>
    <h2>Report an incident</h2>
    <input name="title" placeholder="Title" required />
    <select name="category">{options(CATS)}</select>
    <select name="severity">{options(LEVELS)}</select>
    <textarea name="description" placeholder="Description" required />
    <input name="location" placeholder="Affected location" required />
    <input name="occurredAt" type="datetime-local" required />
    <label>Photos (up to 4, 5 MB each)<input name="images" type="file" accept=".jpg,.jpeg,.png,.webp" multiple /></label>
    <p>Click the map to set the location {pos && `(${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)})`}</p>
    <button type="button" onClick={locate}>Use my current location</button>
    <Base><Recenter pos={gps} /><Picker pick={setPos} />{pos && <CircleMarker center={pos} />}</Base>
    <p role="status">{msg}</p><button disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button> <button type="button" onClick={saveDraft}>Save draft</button>
  </form></>;
}
