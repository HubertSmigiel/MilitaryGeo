import { MilitaryType, MILITARY_TYPES, MILITARY_LABELS } from "./militaryUtils";
import { useEffect, useState, useRef } from "react";
import { GeoJSON, useMap } from "react-leaflet";
import axios from "axios";
import osmtogeojson from "osmtogeojson";
import L from "leaflet";

// Definicja typów obiektów wojskowych
type MilitaryType =
  | "barracks"
  | "naval_base"
  | "airfield"
  | "training_area"
  | "bunker"
  | "range"
  | "danger_area";

// Typ danych GeoJSON
type GeoJSONData = any; // Używamy any dla uproszczenia, lub GeoJSON.FeatureCollection

// Lista dostępnych typów do przełączania
const MILITARY_TYPES: MilitaryType[] = [
  "barracks",
  "naval_base",
  "airfield",
  "training_area",
  "bunker",
  "range",
  "danger_area",
];

// Polskie etykiety dla przycisków
const MILITARY_LABELS: Record<MilitaryType, string> = {
  barracks: "Koszary",
  naval_base: "Baza morska",
  airfield: "Lotnisko",
  training_area: "Poligon",
  bunker: "Bunkier",
  range: "Strzelnica",
  danger_area: "Strefa niebezp.",
};

export default function MilitaryOSMLayer() {
  // Stan przechowujący wybrany typ (domyślnie: koszary)
  const [militaryType, setMilitaryType] = useState<MilitaryType>("barracks");
  // Stan przechowujący pobrane dane mapowe
  const [data, setData] = useState<GeoJSONData | null>(null);
  // Stan ładowania (czy kręciołek ma się pokazywać)
  const [loading, setLoading] = useState<boolean>(false);
  
  const layerRef = useRef<L.GeoJSON | null>(null);
  const map = useMap();

  // Funkcja pobierająca dane z Overpass API
  const fetchData = async (type: MilitaryType) => {
    setLoading(true);
    setData(null);

    // Zapytanie w języku Overpass QL (szukamy w Polsce "PL")
    const query = `
      [out:json][timeout:60];
      area["ISO3166-1"="PL"]->.a;
      (
        way["military"="${type}"](area.a);
        relation["military"="${type}"](area.a);
      );
      out geom;
    `;

    const requestUrl = "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(query);

    try {
      // Wykonanie zapytania
      const res = await axios.get(requestUrl);
      // Konwersja surowych danych OSM na GeoJSON
      const geojson = osmtogeojson(res.data);
      setData(geojson);
    } catch (e) {
      console.error("Błąd Overpass:", e);
      alert("Nie udało się pobrać danych. Spróbuj ponownie później.");
    } finally {
      setLoading(false);
    }
  };

  // Uruchom pobieranie gdy zmieni się typ wojska
  useEffect(() => {
    fetchData(militaryType);
  }, [militaryType]);

  // Dopasuj widok mapy do pobranych danych
  useEffect(() => {
    if (!data || !layerRef.current) return;
    // Czekamy chwilę, aż warstwa się zrenderuje
    setTimeout(() => {
        try {
            const bounds = layerRef.current?.getBounds();
            if (bounds && bounds.isValid()) {
                map.fitBounds(bounds, { animate: true });
            }
        } catch (err) {
            console.log("Błąd dopasowania widoku", err);
        }
    }, 100);
  }, [data, map]);

  return (
    <>
      {/* LOADER - Ekran ładowania */}
      {loading && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            background: "rgba(0,0,0,0.5)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "white",
            fontSize: "24px",
            fontWeight: "bold",
          }}
        >
          Ładowanie: {MILITARY_LABELS[militaryType]}...
        </div>
      )}

      {/* PANEL PRZYCISKÓW */}
      <div
        style={{
          position: "absolute",
          top: "20px",
          right: "20px", // Przeniosłem na prawą stronę, żeby nie zasłaniało zoomu
          zIndex: 1000, // Zwiększony z-index, żeby przyciski działały
          background: "rgba(255,255,255,0.9)",
          padding: "10px",
          borderRadius: "8px",
          boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
          maxWidth: "300px",
          maxHeight: "80vh",
          overflowY: "auto"
        }}
      >
        <div style={{ fontWeight: "bold", marginBottom: "6px" }}>
          Typ obiektu wojskowego:
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
            {MILITARY_TYPES.map((type) => (
            <button
                key={type}
                onClick={() => setMilitaryType(type)}
                title={`Pokaż ${MILITARY_LABELS[type]}`}
                style={{
                padding: "6px 10px",
                borderRadius: "6px",
                border: "1px solid #555",
                background: type === militaryType ? "#c62828" : "#eee",
                color: type === militaryType ? "#fff" : "#000",
                cursor: "pointer",
                flex: "1 0 40%"
                }}
            >
                {MILITARY_LABELS[type] || type}
            </button>
            ))}
        </div>
      </div>

      {/* WARSTWA GEOJSON NA MAPIE */}
      {data && (
        <GeoJSON
          key={militaryType} // Klucz wymusza przerysowanie warstwy przy zmianie typu
          data={data}
          ref={layerRef}
          style={() => ({
            color: "#ff0000",
            weight: 2,
            opacity: 1,
            fillColor: "#ff0000",
            fillOpacity: 0.45,
          })}
        />
      )}
    </>
  );
}