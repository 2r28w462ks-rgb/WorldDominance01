import { useEffect, useMemo, useState } from "react";
import WorldMap from "./WorldMap";
import ProvinceMap from "./ProvinceMap";

declare global {
  interface Window {
    Telegram?: { WebApp?: { ready: () => void; expand: () => void; initDataUnsafe?: { user?: { first_name?: string; username?: string; id?: number } } } };
  }
}

type Tab = "world" | "history" | "online" | "profile";
type BuildingId = "factory" | "shipyard" | "infrastructure" | "research" | "barracks";
type Building = { id: BuildingId; name: string; icon: string; description: string; money: number; steel: number; manpower: number; income: number; production: string };
type Campaign = {
  id: string; title: string; countryId: string; date: string; scenario: string; turn: number;
  money: number; steel: number; manpower: number; stability: number;
  buildings: Record<BuildingId, number>; log: string[]; status: "active" | "finished"; countryName?: string; capital?: string; diplomacy?: Record<string, number>; armies?: number; wars?: string[]; trade?: string[]; alliances?: string[]; nonAggression?: string[]; units?: { infantry: number; tanks: number; ships: number }; provinces?: number;
};
const countries = [
  { id: "ru", name: "Россия", flag: "🇷🇺", capital: "Москва", region: "Евразия" },
  { id: "us", name: "США", flag: "🇺🇸", capital: "Вашингтон", region: "Северная Америка" },
  { id: "cn", name: "Китай", flag: "🇨🇳", capital: "Пекин", region: "Восточная Азия" },
  { id: "fr", name: "Франция", flag: "🇫🇷", capital: "Париж", region: "Европа" },
  { id: "de", name: "Германия", flag: "🇩🇪", capital: "Берлин", region: "Европа" },
  { id: "jp", name: "Япония", flag: "🇯🇵", capital: "Токио", region: "Восточная Азия" },
];
const buildings: Building[] = [
  { id: "factory", name: "Завод", icon: "🏭", description: "Производство промышленной продукции и стали.", money: 500, steel: 80, manpower: 5000, income: 100, production: "+100 промышленного дохода за ход" },
  { id: "shipyard", name: "Верфь", icon: "🚢", description: "Строительство и обслуживание военно-морского флота.", money: 800, steel: 160, manpower: 7000, income: 0, production: "Открывает строительство кораблей (следующий этап)" },
  { id: "infrastructure", name: "Инфраструктура", icon: "🛤️", description: "Дороги, железные дороги, порты и логистика.", money: 400, steel: 60, manpower: 3000, income: 60, production: "+60 дохода и развитие логистики за ход" },
  { id: "research", name: "Научный центр", icon: "🔬", description: "Исследования технологий и развитие государства.", money: 700, steel: 40, manpower: 2500, income: 0, production: "Ускоряет будущие технологические исследования" },
  { id: "barracks", name: "Военная база", icon: "🪖", description: "Подготовка, снабжение и размещение сухопутных войск.", money: 600, steel: 100, manpower: 8000, income: 0, production: "Открывает набор и модернизацию войск (следующий этап)" },
];
const tabItems: { id: Tab; label: string; icon: string }[] = [
  { id: "world", label: "Мир", icon: "🌍" }, { id: "history", label: "История", icon: "📜" },
  { id: "online", label: "Онлайн", icon: "⚔️" }, { id: "profile", label: "Профиль", icon: "👤" },
];
const STORAGE_KEY = "worlddominance_campaigns_v1";
const PROMO_STORAGE_KEY = "worlddominance_promo_i_love_you_v1";
const initialBuildings = (): Record<BuildingId, number> => ({ factory: 1, shipyard: 0, infrastructure: 1, research: 0, barracks: 1 });
function readCampaigns(): Campaign[] {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) as Campaign[] : []; } catch { return []; }
}
function makeId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

export default function App() {
  const [tab, setTab] = useState<Tab>("world");
  const [selected, setSelected] = useState("ru");
  const [telegramReady, setTelegramReady] = useState(false);
  const [nickname, setNickname] = useState("Командующий");
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [campaignTitle, setCampaignTitle] = useState("Моя новая история");
  const [startDate, setStartDate] = useState("2026-01-01");
  const [scenario, setScenario] = useState("custom");
  const [notice, setNotice] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mapCountryName, setMapCountryName] = useState("");
  const [mapPreviewOpen, setMapPreviewOpen] = useState(false);
  const [diplomacyOpen, setDiplomacyOpen] = useState(false);
  const [warOpen, setWarOpen] = useState(false);
  const [pactOpen, setPactOpen] = useState(false);
  const [provinceOpen, setProvinceOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoRedeemed, setPromoRedeemed] = useState(() => localStorage.getItem(PROMO_STORAGE_KEY) === "redeemed");

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (webApp) { webApp.ready(); webApp.expand(); setTelegramReady(true); }
    const user = webApp?.initDataUnsafe?.user;
    if (user?.first_name) setNickname(user.first_name);
    setCampaigns(readCampaigns());
  }, []);

  useEffect(() => {
    if (campaigns.length || localStorage.getItem(STORAGE_KEY) !== null) localStorage.setItem(STORAGE_KEY, JSON.stringify(campaigns));
  }, [campaigns]);

  const player = window.Telegram?.WebApp?.initDataUnsafe?.user;
  const country = useMemo(() => countries.find((item) => item.id === selected)!, [selected]);
  const activeCampaign = campaigns.find((item) => item.id === activeId) ?? null;
  const activeCountry = activeCampaign ? (countries.find((item) => item.id === activeCampaign.countryId) ?? { id: activeCampaign.countryId, name: activeCampaign.countryName || mapCountryName || "Выбранная страна", flag: "🌐", capital: activeCampaign.capital || "Столица", region: "Мир" }) : null;

  function redeemPromoCode() {\n    if (promoRedeemed) { setNotice("Промокод уже активирован на этом устройстве."); return; }\n    if (promoCode.trim().toLowerCase() !== "i love you") { setNotice("Промокод не найден. Проверь написание и попробуй ещё раз."); return; }\n    localStorage.setItem(PROMO_STORAGE_KEY, "redeemed");\n    setPromoRedeemed(true);\n    setPromoCode("");\n    setNotice("Промокод активирован! Твой статус — «Лучшая». В новых кампаниях стартовый бюджет составит 1 млрд.");\n  }\n\n  function updateCampaign(updated: Campaign) {
    setCampaigns((previous) => previous.map((item) => item.id === updated.id ? updated : item));
  }
  function createCampaign() {
    const chosen = countries.find((item) => item.id === selected)!;
    const campaign: Campaign = {
      id: makeId(), title: campaignTitle.trim() || "Новая кампания", countryId: selected, date: startDate,
      scenario, turn: 1, money: promoRedeemed ? 1000000000 : 5000, steel: 1000, manpower: 100000, stability: 75,
      buildings: initialBuildings(), diplomacy: Object.fromEntries(countries.filter((item) => item.id !== selected).map((item) => [item.id, 50])), units: { infantry: 0, tanks: 0, ships: 0 }, provinces: 8, log: ["Кампания создана. Вы приняли руководство государством.", "Правительство ожидает первых распоряжений."], status: "active",
    };
    setCampaigns((previous) => [campaign, ...previous]);
    setActiveId(campaign.id); setNotice("");
    void chosen;
  }
  function build(building: Building) {
    if (!activeCampaign) return;
    if (activeCampaign.money < building.money || activeCampaign.steel < building.steel || activeCampaign.manpower < building.manpower) {
      setNotice("Недостаточно ресурсов для строительства. Проверь бюджет, сталь и людские ресурсы."); return;
    }
    const updated: Campaign = {
      ...activeCampaign, money: activeCampaign.money - building.money, steel: activeCampaign.steel - building.steel,
      manpower: activeCampaign.manpower - building.manpower,
      buildings: { ...activeCampaign.buildings, [building.id]: activeCampaign.buildings[building.id] + 1 },
      log: [`Построено: ${building.name}. Объект добавлен в инфраструктуру страны.`, ...activeCampaign.log].slice(0, 20),
    };
    updateCampaign(updated); setNotice(`${building.name} построен!`);
  }
  function advanceTurn() {
    if (!activeCampaign) return;
    const industrialIncome = activeCampaign.buildings.factory * 100 + activeCampaign.buildings.infrastructure * 60;
    const aiNotes = countries.filter(item => item.id !== activeCampaign.countryId).map(item => { const relation = activeCampaign.diplomacy?.[item.id] ?? 50; return relation >= 75 ? item.name + " предлагает укрепить сотрудничество." : relation <= 25 ? item.name + " выражает недовольство вашей политикой." : ""; }).filter(Boolean);
    const eventPool = ["Экономический подъём увеличил доход казны на 150.", "Общественная программа повысила стабильность на 3 пункта.", "Промышленный заказ принёс 50 стали.", "Неурожай снизил доход на 100."];
    const eventIndex = (activeCampaign.turn - 1) % eventPool.length;
    const event = eventPool[eventIndex];
    const updated: Campaign = {
      ...activeCampaign, turn: activeCampaign.turn + 1,
      money: Math.max(0, activeCampaign.money + 300 + industrialIncome + (activeCampaign.trade || []).length * 100 + (eventIndex === 0 ? 150 : eventIndex === 3 ? -100 : 0)), 
      steel: activeCampaign.steel + 40 + activeCampaign.buildings.factory * 20 + (eventIndex === 2 ? 50 : 0),
      manpower: activeCampaign.manpower + 1500,
      stability: Math.min(100, activeCampaign.stability + (eventIndex === 1 ? 3 : 0)), 
      log: [`Событие: ${event}`, ...aiNotes, `Ход ${activeCampaign.turn + 1}: доходы и производство начислены.`, ...activeCampaign.log].slice(0, 20),
    };
    updateCampaign(updated); setNotice("Наступил следующий ход. Доходы и ресурсы начислены.");
  }

  function recruitArmy() {
    if (!activeCampaign) return;
    if (activeCampaign.money < 500 || activeCampaign.steel < 100 || activeCampaign.manpower < 5000) { setNotice("Для набора 1 000 солдат нужно 500 денег, 100 стали и 5 000 людских ресурсов."); return; }
    updateCampaign({ ...activeCampaign, money: activeCampaign.money - 500, steel: activeCampaign.steel - 100, manpower: activeCampaign.manpower - 5000, armies: (activeCampaign.armies || 0) + 1000, log: ["Сформировано новое подразделение: +1 000 солдат.", ...activeCampaign.log].slice(0,20) });
    setNotice("Набрано 1 000 солдат.");
  }
  function declareWar(targetId: string, targetName: string) {
    if (!activeCampaign) return;
    if ((activeCampaign.wars || []).includes(targetId)) { setNotice("Война с этим государством уже объявлена."); return; }
    if ((activeCampaign.nonAggression || []).includes(targetId) || (activeCampaign.alliances || []).includes(targetId)) { setNotice("Нельзя объявить войну союзнику или государству, с которым действует пакт о ненападении."); return; }
    if (activeCampaign.money < 300) { setNotice("Для объявления войны требуется 300 денежных единиц."); return; }
    updateCampaign({ ...activeCampaign, money: activeCampaign.money - 300, stability: Math.max(0, activeCampaign.stability - 10), wars: [...(activeCampaign.wars || []), targetId], log: ["Объявлена война государству «" + targetName + "». Началась военная мобилизация.", ...activeCampaign.log].slice(0,20) });
    setWarOpen(false); setNotice("Война объявлена: " + targetName + ". Боевые действия и захват территорий будут следующим этапом.");
  }

  function signPact(targetId: string, targetName: string, kind: "trade" | "alliance" | "nonAggression") {
    if (!activeCampaign) return;
    const key = kind === "trade" ? "trade" : kind === "alliance" ? "alliances" : "nonAggression";
    const list = activeCampaign[key] || [];
    if (list.includes(targetId)) { setNotice("Такое соглашение уже действует."); return; }
    const cost = kind === "trade" ? 250 : kind === "alliance" ? 500 : 150;
    if (activeCampaign.money < cost) { setNotice("Недостаточно средств для заключения соглашения."); return; }
    updateCampaign({ ...activeCampaign, money: activeCampaign.money - cost, [key]: [...list, targetId], log: [`Заключено соглашение с государством «${targetName}»: ${kind === "trade" ? "торговля" : kind === "alliance" ? "союз" : "пакт о ненападении"}.`, ...activeCampaign.log].slice(0,20) });
    setNotice("Соглашение с государством «" + targetName + "» заключено.");
  }

  function produceUnit(kind: "infantry" | "tanks" | "ships") {
    if (!activeCampaign) return;
    const costs = { infantry: [250, 40, 2000], tanks: [700, 180, 1000], ships: [900, 220, 500] }[kind];
    if (kind === "ships" && activeCampaign.buildings.shipyard < 1) { setNotice("Сначала построй верфь."); return; }
    if (kind === "tanks" && activeCampaign.buildings.factory < 2) { setNotice("Для танков нужно минимум 2 завода."); return; }
    if (activeCampaign.money < costs[0] || activeCampaign.steel < costs[1] || activeCampaign.manpower < costs[2]) { setNotice("Недостаточно ресурсов для производства подразделения."); return; }
    const label = kind === "infantry" ? "пехотная бригада" : kind === "tanks" ? "танковый батальон" : "военный корабль";
    updateCampaign({ ...activeCampaign, money: activeCampaign.money-costs[0], steel: activeCampaign.steel-costs[1], manpower: activeCampaign.manpower-costs[2], units: { infantry: activeCampaign.units?.infantry || 0, tanks: activeCampaign.units?.tanks || 0, ships: activeCampaign.units?.ships || 0, [kind]: (activeCampaign.units?.[kind] || 0)+1 }, log: [`Произведено: ${label}.`, ...activeCampaign.log].slice(0,20) });
    setNotice("Производство завершено: " + label + ".");
  }

  function improveRelations(targetId: string, targetName: string) {
    if (!activeCampaign) return;
    if (activeCampaign.money < 200) { setNotice("Недостаточно средств для дипломатической миссии (нужно 200)."); return; }
    const current = activeCampaign.diplomacy?.[targetId] ?? 50;
    if (current >= 100) { setNotice("Отношения уже достигли максимального уровня."); return; }
    const next = Math.min(100, current + 10);
    updateCampaign({ ...activeCampaign, money: activeCampaign.money - 200, diplomacy: { ...(activeCampaign.diplomacy || {}), [targetId]: next }, log: [`Дипломатическая миссия в государство «${targetName}»: отношения улучшены до ${next}/100.`, ...activeCampaign.log].slice(0, 20) });
    setNotice("Отношения с государством «" + targetName + "» улучшены.");
  }

  function openCampaign(campaign: Campaign) { setActiveId(campaign.id); setTab("world"); setNotice(""); }

  return (
    <main className={activeCampaign && tab === "world" ? "app-shell map-mode" : "app-shell"}>
      <header className="topbar"><div className="brand-mark">WD</div><div className="brand-copy"><p className="eyebrow">ГЕОПОЛИТИЧЕСКАЯ СТРАТЕГИЯ</p><h1>WorldDominance</h1></div><span className="version">PRE-ALPHA</span></header>
      <nav className="main-nav" aria-label="Главная навигация">{tabItems.map((item) => <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => { setTab(item.id); setNotice(""); }} type="button"><span>{item.icon}</span><small>{item.label}</small></button>)}</nav>

      {tab === "world" && !activeCampaign && <>
        <section className="hero compact-hero"><p className="eyebrow">ТВОЯ ИСТОРИЯ. ТВОИ РЕШЕНИЯ.</p><h2>Создай свою кампанию</h2><p className="hero-copy">Выбери сценарий, дату и государство. Дальше именно ты определишь судьбу своей страны.</p><div className="telegram-status"><span className={telegramReady ? "status-dot online" : "status-dot"} />{telegramReady ? "Telegram Mini App подключён" : "Режим предварительного просмотра"}</div></section>
        <section className="section">
          <div className="section-heading"><div><p className="eyebrow">ШАГ 1 · СЦЕНАРИЙ</p><h2>Настрой кампанию</h2></div><span className="counter">НОВАЯ ИГРА</span></div>
          <label className="field-label">Название кампании<input className="text-field" value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} maxLength={48} /></label>
          <div className="form-grid"><label className="field-label">Дата начала<input className="text-field" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label><label className="field-label">Тип сценария<select className="text-field" value={scenario} onChange={(e) => setScenario(e.target.value)}><option value="custom">Своя история</option><option value="modern">Современный мир</option><option value="ww2">Вторая мировая война</option><option value="coldwar">Холодная война</option><option value="ww1">Первая мировая война</option></select></label></div>
          <button className="open-world-map-button" onClick={() => setMapPreviewOpen(true)} type="button">🌍 Открыть карту мира на весь экран</button>
          <div className="section-heading country-heading"><div><p className="eyebrow">ШАГ 2 · ГОСУДАРСТВО</p><h2>За кого играть?</h2></div><span className="counter">6 СТРАН ДОСТУПНО</span></div>
          <p className="section-intro">Выбери страну, которой будешь управлять в этой кампании.</p>
          <div className="country-grid">{countries.map((item) => <button className={selected === item.id ? "country-card selected" : "country-card"} key={item.id} onClick={() => setSelected(item.id)} type="button"><span className="country-flag">{item.flag}</span><span className="country-info"><strong>{item.name}</strong><small>{item.capital} · {item.region}</small></span><span className="country-check">{selected === item.id ? "✓" : ""}</span></button>)}</div>
          <div className="selection-panel"><div><span className="eyebrow">ТВОЯ СТРАНА</span><strong>{country.flag} {country.name}</strong><small>Столица: {country.capital}</small></div><button className="primary-button" onClick={createCampaign} type="button">Создать кампанию</button></div>
          <p className="small-note">Партия сохраняется на этом устройстве. Серверные сохранения и синхронизация между устройствами будут добавлены отдельно.</p>
        </section>
      </>}

      {mapPreviewOpen && tab === "world" && !activeCampaign && <section className="map-preview-screen"><WorldMap selectedCode={selected} onSelect={(code,name)=>{setMapCountryName(name);setNotice("На карте выбрана страна: "+name);}}/><div className="map-preview-top"><button className="map-preview-close" onClick={()=>setMapPreviewOpen(false)} type="button">✕ Закрыть карту</button><strong>Карта мира</strong></div><div className="map-preview-bottom">Коснись страны, чтобы изучить её на карте</div></section>}

      {tab === "world" && activeCampaign && activeCountry && <>
        <section className="map-game-screen">
          <div className="map-hud-top"><button className="map-menu-toggle" onClick={()=>setDrawerOpen(!drawerOpen)} type="button" aria-label="Открыть меню">☰</button><div className="map-hud-country"><b>{activeCountry.flag} {activeCountry.name}</b><small>{activeCountry.capital} · Ход {activeCampaign.turn}</small></div><div className="map-hud-resources"><span>💰 {activeCampaign.money.toLocaleString("ru-RU")}</span><span>🔩 {activeCampaign.steel.toLocaleString("ru-RU")}</span><span>👥 {activeCampaign.manpower.toLocaleString("ru-RU")}</span></div><button className="map-next-turn" onClick={advanceTurn} type="button">▶ Ход</button></div>
          <WorldMap selectedCode={activeCampaign.countryId} onSelect={(code,name)=>{setNotice(code === activeCampaign.countryId ? "Это ваша страна." : "Управлять можно только выбранной страной: "+activeCountry.name+". Другие государства контролирует ИИ.");}} />
          <div className="map-hud-bottom"><span>🌐 Мировая политическая карта</span><span>Другие государства управляются ИИ</span><button className="province-map-open" onClick={()=>setProvinceOpen(true)} type="button">🗺️ Карта провинций</button></div>
          {drawerOpen&&<><button className="drawer-backdrop" onClick={()=>setDrawerOpen(false)} aria-label="Закрыть меню" type="button"/><aside className="strategy-drawer"><div className="drawer-head"><div><p className="eyebrow">WORLD DOMINANCE</p><h3>Управление</h3></div><button onClick={()=>setDrawerOpen(false)} type="button">✕</button></div>
            <div className="drawer-section-label">ГОСУДАРСТВО</div>
            <button className="drawer-action" onClick={()=>{setNotice("Экономика · Казна: "+activeCampaign.money.toLocaleString("ru-RU"));setDrawerOpen(false)}} type="button"><span>🏛️</span><b>Обзор государства</b><small>Стабильность {activeCampaign.stability}%</small></button>
            <div className="drawer-section-label">СТРОИТЕЛЬСТВО И РАЗВИТИЕ</div>
            {buildings.map(building=><button className="drawer-action" key={building.id} onClick={()=>{build(building);setDrawerOpen(false)}} type="button"><span>{building.icon}</span><b>{building.name}</b><small>Построено: {activeCampaign.buildings[building.id]} · 💰 {building.money}</small></button>)}
            <div className="drawer-section-label">АРМИЯ И ВОЙНА</div>
            <button className="drawer-action" onClick={recruitArmy} type="button"><span>🪖</span><b>Набрать 1 000 солдат</b><small>В армии: {(activeCampaign.armies || 0).toLocaleString("ru-RU")} · Цена: 500 / 100 стали</small></button>
            <button className="drawer-action" onClick={()=>{setWarOpen(true);setDrawerOpen(false)}} type="button"><span>⚔️</span><b>Объявить войну</b><small>Активных войн: {(activeCampaign.wars || []).length}</small></button>
            <div className="drawer-section-label">ДИПЛОМАТИЯ</div>
            <button className="drawer-action" onClick={()=>{setDiplomacyOpen(true);setDrawerOpen(false)}} type="button"><span>🤝</span><b>Дипломатия</b><small>Отношения с другими государствами</small></button>
            <div className="drawer-section-label">НОВЫЕ ИГРОВЫЕ СИСТЕМЫ</div>
            <button className="drawer-action" onClick={()=>{setPactOpen(true);setDrawerOpen(false)}} type="button"><span>🤝</span><b>Торговля, союзы и пакты</b><small>Договоры с ИИ-государствами</small></button>
            <button className="drawer-action" onClick={()=>{setProvinceOpen(true);setDrawerOpen(false)}} type="button"><span>🗺️</span><b>Провинции и фронт</b><small>{activeCampaign.provinces || 8} регионов под управлением</small></button>
            <button className="drawer-action" onClick={()=>produceUnit("infantry")} type="button"><span>🏭</span><b>Производство пехоты</b><small>Бригад: {activeCampaign.units?.infantry || 0}</small></button>
            <button className="drawer-action" onClick={()=>produceUnit("tanks")} type="button"><span>🚜</span><b>Производство танков</b><small>Батальонов: {activeCampaign.units?.tanks || 0} · нужно 2 завода</small></button>
            <button className="drawer-action" onClick={()=>produceUnit("ships")} type="button"><span>🚢</span><b>Производство кораблей</b><small>Кораблей: {activeCampaign.units?.ships || 0} · нужна верфь</small></button>
            <div className="drawer-section-label">ДРУГИЕ РАЗДЕЛЫ</div>
            <button className="drawer-action" onClick={()=>{setTab("history");setDrawerOpen(false)}} type="button"><span>📜</span><b>История кампаний</b></button>
            <button className="drawer-action" onClick={()=>{setActiveId(null);setDrawerOpen(false)}} type="button"><span>🌍</span><b>Все кампании</b></button>
            {notice&&<p className="drawer-notice">{notice}</p>}
          </aside></>}
          {warOpen&&<div className="diplomacy-overlay"><section className="diplomacy-panel"><div className="drawer-head"><div><p className="eyebrow">ВОЕННАЯ ПОЛИТИКА</p><h3>Объявить войну</h3></div><button onClick={()=>setWarOpen(false)} type="button">✕</button></div><p className="section-intro">Объявление войны стоит 300 денежных единиц и снижает стабильность на 10 пунктов. Боевые действия пока представлены базовой игровой механикой.</p>{countries.filter(item=>item.id!==activeCampaign.countryId).map(item=>{const declared=(activeCampaign.wars||[]).includes(item.id);return <article className="diplomacy-country" key={item.id}><div><strong>{item.flag} {item.name}</strong><small>{declared?"Война уже объявлена":"Государство доступно как цель"}</small></div><button className="secondary-button" disabled={declared||activeCampaign.money<300} onClick={()=>declareWar(item.id,item.name)} type="button">{declared?"Воюем":"Объявить · 300"}</button></article>})}</section></div>}{diplomacyOpen&&<div className="diplomacy-overlay"><section className="diplomacy-panel"><div className="drawer-head"><div><p className="eyebrow">ВНЕШНЯЯ ПОЛИТИКА</p><h3>Дипломатия</h3></div><button onClick={()=>setDiplomacyOpen(false)} type="button">✕</button></div><p className="section-intro">Отправляй дипломатические миссии. Каждая стоит 200 денежных единиц и повышает отношения на 10 пунктов.</p>{countries.filter(item=>item.id!==activeCampaign.countryId).map(item=>{const value=activeCampaign.diplomacy?.[item.id]??50;return <article className="diplomacy-country" key={item.id}><div><strong>{item.flag} {item.name}</strong><small>Отношения: {value}/100</small><div className="diplomacy-meter"><i style={{width:value+"%"}}/></div></div><button className="secondary-button" disabled={value>=100||activeCampaign.money<200} onClick={()=>improveRelations(item.id,item.name)} type="button">{value>=100?"Максимум":"Улучшить · 200"}</button></article>})}<p className="small-note">Показатели дипломатии пока действуют в рамках этой локальной кампании. ИИ уже реагирует на уровень отношений при смене хода; дальнейшее развитие дипломатии будет расширено.</p></section></div>}
          {pactOpen&&<div className="diplomacy-overlay"><section className="diplomacy-panel"><div className="drawer-head"><div><p className="eyebrow">МЕЖДУНАРОДНЫЕ ОТНОШЕНИЯ</p><h3>Договоры</h3></div><button onClick={()=>setPactOpen(false)} type="button">✕</button></div><p className="section-intro">Торговля даёт +100 денег за ход. Союз и пакт о ненападении фиксируются в дипломатии кампании.</p>{countries.filter(item=>item.id!==activeCampaign.countryId).map(item=><article className="diplomacy-country" key={item.id}><div><strong>{item.flag} {item.name}</strong><small>Торговля: {(activeCampaign.trade||[]).includes(item.id)?"есть":"нет"} · Союз: {(activeCampaign.alliances||[]).includes(item.id)?"есть":"нет"} · Ненападение: {(activeCampaign.nonAggression||[]).includes(item.id)?"есть":"нет"}</small></div><div className="pact-actions"><button className="secondary-button" onClick={()=>signPact(item.id,item.name,"trade")} disabled={(activeCampaign.trade||[]).includes(item.id)}>Торговля · 250</button><button className="secondary-button" onClick={()=>signPact(item.id,item.name,"alliance")} disabled={(activeCampaign.alliances||[]).includes(item.id)}>Союз · 500</button><button className="secondary-button" onClick={()=>signPact(item.id,item.name,"nonAggression")} disabled={(activeCampaign.nonAggression||[]).includes(item.id)}>Ненападение · 150</button></div></article>)}</section></div>}{provinceOpen&&<div className="diplomacy-overlay"><section className="diplomacy-panel"><div className="drawer-head"><div><p className="eyebrow">ТЕРРИТОРИАЛЬНОЕ УПРАВЛЕНИЕ</p><h3>Провинции и фронт</h3></div><button onClick={()=>setProvinceOpen(false)} type="button">✕</button></div><p className="section-intro">Выбирай провинции на карте. При приближении появляются подписи, а выбор региона открывает его карточку.</p><ProvinceMap countryName={activeCountry.name} countryCode={activeCountry.id} atWar={(activeCampaign.wars||[]).length>0}/></section></div>}{notice&&!drawerOpen&&<div className="map-toast" role="status">{notice}</div>}
        </section>
      </>}
      {tab === "history" && <section className="page-section"><p className="eyebrow">ТВОИ КАМПАНИИ</p><h2>История игр</h2><p className="section-intro">Продолжай старые партии или начинай новую историю.</p>{campaigns.length === 0 ? <div className="empty-state"><span>📚</span><h3>Пока нет кампаний</h3><p>Создай первую кампанию, выбери государство и начни управлять им.</p><button className="secondary-button" onClick={() => { setTab("world"); setActiveId(null); }} type="button">Создать кампанию</button></div> : <div className="history-list">{campaigns.map((campaign) => { const c = countries.find((item) => item.id === campaign.countryId) ?? { id: campaign.countryId, name: campaign.countryName || "Неизвестная страна", flag: "🌐", capital: campaign.capital || "Столица", region: "Мир" }; return <article className="history-card" key={campaign.id}><div className="history-flag">{c.flag}</div><div className="history-info"><strong>{campaign.title || "Кампания без названия"}</strong><span>{c.name} · {campaign.date || "Дата не указана"} · Ход {campaign.turn || 1}</span><small>{campaign.status === "active" ? "Активная кампания" : "Завершена"}</small></div><button className="secondary-button" onClick={() => openCampaign(campaign)} type="button">Открыть</button></article>; })}</div>}</section>}

      {tab === "online" && <section className="page-section"><p className="eyebrow">МУЛЬТИПЛЕЕР</p><h2>Онлайн-режим</h2><p className="section-intro">Играй вместе с другими правителями в одном историческом мире.</p><div className="feature-card"><span className="feature-icon">🤝</span><div><h3>Совместные партии</h3><p>Каждый игрок управляет своим государством, заключает союзы и соперничает с другими.</p></div><span className="coming-soon">СКОРО</span></div><div className="feature-card"><span className="feature-icon">🔎</span><div><h3>Комнаты и приглашения</h3><p>Создание закрытых лобби, приглашения друзей и поиск открытых партий.</p></div></div><div className="feature-card"><span className="feature-icon">💬</span><div><h3>Дипломатия игроков</h3><p>Переговоры, договоры, союзы и совместные решения.</p></div></div><p className="notice">Для настоящего мультиплеера потребуется сервер: он будет хранить партии, проверять приказы и синхронизировать ходы всех участников.</p></section>}

      {tab === "profile" && <section className="page-section"><p className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</p><h2>Профиль игрока</h2><div className="profile-card"><div className="avatar">{(player?.first_name || nickname).slice(0, 1).toUpperCase()}</div><div><h3>{player?.first_name || nickname}</h3><p>{player?.username ? "@" + player.username : "Игрок WorldDominance"}</p></div><span className="profile-level">{promoRedeemed ? "ЛУЧШАЯ" : "НОВИЧОК"}</span></div><section className="section promo-section"><div className="section-heading"><div><p className="eyebrow">БОНУС ДЛЯ ИГРОКА</p><h3>Промокод</h3></div><span className="counter">{promoRedeemed ? "АКТИВИРОВАН" : "ОДИН РАЗ"}</span></div><p className="section-intro">{promoRedeemed ? "Промокод I love you уже использован. Новые кампании начинаются с 1 млрд денег." : "Введи промокод и получи особый статус и стартовый капитал 1 млрд для новых кампаний."}</p><div className="form-grid"><input className="text-field" aria-label="Промокод" placeholder="Введи промокод" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} disabled={promoRedeemed} /><button className="primary-button" onClick={redeemPromoCode} disabled={promoRedeemed || !promoCode.trim()} type="button">{promoRedeemed ? "Активирован" : "Активировать"}</button></div></section><div className="stats-grid"><div className="stat-card"><strong>{campaigns.length}</strong><small>Кампаний создано</small></div><div className="stat-card"><strong>{campaigns.filter((c) => c.status === "finished").length}</strong><small>Завершено</small></div><div className="stat-card"><strong>{campaigns.reduce((sum, c) => sum + c.turn, 0)}</strong><small>Ходов сыграно</small></div></div><p className="notice">Профиль использует имя из Telegram. Данные кампаний сейчас хранятся локально на устройстве.</p></section>}

      <footer><span>WorldDominance © 2026</span><span>Тестовая сборка · Русский язык</span></footer>
    </main>
  );
}
