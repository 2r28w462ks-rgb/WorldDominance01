import { useEffect, useMemo, useState } from "react";

type Props = { countryName: string; countryCode?: string; atWar: boolean };
type Position = [number, number, ...number[]];
type GeoFeature = {
  type: "Feature";
  properties?: Record<string, unknown>;
  geometry: { type: "Polygon" | "MultiPolygon"; coordinates: Position[][] | Position[][][] };
};
type GeoCollection = { type: "FeatureCollection"; features: GeoFeature[] };
type BoundaryMetadata = { simplifiedGeometryGeoJSON?: string; gjDownloadURL?: string };
type Region = { id: string; name: string; kind: string; path: string; center: [number, number] };

const isoByCountry: Record<string, string> = {
  ru: "RUS", us: "USA", cn: "CHN", fr: "FRA", de: "DEU", jp: "JPN",
};
const palette = ["#71866f", "#829078", "#8d896b", "#6e8178", "#8a9279", "#777f68"];

function ringsOf(feature: GeoFeature): Position[][] {
  if (feature.geometry.type === "Polygon") return feature.geometry.coordinates as Position[][];
  return (feature.geometry.coordinates as Position[][][]).flat();
}

function makeRegions(data: GeoCollection): Region[] {
  const all = data.features.flatMap(feature => ringsOf(feature).flatMap(ring => ring));
  if (!all.length) return [];
  const longitudes = all.map(point => point[0]);
  const latitudes = all.map(point => point[1]);
  const minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes);
  const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes);
  const width = Math.max(maxLon - minLon, 0.01);
  const height = Math.max(maxLat - minLat, 0.01);
  const pad = 24, viewW = 620, viewH = 430;
  const scale = Math.min((viewW - pad * 2) / width, (viewH - pad * 2) / height);
  const offsetX = (viewW - width * scale) / 2;
  const offsetY = (viewH - height * scale) / 2;
  const project = (point: Position): [number, number] => [
    offsetX + (point[0] - minLon) * scale,
    viewH - offsetY - (point[1] - minLat) * scale,
  ];
  return data.features.map((feature, index) => {
    const rings = ringsOf(feature);
    const points = rings.flat();
    const projected = points.map(project);
    const center: [number, number] = projected.length
      ? [projected.reduce((sum, p) => sum + p[0], 0) / projected.length, projected.reduce((sum, p) => sum + p[1], 0) / projected.length]
      : [viewW / 2, viewH / 2];
    const path = rings.map(ring => {
      const coords = ring.map(project);
      return coords.map((point, i) => (i === 0 ? "M" : "L") + point[0].toFixed(1) + "," + point[1].toFixed(1)).join(" ") + " Z";
    }).join(" ");
    const props = feature.properties || {};
    const name = String(props.shapeName || props.shapeName_en || props.NAME_1 || props.name || "Регион " + (index + 1));
    const kind = String(props.shapeType || props.shapeType_en || "Административный регион");
    return { id: String(props.shapeISO || props.shapeID || name + "-" + index), name, kind, path, center };
  });
}

export default function ProvinceMap({ countryName, countryCode, atWar }: Props) {
  const [regions, setRegions] = useState<Region[]>([]);
  const [selected, setSelected] = useState("");
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const nameToCode: Record<string, string> = { "россия": "ru", "сша": "us", "соединенные штаты": "us", "китай": "cn", "франция": "fr", "германия": "de", "япония": "jp" };\n  const resolvedCode = countryCode || nameToCode[countryName.trim().toLowerCase()] || "ru";\n  const iso = isoByCountry[resolvedCode] || resolvedCode.toUpperCase();

  useEffect(() => {
    const controller = new AbortController();
    async function loadBoundaries() {
      setLoading(true); setError(""); setRegions([]); setSelected("");
      try {
        const metadataResponse = await fetch("https://www.geoboundaries.org/api/current/gbOpen/" + iso + "/ADM1/", { signal: controller.signal });
        if (!metadataResponse.ok) throw new Error("Не удалось получить сведения о границах страны.");
        const metadata = await metadataResponse.json() as BoundaryMetadata;
        const geoJsonUrl = metadata.simplifiedGeometryGeoJSON || metadata.gjDownloadURL;
        if (!geoJsonUrl) throw new Error("Для этой страны пока нет набора провинциальных границ.");
        const geoResponse = await fetch(geoJsonUrl, { signal: controller.signal });
        if (!geoResponse.ok) throw new Error("Не удалось загрузить географические данные.");
        const geoJson = await geoResponse.json() as GeoCollection;
        const parsed = makeRegions(geoJson);
        if (!parsed.length) throw new Error("В наборе данных не найдены регионы.");
        setRegions(parsed); setSelected(parsed[0].id);
      } catch (reason) {
        if (reason instanceof Error && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Ошибка загрузки карты.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadBoundaries();
    return () => controller.abort();
  }, [iso]);

  const current = useMemo(() => regions.find(region => region.id === selected) || regions[0], [regions, selected]);

  return <div className="province-map-shell">
    <div className="province-map-toolbar"><div><span className="province-map-kicker">АДМИНИСТРАТИВНАЯ КАРТА · ADM1</span><strong>{countryName}</strong></div><div className="province-zoom"><button type="button" onClick={() => setZoom(value => Math.min(3, Number((value + 0.2).toFixed(1))))} aria-label="Приблизить">＋</button><button type="button" onClick={() => setZoom(value => Math.max(1, Number((value - 0.2).toFixed(1))))} aria-label="Отдалить">−</button></div></div>
    <div className="province-map-viewport">
      {loading ? <div className="province-map-message">Загружаем реальные административные границы…</div> : error ? <div className="province-map-message province-map-error">{error}<small>Проверь подключение к интернету и попробуй открыть карту ещё раз.</small></div> : <svg viewBox="0 0 620 430" role="img" aria-label={"Карта административных регионов страны " + countryName}><defs><pattern id="province-grid-pattern" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#b9b08a" strokeOpacity=".10" strokeWidth="1"/></pattern><filter id="province-shadow"><feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#07100e" floodOpacity=".3"/></filter></defs><rect width="620" height="430" fill="url(#province-grid-pattern)"/><g transform={`translate(${310 * (1 - zoom)} ${215 * (1 - zoom)}) scale(${zoom})`} filter="url(#province-shadow)">{regions.map((region, index) => <g key={region.id} onClick={() => setSelected(region.id)} style={{ cursor: "pointer" }}><path d={region.path} fill={selected === region.id ? "#c5a96b" : palette[index % palette.length]} fillRule="evenodd" stroke={selected === region.id ? "#f5e5b7" : "#d0c5a2"} strokeWidth={selected === region.id ? 2.4 : 1.15} strokeLinejoin="round"/>{selected === region.id && <text x={region.center[0]} y={region.center[1]} textAnchor="middle" fill="#17251e" fontSize="10" fontWeight="800" pointerEvents="none">{region.name.length > 22 ? region.name.slice(0, 20) + "…" : region.name}</text>}</g>)}</g><text x="20" y="410" fill="#c6bd9c" fontSize="9">GEOBOUNDARIES · {iso} · ADM1</text></svg>}
    </div>
    {!loading && !error && <><div className="province-map-legend"><span><i className="legend-controlled"/>Административные регионы</span><span><i className="legend-selected"/>Выбранный регион</span>{atWar && <span><i className="legend-front"/>Страна находится в состоянии войны</span>}</div><article className="province-detail"><div><span className="province-map-kicker">ВЫБРАННЫЙ РЕГИОН</span><h4>{current?.name || "Регион не выбран"}</h4><p>{current?.kind || "Административная единица"} · {countryName}</p></div><span className="province-status">● {regions.length} регионов</span></article></>}
    <p className="province-map-note">{loading ? "Данные загружаются из открытого географического набора." : error ? "Реальные границы не загружены; схематическая карта не подменяет географические данные." : "Показаны реальные границы административных единиц первого уровня (ADM1). Источник: geoBoundaries; данные и лицензии различаются по странам."}</p>
  </div>;
}
