'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/** Live driver position on an OpenStreetMap map. */
export default function DriverMap({ lat, lng }: { lat: number; lng: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.CircleMarker | null>(null);
  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: false, attributionControl: true }).setView([lat, lng], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map.current);
    marker.current = L.circleMarker([lat, lng], { radius: 11, color: '#fff', weight: 3, fillColor: '#2f6fb0', fillOpacity: 1 }).addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { marker.current?.setLatLng([lat, lng]); map.current?.panTo([lat, lng]); }, [lat, lng]);
  return <div ref={el} className="h-56 overflow-hidden rounded-2xl border border-line" aria-label="Standort des Fahrers" />;
}
