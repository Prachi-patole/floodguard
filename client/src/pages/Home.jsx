import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
export default function Home() {
  const [news, setNews] = useState([]);
  useEffect(() => { api('/announcements').then(setNews).catch(() => {}); }, []);
  return <>
    <div className="hero">
      <div><h1>See waterlogging reported near you, and add your own</h1>
        <p>Pin a flooded street or blocked drain on the map, attach a photo and follow it until it is resolved.</p>
        <Link className="btn" to="/report">Report an incident</Link> <Link className="btn light" to="/map">Explore flood map</Link></div>
      <ol className="gauge" aria-label="Water depth safety guide">
        <li><b>Waist deep</b>Stay out and seek help</li><li><b>Knee deep</b>Do not drive or wade</li><li><b>Ankle deep</b>Watch for open drains</li></ol>
    </div>
    <h2>How it works</h2>
    <ol className="steps"><li><b>Report</b>Choose the location and describe the problem.</li><li><b>Review</b>An administrator verifies and assigns it.</li><li><b>Track</b>You are notified when the status changes.</li></ol>
    {news.length > 0 && <h2>Announcements</h2>}
    {news.map(a => <div className="card" key={a._id}><b>{a.title}</b><p>{a.description}</p></div>)}
  </>;
}
