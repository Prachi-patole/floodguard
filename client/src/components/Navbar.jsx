import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
export default function Navbar() {
  const { user, logout } = useAuth(), { pathname } = useLocation();
  const [notes, setNotes] = useState([]), go = useNavigate();
  const TITLES = { overview: 'Dashboard', map: 'Flood Map', incidents: 'Incidents', alerts: 'Priority Management', audit: 'Activity', activity: 'Activity', monitoring: 'Flood Monitoring', export: 'Reports', profile: 'Settings', report: 'Report Incident', manage: 'Manage', dashboard: 'My Reports', safety: 'Safety' };
  const [, section, id] = pathname.split('/');
  const title = TITLES[section] || 'Home';
  const search = e => { e.preventDefault(); go(`/incidents?q=${encodeURIComponent(e.target.q.value)}`); e.target.reset(); };
  const load = () => user && api('/notifications').then(setNotes).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [user, pathname]);
  const unread = notes.filter(n => !n.isRead).length;
  const home = user?.role === 'citizen' ? '/dashboard' : '/manage';
  const initials = user?.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  return <header className="nav">
    <Link to="/" className="brand">FloodGuard</Link>
    {user && <><div className="crumbs"><small><Link to="/overview">Dashboard</Link>{section !== 'overview' && ` / ${title}`}{id && ' / Details'}</small><b>{id ? 'Incident details' : title}</b></div>
      <form className="search" role="search" onSubmit={search}><input name="q" placeholder="Search incidents" aria-label="Search incidents" required /></form></>}
    <nav><NavLink to="/">Home</NavLink><NavLink to="/map">Flood map</NavLink><NavLink to="/safety">Safety</NavLink>
      {!user ? <><NavLink to="/login">Log in</NavLink><Link className="btn" to="/register">Create account</Link></> : <>
        <NavLink to={home}>Dashboard</NavLink>
        <details className="menu" name="nav" key={'n' + pathname}><summary aria-label={`Notifications, ${unread} unread`}>🔔{unread > 0 && <sup>{unread}</sup>}</summary>
          <div>{!notes.length && <p>No notifications.</p>}
            {notes.slice(0, 8).map(n => <p key={n._id} className={n.isRead ? '' : 'unread'}>{n.message}</p>)}
            {unread > 0 && <button onClick={() => api('/notifications/read-all', 'PUT').then(load)}>Mark all as read</button>}</div></details>
        <details className="menu" name="nav" key={'p' + pathname}><summary className="avatar" aria-label="Account menu">{initials}</summary>
          <div><p><b>{user.name}</b><br />{user.role}<br /><small>{user.email}</small></p>
            <p><Link to="/profile">My profile</Link></p><button onClick={logout}>Log out</button></div></details></>}
    </nav>
  </header>;
}
