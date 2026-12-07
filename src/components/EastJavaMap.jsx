import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import jatimGeo from '../data/jatim38.json';
import neighborsGeo from '../data/neighbors.json';
import { CLUSTER_META, JATIM_38_REGIONS, TOP_5_PRIORITY } from '../data/sorghumData';
import { RotateCcw } from 'lucide-react';

const DEFAULT_CENTER = [-7.65, 112.65];
const DEFAULT_ZOOM = 8;

export default function EastJavaMap({
  clusterFilter,
  selectedGid,
  onSelectRegion,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const geoLayerRef = useRef(null);
  const markersLayerRef = useRef(null);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 7,
      maxZoom: 11,
      zoomControl: true,
      attributionControl: true,
      zoomSnap: 0.25,
    });

    // Subtle Neighboring Land Polygons (guarantees zero blank canvas even offline)
    L.geoJSON(neighborsGeo, {
      interactive: false,
      style: {
        fillColor: '#F8FAFC',
        fillOpacity: 1,
        color: '#CBD5E1',
        weight: 0.8,
      },
    }).addTo(map);

    // CartoDB Positron clean light basemap labels/roads
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
      opacity: 0.65,
    }).addTo(map);

    // Fit tightly to East Java mainland + Madura bounds (excluding tiny far-east Kangean islands in initial framing)
    map.fitBounds(
      [
        [-8.78, 110.90],
        [-6.82, 114.55],
      ],
      { padding: [8, 8] }
    );

    mapInstanceRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Render / update East Java 38 Kabupaten/Kota Choropleth + Top-5 Priority Pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (geoLayerRef.current) {
      geoLayerRef.current.remove();
    }
    if (markersLayerRef.current) {
      markersLayerRef.current.remove();
    }

    const getFeatureStyle = (feature, isHovered = false) => {
      const gid = feature.properties.gid;
      const info = JATIM_38_REGIONS[gid];
      const cluster = info ? CLUSTER_META[info.cluster] : CLUSTER_META.lumbung;
      const matchesFilter = clusterFilter === 'all' || info?.cluster === clusterFilter;
      const isSelected = selectedGid === gid;

      return {
        fillColor: cluster.mapColor,
        fillOpacity: !matchesFilter ? 0.14 : isSelected ? 0.92 : isHovered ? 0.86 : 0.74,
        color: isSelected ? '#0F172A' : isHovered ? '#1E293B' : '#FFFFFF',
        weight: isSelected ? 2.2 : isHovered ? 1.6 : 0.9,
      };
    };

    const geoLayer = L.geoJSON(jatimGeo, {
      style: (feature) => getFeatureStyle(feature, false),
      onEachFeature: (feature, layer) => {
        const gid = feature.properties.gid;
        const info = JATIM_38_REGIONS[gid];
        if (!info) return;
        const cluster = CLUSTER_META[info.cluster];

        const tooltipHtml = `
          <div style="min-width: 195px; max-width: 240px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px;">
              <span style="font-weight:600; font-size:12px; color:#0F172A;">${info.name}</span>
              <span style="font-size:10px; font-weight:600; padding:1px 6px; border-radius:9999px; background:${cluster.bgColor}; color:${cluster.textColor}; border:1px solid ${cluster.borderColor};">
                ${cluster.shortLabel}
              </span>
            </div>
            <div style="display:grid; grid-template-columns:auto 1fr; gap:2px 8px; font-size:11px; color:#475569; margin-bottom:5px; font-variant-numeric:tabular-nums;">
              <span style="color:#64748B;">Skor SRRI:</span>
              <strong style="color:#0F172A;">${info.srri}</strong>
              <span style="color:#64748B;">Penyakit:</span>
              <em style="color:#0F172A; font-style:italic;">${info.disease}</em>
            </div>
            <div style="font-size:10.5px; line-height:1.35; color:#475569; border-top:1px solid #E2E8F0; padding-top:4px;">
              ${info.policy}
            </div>
          </div>
        `;

        layer.bindTooltip(tooltipHtml, {
          sticky: true,
          direction: 'auto',
          className: 'srri-map-tooltip',
          opacity: 1,
        });

        layer.on({
          mouseover: (e) => {
            const target = e.target;
            target.setStyle(getFeatureStyle(feature, true));
            target.bringToFront();
          },
          mouseout: (e) => {
            const target = e.target;
            target.setStyle(getFeatureStyle(feature, false));
          },
          click: () => {
            onSelectRegion(gid);
          },
        });
      },
    }).addTo(map);

    // Add numbered priority pins on Top-5 SRRI regions for instant academic readability
    const markersGroup = L.layerGroup();
    const centroidByGid = {};
    jatimGeo.features.forEach((f) => {
      centroidByGid[f.properties.gid] = f.properties.centroid;
    });

    TOP_5_PRIORITY.forEach((item) => {
      const coords = centroidByGid[item.gid];
      if (!coords) return;
      const matchesFilter = clusterFilter === 'all' || item.cluster === clusterFilter;
      if (!matchesFilter) return;

      const isSelected = selectedGid === item.gid;
      const badgeBg = item.cluster === 'pilot' ? '#BE123C' : '#B45309';

      const icon = L.divIcon({
        className: 'priority-pin-icon',
        iconSize: [20, 20],
        iconAnchor: [10, 10],
        html: `<div style="
          width:20px;
          height:20px;
          border-radius:9999px;
          background:${isSelected ? '#0F172A' : badgeBg};
          color:#FFFFFF;
          border:1.5px solid #FFFFFF;
          font-size:10px;
          font-weight:700;
          display:flex;
          align-items:center;
          justify-content:center;
          font-variant-numeric:tabular-nums;
          box-shadow:0 1px 3px rgba(15,23,42,0.25);
        ">${item.rank}</div>`,
      });

      const marker = L.marker(coords, { icon });
      marker.on('click', () => onSelectRegion(item.gid));
      markersGroup.addLayer(marker);
    });

    markersGroup.addTo(map);
    geoLayerRef.current = geoLayer;
    markersLayerRef.current = markersGroup;
  }, [clusterFilter, selectedGid, onSelectRegion]);

  const handleResetView = () => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [-8.78, 110.90],
        [-6.82, 114.55],
      ],
      { padding: [8, 8] }
    );
  };

  const selectedInfo = selectedGid ? JATIM_38_REGIONS[selectedGid] : null;
  const selectedCluster = selectedInfo ? CLUSTER_META[selectedInfo.cluster] : null;

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden border border-[#E2E8F0] bg-[#EEF2F6]">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Top-Right Reset Map View Button */}
      <button
        type="button"
        onClick={handleResetView}
        title="Reset tampilan peta Jawa Timur"
        className="absolute top-2.5 right-2.5 z-[400] bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] rounded-lg px-2.5 py-1 text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
      >
        <RotateCcw className="w-3 h-3 text-[#64748B]" />
        <span>Reset Peta</span>
      </button>

      {/* Bottom-Left Active Region Mini Readout */}
      {selectedInfo && selectedCluster && (
        <div className="absolute bottom-2.5 left-2.5 z-[400] bg-[#FFFFFF]/95 border border-[#E2E8F0] rounded-lg px-3 py-2 max-w-[305px]">
          <div className="flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: selectedCluster.mapColor }}
            />
            <span className="text-[12px] font-semibold text-[#0F172A] truncate">
              {selectedInfo.name}
            </span>
            <span className="text-[11px] font-semibold text-[#0F172A] tabular-nums ml-auto">
              SRRI {selectedInfo.srri}
            </span>
          </div>
          <div className="text-[11px] text-[#475569] mt-0.5 truncate">
            Risiko dominan: <i className="text-[#0F172A]">{selectedInfo.disease}</i> ·{' '}
            <span>{selectedCluster.label}</span>
          </div>
        </div>
      )}

      {/* Bottom-Right Crisp Legend Card */}
      <div className="absolute bottom-2.5 right-2.5 z-[400] bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg px-3 py-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
          Klaster Wilayah (N=38)
        </div>
        <div className="space-y-1 text-[11px] text-[#0F172A] tabular-nums">
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#E11D48] inline-block" />
              <span>Pilot Sorgum Utama</span>
            </span>
            <span className="font-semibold text-[#475569]">(5)</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#D97706] inline-block" />
              <span>Waspada/Transisi</span>
            </span>
            <span className="font-semibold text-[#475569]">(15)</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#059669] inline-block" />
              <span>Lumbung Pangan</span>
            </span>
            <span className="font-semibold text-[#475569]">(18)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
