import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';

export default function MainLayout() {
  const { user } = useAuth(), { pathname } = useLocation();
  const [small, setSmall] = useState(localStorage.getItem('nav') === 'small');
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  if (!user) return <><Navbar /><main className="page"><Outlet /></main><Footer /></>;
  const role = user.role, admin = role === 'admin';
  const links = [['/overview', 'Dashboard', 'home'], ['/map', 'Flood Map', 'map'], ['/incidents', 'Incidents', 'list'],
    role === 'citizen' ? ['/dashboard', 'My Reports', 'file'] : ['/manage', 'Manage', 'file'],
    role === 'citizen' ? ['/report', 'Report Incident', 'plus'] : ['/alerts', 'Priority Management', 'alert'],
    [admin ? '/audit' : '/activity', 'Activity', 'clock'], ['/monitoring', 'Flood Monitoring', 'drop'],
    ...(admin ? [['/export', 'Reports', 'down']] : []), ['/safety', 'Safety', 'shield'], ['/profile', 'Settings', 'gear']];
  const toggle = () => { localStorage.setItem('nav', small ? 'wide' : 'small'); setSmall(!small); };
  return <div className={`app ${small ? 'small' : ''} ${open ? 'open' : ''}`}>
    <aside>
      <Link to="/overview" className="logo"><Icon name="drop" /><span>FloodGuard</span></Link>
      {links.map(([to, text, icon]) => <NavLink key={to} to={to} title={text}><Icon name={icon} /><span>{text}</span></NavLink>)}
      <Link to="/profile" className="me"><b>{user.name[0].toUpperCase()}</b><span>{user.name}<small>{role}</small></span></Link>
      <button className="collapse" onClick={toggle} aria-label="Collapse or expand sidebar">{small ? '»' : '« Collapse'}</button>
    </aside>
    {open && <div className="shade" onClick={() => setOpen(false)} />}
    <div className="content">
      <button className="burger" onClick={() => setOpen(true)} aria-label="Open navigation">☰</button>
      <Navbar /><main className="page"><Outlet /></main><Footer />
    </div>
  </div>;
}
