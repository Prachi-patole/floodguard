export async function api(path, method = 'GET', body) {
  const form = body instanceof FormData;
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body && !form && { 'Content-Type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed. Is the server running?');
  return data;
}
export const values = e => Object.fromEntries(new FormData(e.target));
