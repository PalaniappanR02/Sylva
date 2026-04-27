
'use client';

import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { PlantScan } from '@/app/page';

// Fix for default marker icons in Next.js
const customIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface BioMapProps {
  scans: PlantScan[];
}

const BioMap: React.FC<BioMapProps> = ({ scans }) => {
  const center: [number, number] = scans.length > 0 && scans[0].latitude && scans[0].longitude
    ? [scans[0].latitude, scans[0].longitude]
    : [20, 0]; // Default to a more global view if no scans

  return (
    <div className="h-full w-full relative group">
      <MapContainer 
        center={center} 
        zoom={scans.length > 0 ? 12 : 3} 
        className="h-full w-full"
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        {scans.map((scan) => (
          scan.latitude && scan.longitude && (
            <Marker 
              key={scan.id} 
              position={[scan.latitude, scan.longitude]}
              icon={customIcon}
            >
              <Popup className="custom-popup">
                <div className="flex flex-col space-y-2 p-1 max-w-[200px]">
                  <img 
                    src={scan.imageUrl} 
                    alt={scan.commonName} 
                    className="w-full h-24 object-cover rounded-md mb-2"
                  />
                  <h3 className="font-bold text-sm leading-tight text-white">{scan.commonName}</h3>
                  <p className="text-[10px] italic text-white/60">{scan.scientificName}</p>
                  <div className="flex items-center space-x-1 mt-1">
                    <span className={`w-2 h-2 rounded-full ${scan.conservationStatus.toLowerCase().includes('least') ? 'bg-green-500' : 'bg-yellow-500'}`} />
                    <span className="text-[9px] font-semibold uppercase text-accent">{scan.conservationStatus}</span>
                  </div>
                  {scan.locationName && (
                    <p className="text-[9px] text-muted-foreground border-t border-white/10 pt-1 mt-1">
                      {scan.locationName}
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        ))}
      </MapContainer>
    </div>
  );
};

export default BioMap;
