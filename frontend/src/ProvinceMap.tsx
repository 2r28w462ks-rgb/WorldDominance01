import { useState } from "react";

type Props = { countryName: string; atWar: boolean };
const regions = [
  { id: "capital", name: "Столичный округ", kind: "Столица", x: 185, y: 120, points: "185,80 265,82 292,130 260,176 185,170 155,128" },
  { id: "northwest", name: "Северо-запад", kind: "Промышленность", x: 105, y: 95, points: "35,55 155,45 185,80 155,128 90,145 45,110" },
  { id: "north", name: "Северный край", kind: "Ресурсы", x: 265, y: 48, points: "155,45 285,25 335,65 292,130 265,82 185,80" },
  { id: "northeast", name: "Северо-восток", kind: "Ресурсы", x: 365, y: 102, points: "335,65 455,48 495,112 425,160 365,145 292,130" },
  { id: "west", name: "Западный регион", kind: "Торговля", x: 70, y: 205, points: "45,110 90,145 155,128 185,170 155,245 80,265 25,210" },
  { id: "central", name: "Центральный регион", kind: "Индустрия", x: 235, y: 215, points: "185,170 260,176 292,130 365,145 355,230 280,265 155,245" },
  { id: "east", name: "Восточный регион", kind: "Логистика", x: 410, y: 220, points: "365,145 425,160 495,112 525,215 465,275 355,230" },
  { id: "southwest", name: "Юго-запад", kind: "Сельское хозяйство", x: 95, y: 325, points: "25,210 80,265 155,245 180,330 125,385 45,355" },
  { id: "south", name: "Южный край", kind: "Сельское хозяйство", x: 250, y: 335, points: "155,245 280,265 355,230 365,330 300,385 180,330" },
  { id: "southeast", name: "Юго-восток", kind: "Пограничье", x: 430, y: 340, points: "355,230 465,275 525,215 545,335 470,385 365,330" },
  { id: "coast", name: "Приморье", kind: "Порт", x: 555, y: 160, points: "495,112 555,85 585,165 545,215 525,215" },
  { id: "frontier", name: "Пограничный округ", kind: "Фронтир", x: 555, y: 300, points: "465,275 525,215 545,215 545,335 470,385" },
];
export default function ProvinceMap({ countryName, atWar }: Props) {
  const [selected, setSelected] = useState("capital");
  const [zoom, setZoom] = useState(1);
  const current = regions.find(r => r.id === selected) || regions[0];
  return <div className="province-map-shell">
    <div className="province-map-toolbar"><div><span className="province-map-kicker">ПОЛИТИЧЕСКАЯ КАРТА · ПРОВИНЦИИ</span><strong>{countryName}</strong></div><div className="province-zoom"><button type="button" onClick={()=>setZoom(z=>Math.min(1.7,Number((z+0.15).toFixed(2))))} aria-label="Приблизить">＋</button><button type="button" onClick={()=>setZoom(z=>Math.max(1,Number((z-0.15).toFixed(2))))} aria-label="Отдалить">−</button></div></div>
    <div className="province-map-viewport"><svg viewBox="0 0 620 430" role="img" aria-label={"Схематичная карта провинций государства "+countryName}><defs><pattern id="province-grid-pattern" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#b9b08a" strokeOpacity=".10" strokeWidth="1"/></pattern><filter id="province-shadow"><feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#07100e" floodOpacity=".35"/></filter></defs><rect width="620" height="430" fill="url(#province-grid-pattern)"/><g transform={`translate(${310*(1-zoom)} ${215*(1-zoom)}) scale(${zoom})`} filter="url(#province-shadow)">{regions.map((r,i)=><g key={r.id} onClick={()=>setSelected(r.id)} style={{cursor:"pointer"}}><polygon points={r.points} fill={selected===r.id?"#c5a96b":atWar&&r.id==="frontier"?"#9a5c4d":["#657d68","#7d8967","#788b78","#8b8061"][i%4]} stroke={selected===r.id?"#f1dfaa":"#c7bd98"} strokeWidth={selected===r.id?3:2} strokeLinejoin="round"/>{zoom>=1.18&&<text x={r.x} y={r.y} textAnchor="middle" fill={selected===r.id?"#17251e":"#f2ebd5"} fontSize={zoom>1.4?11:9} fontWeight="700" pointerEvents="none">{r.name}</text>}</g>)}</g><text x="22" y="405" fill="#b9b08a" fontSize="10" letterSpacing="2">WORLD DOMINANCE · STRATEGIC ATLAS</text></svg></div>
    <div className="province-map-legend"><span><i className="legend-controlled"/>Под контролем</span><span><i className="legend-selected"/>Выбрана</span>{atWar&&<span><i className="legend-front"/>Зона конфликта</span>}</div>
    <article className="province-detail"><div><span className="province-map-kicker">ВЫБРАННАЯ ПРОВИНЦИЯ</span><h4>{current.name}</h4><p>{current.kind} · {countryName}</p></div><span className="province-status">● Под контролем</span></article>
    <p className="province-map-note">Гибридный режим: названия появляются при приближении. Это игровая схема регионов, не точные административные границы. Географическую привязку и реальные границы провинций добавим следующим картографическим этапом.</p>
  </div>;
}
