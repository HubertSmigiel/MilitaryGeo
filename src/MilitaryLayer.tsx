import { useEffect, useState, useRef } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import axios from "axios";
import osmtogeojson from "osmtogeojson";
import L from "leaflet";

// IMPORTY (Naprawione, żeby nie było błędów)
import type { MilitaryType } from "./militaryUtils";
import { MILITARY_TYPES, MILITARY_LABELS } from "./militaryUtils";
import "./MilitaryLayer.css";

// Definicja typu rozszerzonego o "all"
type ExtendedMilitaryType = MilitaryType | "all";

export default function MilitaryOSMLayer() {
  const [militaryType, setMilitaryType] = useState<ExtendedMilitaryType>("barracks");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);

  // Stan stylów warstwy (Panel prawy dolny)
  const [layerStyle, setLayerStyle] = useState({
    color: "#ff0000",
    weight: 2,
    opacity: 0.5
  });

  const layerRef = useRef<L.GeoJSON | null>(null);
  const map = useMap();

  const fetchData = async (type: ExtendedMilitaryType) => {
    setLoading(true);
    setData(null);

    let query = "";
    if (type === "all") {
      query = `
        [out:json][timeout:60];
        area["ISO3166-1"="PL"]->.a;
        (
          way["military"](area.a);
          relation["military"](area.a);
        );
        out geom;
      `;
    } else {
      query = `
        [out:json][timeout:60];
        area["ISO3166-1"="PL"]->.a;
        (
          way["military"="${type}"](area.a);
          relation["military"="${type}"](area.a);
        );
        out geom;
      `;
    }

    const requestUrl = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query);

    try {
      const res = await axios.get(requestUrl);
      const geojson = osmtogeojson(res.data);
      setData(geojson);
    } catch (e) {
      console.error("Błąd Overpass:", e);
      // alert("Błąd pobierania danych..."); // WYŁĄCZONE, ŻEBY NIE MĘCZYŁO
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(militaryType);
  }, [militaryType]);

  useEffect(() => {
    if (!data || !layerRef.current) return;
    setTimeout(() => {
        try {
            const bounds = layerRef.current?.getBounds();
            if (bounds && bounds.isValid()) map.fitBounds(bounds, { animate: true });
        } catch(e) {}
    }, 100);
  }, [data, map]);

  // TUTAJ JEST WYGLĄD (HTML) - SPRAWDŹ CZY MASZ TĘ CZĘŚĆ
  return (
    <>
      {/* LOADER */}
      {loading && (
        <div className="loader-overlay">
          Ładowanie: {militaryType === "all" ? "Wszystkie warstwy" : MILITARY_LABELS[militaryType as MilitaryType]}...
        </div>
      )}

      {/* GÓRNY PANEL: PRZYCISKI */}
      <div className="top-panel">
        <div className="panel-title">Wybierz typ obiektu:</div>
        <div className="buttons-grid">
          {MILITARY_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => setMilitaryType(type)}
              className={`military-btn ${type === militaryType ? "active" : ""}`}
              style={{
                background: type === militaryType ? "#c62828" : "#eee",
                color: type === militaryType ? "#fff" : "#000"
              }}
            >
              {MILITARY_LABELS[type]}
            </button>
          ))}
          <button
            onClick={() => setMilitaryType("all")}
            className="military-btn"
            style={{ 
                background: militaryType === "all" ? "#000" : "#eee",
                color: militaryType === "all" ? "#fff" : "#000",
                fontWeight: "bold"
            }}
          >
            Pokaż wszystkie
          </button>
        </div>
      </div>

      {/* LEGENDA (LEWY DOLNY RÓG) */}
      <div className="legend-panel">
        <div className="panel-title">Legenda</div>
        <div>
            <strong>Typ:</strong> {militaryType === "all" ? "Wszystkie obiekty" : MILITARY_LABELS[militaryType as MilitaryType]}
        </div>
        <div style={{ marginTop: "5px" }}>
            <strong>Liczba obiektów:</strong> {data ? data.features.length : 0}
        </div>
      </div>

      {/* PANEL STYLÓW (PRAWY DOLNY RÓG) */}
      <div className="style-panel">
        <div className="panel-title">Ustawienia stylu</div>
        <div className="style-control">
            <label>Kolor:</label>
            <input 
                type="color" 
                value={layerStyle.color}
                onChange={(e) => setLayerStyle({...layerStyle, color: e.target.value})}
            />
        </div>
        <div className="style-control">
            <label>Grubość: {layerStyle.weight}px</label>
            <input 
                type="range" min="1" max="10" step="1"
                value={layerStyle.weight}
                onChange={(e) => setLayerStyle({...layerStyle, weight: Number(e.target.value)})}
            />
        </div>
        <div className="style-control">
            <label>Przezroczystość: {Math.round(layerStyle.opacity * 100)}%</label>
            <input 
                type="range" min="0" max="1" step="0.1"
                value={layerStyle.opacity}
                onChange={(e) => setLayerStyle({...layerStyle, opacity: Number(e.target.value)})}
            />
        </div>
      </div>

      {/* WARSTWA GEOJSON */}
      {data && (
        <GeoJSON
          key={militaryType}
          data={data}
          ref={layerRef}
          style={() => ({
            color: layerStyle.color,
            weight: layerStyle.weight,
            opacity: 1,
            fillColor: layerStyle.color,
            fillOpacity: layerStyle.opacity,
          })}
        />
      )}
    </>
  );
}