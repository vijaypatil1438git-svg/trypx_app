import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css'; // 1. CRUCIAL CSS IMPORT

// 🛑 MANDATORY FIX: Leaflet Icon Configuration 🛑
// This resolves the common issue of marker icons failing to load in modern bundlers.
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;
// ------------------------------------------------------------------

// 🔑 Your Mapbox Credentials and Style URL
// ⚠️ Replace with process.env.REACT_APP_MAPBOX_TOKEN in production
const MAPBOX_ACCESS_TOKEN = "pk.eyJ1IjoibWVycmlsbGdvbnNhbHZlcyIsImEiOiJjajN6ampkbzcwM3VxMzJyemR5Y2dqdTZuIn0.EGosEkXFJM5K_82Vy0XuCA";

// Construct the Mapbox Tile URL
const MAPBOX_TILE_URL = 
  "https://api.mapbox.com/styles/v1/merrillgonsalves/cjfk0y5skg2jl2rs5ryem3jyt/tiles/{z}/{x}/{y}?access_token=" + MAPBOX_ACCESS_TOKEN;

// --- Map Properties ---
const initialCenter = [10.1551836, 76.3902721]; 
const initialZoom = 14; 

// --- Helper Component to Force Recalculation ---
// This prevents the map from collapsing due to timing or CSS conflicts.
const MapInitializer = ({ center, zoom }) => {
  const map = useMap(); 
  useEffect(() => {
    map.invalidateSize(); // Forces Leaflet to recalculate the container size
    setTimeout(() => { map.setView(center, zoom); }, 100); 
  }, [map, center, zoom]);
  return null;
}
// -------------------------------------------------

export const MapComponent = () => {
  return (
    // Uses the CSS class defined in your App.css for guaranteed sizing
    <div className="map-container-wrapper"> 
      <MapContainer 
        center={initialCenter} 
        zoom={initialZoom} 
        scrollWheelZoom={true} 
        style={{ height: '100%', width: '100%' }} // MapContainer fills the parent
      >
        
        {/* Adds the size recalculation logic */}
        <MapInitializer center={initialCenter} zoom={initialZoom} /> 

        {/* Your custom Mapbox TileLayer */}
        <TileLayer
          url={MAPBOX_TILE_URL}
          attribution='Map data &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Imagery © <a href="https://www.mapbox.com/">Mapbox</a>'
          maxZoom={18} 
        />
        
        <Marker position={initialCenter}>
          <Popup>Your Mapbox Location</Popup>
        </Marker>

      </MapContainer>
    </div>
  );
}