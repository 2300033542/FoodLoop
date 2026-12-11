import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const defaultIcon = L.divIcon({
  className: 'foodloop-map-pin',
  html: '<div style="width:16px;height:16px;border-radius:9999px;background:#15803D;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

export function PickupMap({ coordinates, areaLabel }) {
  if (!coordinates || typeof coordinates.lat !== 'number' || typeof coordinates.lng !== 'number') {
    return null;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <MapContainer
        center={[coordinates.lat, coordinates.lng]}
        zoom={14}
        scrollWheelZoom={false}
        className="h-56 w-full z-0"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={[coordinates.lat, coordinates.lng]} icon={defaultIcon}>
          <Popup>{areaLabel || 'Pickup Location'}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
