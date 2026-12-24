import { createRoot } from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import './styles/global.css';
import { AuthProvider } from './context/AuthContext';
import App from './App';
createRoot(document.getElementById('root')).render(<AuthProvider><App /></AuthProvider>);
