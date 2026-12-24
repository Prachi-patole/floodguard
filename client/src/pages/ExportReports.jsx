import { useState } from 'react';
import { values } from '../services/api';
import { CATS, LEVELS, options } from '../utils/constants';
const STATUSES = ['Submitted', 'Under Review', 'Verified', 'In Progress', 'Resolved', 'Rejected'];
export default function ExportReports() {
  const [msg, setMsg] = useState('');
  const submit = async e => {
    e.preventDefault();
    const format = e.nativeEvent.submitter.value, query = new URLSearchParams({ ...values(e), format });
    setMsg('Preparing…');
    try {
      const res = await fetch(`/api/admin/export?${query}`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      if (!res.ok) throw new Error((await res.json()).message);
      const url = URL.createObjectURL(await res.blob());
      Object.assign(document.createElement('a'), { href: url, download: `floodguard-incidents.${format}` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsg('Downloaded.');
    } catch (x) { setMsg(x.message || 'Export failed.'); }
  };
  return <form className="card" onSubmit={submit}><h1>Export reports</h1>
    <label>From<input type="date" name="from" /></label><label>To<input type="date" name="to" /></label>
    {[['category', CATS], ['severity', LEVELS], ['status', STATUSES]].map(([k, l]) => <select name={k} key={k}><option value="">All {k}</option>{options(l)}</select>)}
    <button value="xlsx">Download Excel</button> <button value="pdf">Download PDF</button><p role="status">{msg}</p></form>;
}
