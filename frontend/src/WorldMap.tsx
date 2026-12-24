import { useEffect, useMemo, useState } from "react";
type Feature = { properties: Record<string,string>; geometry: { type:string; coordinates:any } };
type Props = { selectedCode:string; onSelect:(code:string,name:string)=>void };
const capitals=[["Вашингтон",.22,.36],["Оттава",.19,.22],["Мехико",.20,.48],["Бразилиа",.32,.69],["Буэнос-Айрес",.30,.81],["Лондон",.475,.30],["Париж",.49,.34],["Берлин",.51,.31],["Мадрид",.48,.38],["Рим",.515,.39],["Киев",.55,.32],["Москва",.62,.32],["Анкара",.56,.39],["Каир",.55,.48],["Абуджа",.50,.56],["Претория",.54,.75],["Пекин",.72,.39],["Нью-Дели",.67,.48],["Токио",.83,.42],["Сеул",.79,.41],["Джакарта",.76,.62],["Канберра",.83,.77],["Эр-Рияд",.60,.48],["Тегеран",.62,.42]] as const;
const palette=["#668b78","#8b9870","#9a8065","#6d8791","#9a8b68","#7b7895","#8a9b91","#9a766f","#6e927f","#a08d74","#75899a","#8d987d"];
function project(lon:number,lat:number){return [(lon+180)/360*1000,(90-lat)/180*500] as const;}
function ringPath(ring:any[]){return ring.map((p,i)=>{const q=project(p[0],p[1]);return (i?"L":"M")+q[0].toFixed(1)+","+q[1].toFixed(1)}).join(" ")+" Z";}
function pathFor(f:Feature){const g=f.geometry;if(g.type==="Polygon")return g.coordinates.map(ringPath).join(" ");if(g.type==="MultiPolygon")return g.coordinates.map((p:any[])=>p.map(ringPath).join(" ")).join(" ");return "";}
function hash(s:string){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
export default function WorldMap({selectedCode,onSelect}:Props){
 const [features,setFeatures]=useState<Feature[]>([]); const [error,setError]=useState(false);
 useEffect(()=>{fetch("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson").then(r=>{if(!r.ok)throw new Error("map");return r.json();}).then(d=>setFeatures(d.features||[])).catch(()=>setError(true));},[]);
 const cities=useMemo(()=>capitals,[]);
 return <div className="full-map-canvas"><svg className="country-map-svg" viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Политическая карта мира со странами"><defs><pattern id="oceanGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#9eb8b0" strokeOpacity=".09"/></pattern></defs><rect width="1000" height="500" fill="#152d35"/><rect width="1000" height="500" fill="url(#oceanGrid)"/>
 {features.map((f,i)=>{const name=f.properties.ADMIN||f.properties.name||"Страна";const code=f.properties.ISO_A3||f.properties.ADM0_A3||name;return <path key={code+i} d={pathFor(f)} fill={code===selectedCode?"#d0a85e":palette[hash(code)%palette.length]} stroke="#172c2c" strokeWidth=".8" className="country-shape" onClick={()=>onSelect(code,name)}><title>{name}</title></path>;})}
 {cities.map(c=><g key={c[0]} className="city-label" transform={"translate("+(c[1]*1000)+","+(c[2]*500)+")"}><circle r="2.8"/><text x="5" y="-4">{c[0]}</text></g>)}</svg>
 {features.length===0&&<div className="map-loading">{error?"Не удалось загрузить карту. Проверь подключение к интернету.":"Загружаем границы всех стран мира…"}</div>}<div className="map-attribution">Географические границы: Natural Earth · GeoJSON</div></div>;
}