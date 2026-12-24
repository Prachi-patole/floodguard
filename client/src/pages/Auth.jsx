import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, values } from '../services/api';
const LABELS = { name: 'Full name', email: 'Email address', phone: 'Mobile number', password: 'Password', confirmPassword: 'Confirm password' };
export default function Auth({ register }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const { signIn } = useAuth(), go = useNavigate();
  const submit = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const d = await api(`/auth/${register ? 'register' : 'login'}`, 'POST', values(e));
      signIn(d); go('/overview');
    } catch (x) { setError(x.message); } finally { setBusy(false); }
  };
  return <form className="card auth" onSubmit={submit}>
    <h1>{register ? 'Create your account' : 'Log in'}</h1>
    {(register ? Object.keys(LABELS) : ['email', 'password']).map(f => <label key={f}>{LABELS[f]}
      <input name={f} required type={/password/i.test(f) ? 'password' : f === 'email' ? 'email' : 'text'} /></label>)}
    {error && <p className="error" role="alert">{error}</p>}
    <button disabled={busy}>{register ? 'Create account' : 'Log in'}</button>
    <p>{register ? <Link to="/login">Already registered? Log in</Link> : <Link to="/register">New here? Create an account</Link>}</p>
  </form>;
}
