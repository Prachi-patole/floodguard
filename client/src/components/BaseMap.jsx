import { MapContainer, TileLayer } from 'react-leaflet';
export default function BaseMap({ children }) {
  return <MapContainer center={[19.076, 72.8777]} zoom={11}>
    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />{children}
  </MapContainer>;
}
