import { useEffect, useState } from 'react';
import { api } from './api';
import { useAuth } from '../context/AuthContext';
export default function useIncidents() {
  const { user } = useAuth();
  const [list, setList] = useState([]), [error, setError] = useState('');
  useEffect(() => { api(user.role === 'citizen' ? '/incidents/my-reports' : '/manage/incidents').then(setList).catch(e => setError(e.message)); }, [user.role]);
  return { list, error };
}
