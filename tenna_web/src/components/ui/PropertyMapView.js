import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../../contexts/CurrencyContext';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, ArrowRight } from '@phosphor-icons/react';

// Known Kenyan Locations Map Coordinates
const LOCATION_COORDINATES = {
  nairobi: [-1.286389, 36.817223],
  kilimani: [-1.2974, 36.7865],
  westlands: [-1.2674, 36.8078],
  kileleshwa: [-1.2833, 36.7833],
  lavington: [-1.2833, 36.7667],
  karen: [-1.3197, 36.7065],
  mombasa: [-4.0435, 39.6682],
  nyali: [-4.0305, 39.7121],
  diani: [-4.2796, 39.5936],
  kisumu: [-0.0917, 34.7679],
  nakuru: [-0.3031, 36.0800],
  eldoret: [0.5143, 35.2698]
};

function getPropertyCoordinates(property, index) {
  if (property.latitude && property.longitude) {
    return [Number(property.latitude), Number(property.longitude)];
  }

  const loc = String(property.location || '').toLowerCase();
  for (const [key, coords] of Object.entries(LOCATION_COORDINATES)) {
    if (loc.includes(key)) {
      // Add slight jitter so overlapping points are distinct
      const jitterLat = (Math.sin(index * 13) * 0.008);
      const jitterLng = (Math.cos(index * 17) * 0.008);
      return [coords[0] + jitterLat, coords[1] + jitterLng];
    }
  }

  // Default Nairobi Central
  const jitterLat = (Math.sin(index * 7) * 0.012);
  const jitterLng = (Math.cos(index * 11) * 0.012);
  return [-1.286389 + jitterLat, 36.817223 + jitterLng];
}

export const PropertyMapView = ({ properties, selectedProperty, onSelectProperty }) => {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [-1.286389, 36.817223],
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    if (!properties || properties.length === 0) return;

    const bounds = L.latLngBounds([]);

    properties.forEach((p, idx) => {
      const coords = getPropertyCoordinates(p, idx);
      bounds.extend(coords);

      const isBnB = p.property_type === 'bnb' || p.listing_type === 'nightly';
      const formattedPrice = formatPrice(p.price);

      // Custom Leaflet DivIcon
      const priceLabel = formattedPrice.length > 12 ? formattedPrice.slice(0, 10) + '..' : formattedPrice;
      const customIcon = L.divIcon({
        className: 'rentchain-custom-pin',
        html: `
          <div style="
            background: #1E3A2F;
            color: #F0F5F2;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 800;
            font-family: inherit;
            border: 2px solid #2D5A47;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            white-space: nowrap;
            display: flex;
            align-items: center;
            gap: 4px;
            cursor: pointer;
            transition: transform 0.2s;
          ">
            <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #A3C9B6;"></span>
            <span>${priceLabel}</span>
          </div>
        `,
        iconSize: [80, 30],
        iconAnchor: [40, 15]
      });

      const marker = L.marker(coords, { icon: customIcon }).addTo(map);

      const pid = p.property_id || p.id;
      const img = p.images?.[0] || 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=400';

      const popupHtml = `
        <div style="font-family: inherit; width: 220px; padding: 2px;">
          <div style="height: 110px; width: 100%; border-radius: 10px; overflow: hidden; margin-bottom: 8px;">
            <img src="${img}" style="width: 100%; height: 100%; object-fit: cover;" />
          </div>
          <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: bold; color: #121614; line-height: 1.2;">${p.title}</h4>
          <p style="margin: 0 0 6px 0; font-size: 11px; color: #637069;">${p.location}</p>
          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #E2E8E4; padding-top: 6px;">
            <span style="font-weight: bold; font-size: 12px; color: #1E3A2F;">${formattedPrice}</span>
            <a href="/properties/${pid}" style="color: #1E3A2F; font-weight: bold; font-size: 11px; text-decoration: none; display: flex; align-items: center;">View &rarr;</a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      markersRef.current.push(marker);
    });

    if (properties.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    return () => {
      // cleanup on unmount
    };
  }, [properties, formatPrice]);

  return (
    <div className="w-full h-full min-h-[500px] rounded-3xl overflow-hidden border border-border shadow-xl relative z-0">
      <div ref={mapContainerRef} className="w-full h-full min-h-[500px]" />
    </div>
  );
};
