import { useEffect, useState } from 'react';
import { api, values } from '../services/api';
export default function Profile() {
  const [me, setMe] = useState(null), [msg, setMsg] = useState('');
  useEffect(() => { api('/users/profile').then(setMe).catch(e => setMsg(e.message)); }, []);
  if (!me) return <p>{msg || 'Loading…'}</p>;
  const save = e => { e.preventDefault(); api('/users/profile', 'PUT', values(e)).then(() => location.reload()).catch(x => setMsg(x.message)); };
  return <form className="card auth" onSubmit={save}>
    <h1>My profile</h1><p>{me.email}<br />{me.role}, joined {new Date(me.createdAt).toLocaleDateString()}</p>
    <label>Full name<input name="name" defaultValue={me.name} required /></label>
    <label>Mobile number<input name="phone" defaultValue={me.phone} required /></label>
    <p className="error" role="alert">{msg}</p><button>Save changes</button>
  </form>;
}
