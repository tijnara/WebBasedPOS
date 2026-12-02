// src/components/owner/AddressMapPicker.jsx
import React, { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { APPLE_GREEN_HEX } from './operatingHoursUtils';

export const DEFAULT_COORDS = { lat: 14.5794, lng: 121.0359 };

export function buildGoogleMapsUrl(address, coords) {
    const cleanAddr = String(address || '').trim();
    if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number') {
        return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${coords.lat},${coords.lng}`
        )}`;
    }
    if (!cleanAddr) return null;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanAddr)}`;
}

export async function reverseGeocodeCoords(lat, lng) {
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
                lat
            )}&lon=${encodeURIComponent(lng)}`,
            { headers: { Accept: 'application/json' } }
        );
        if (!res.ok) return null;
        const json = await res.json();
        return json?.display_name || null;
    } catch {
        return null;
    }
}

export async function searchAddressCoords(query) {
    const q = String(query || '').trim();
    if (!q) return null;
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(
                q
            )}`,
            { headers: { Accept: 'application/json' } }
        );
        if (!res.ok) return null;
        const list = await res.json();
        if (!Array.isArray(list) || list.length === 0) return null;
        const first = list[0];
        return {
            lat: Number(first.lat),
            lng: Number(first.lon),
            displayName: first.display_name || q,
        };
    } catch {
        return null;
    }
}

export default function AddressMapPicker({
                                             coords,
                                             onSelectCoords,
                                             accentColor = APPLE_GREEN_HEX,
                                         }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const onSelectRef = useRef(onSelectCoords);
    onSelectRef.current = onSelectCoords;

    useEffect(() => {
        let cancelled = false;

        async function initMap() {
            if (typeof window === 'undefined' || !containerRef.current) return;
            try {
                const L = (await import('leaflet')).default;
                if (cancelled || !containerRef.current) return;

                const startLat = coords?.lat ?? DEFAULT_COORDS.lat;
                const startLng = coords?.lng ?? DEFAULT_COORDS.lng;

                if (!mapRef.current) {
                    const map = L.map(containerRef.current, {
                        center: [startLat, startLng],
                        zoom: 15,
                    });
                    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                        attribution: '&copy; OpenStreetMap contributors',
                        maxZoom: 19,
                    }).addTo(map);

                    const marker = L.circleMarker([startLat, startLng], {
                        radius: 9,
                        color: '#ffffff',
                        weight: 2.5,
                        fillColor: accentColor,
                        fillOpacity: 0.95,
                    }).addTo(map);

                    map.on('click', (e) => {
                        const next = { lat: e.latlng.lat, lng: e.latlng.lng };
                        marker.setLatLng([next.lat, next.lng]);
                        onSelectRef.current?.(next);
                    });

                    mapRef.current = map;
                    markerRef.current = marker;
                }
            } catch {
                // Fallback handled by search & Google Maps link
            }
        }

        initMap();

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
                markerRef.current = null;
            }
        };
    }, [accentColor]);

    useEffect(() => {
        if (!coords || !mapRef.current || !markerRef.current) return;
        markerRef.current.setLatLng([coords.lat, coords.lng]);
        mapRef.current.setView([coords.lat, coords.lng], Math.max(mapRef.current.getZoom(), 15));
    }, [coords?.lat, coords?.lng]);

    return (
        <div className="space-y-1.5">
            <div
                ref={containerRef}
                className="w-full h-48 rounded-xl overflow-hidden border border-slate-700 bg-slate-950"
            />
            <p className="text-[11px] text-slate-400">
                Click anywhere on the map to drop the pin and auto-fill the address, or open directly in Google Maps.
            </p>
        </div>
    );
}