import { useEffect, useMemo, useState } from "react";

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
  buildings: Record<BuildingId, number>; log: string[]; status: "active" | "finished";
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
  const activeCountry = activeCampaign ? countries.find((item) => item.id === activeCampaign.countryId)! : null;

  function updateCampaign(updated: Campaign) {
    setCampaigns((previous) => previous.map((item) => item.id === updated.id ? updated : item));
  }
  function createCampaign() {
    const chosen = countries.find((item) => item.id === selected)!;
    const campaign: Campaign = {
      id: makeId(), title: campaignTitle.trim() || "Новая кампания", countryId: selected, date: startDate,
      scenario, turn: 1, money: 5000, steel: 1000, manpower: 100000, stability: 75,
      buildings: initialBuildings(), log: ["Кампания создана. Вы приняли руководство государством.", "Правительство ожидает первых распоряжений."], status: "active",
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
    const updated: Campaign = {
      ...activeCampaign, turn: activeCampaign.turn + 1,
      money: activeCampaign.money + 300 + industrialIncome,
      steel: activeCampaign.steel + 40 + activeCampaign.buildings.factory * 20,
      manpower: activeCampaign.manpower + 1500,
      log: [`Ход ${activeCampaign.turn + 1}: бюджет пополнен, промышленность выпустила ресурсы.`, ...activeCampaign.log].slice(0, 20),
    };
    updateCampaign(updated); setNotice("Наступил следующий ход. Доходы и ресурсы начислены.");
  }
  function openCampaign(campaign: Campaign) { setActiveId(campaign.id); setTab("world"); setNotice(""); }

  return (
    <main className="app-shell">
      <header className="topbar"><div className="brand-mark">WD</div><div className="brand-copy"><p className="eyebrow">ГЕОПОЛИТИЧЕСКАЯ СТРАТЕГИЯ</p><h1>WorldDominance</h1></div><span className="version">PRE-ALPHA</span></header>
      <nav className="main-nav" aria-label="Главная навигация">{tabItems.map((item) => <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => { setTab(item.id); setNotice(""); }} type="button"><span>{item.icon}</span><small>{item.label}</small></button>)}</nav>

      {tab === "world" && !activeCampaign && <>
        <section className="hero compact-hero"><p className="eyebrow">ТВОЯ ИСТОРИЯ. ТВОИ РЕШЕНИЯ.</p><h2>Создай свою кампанию</h2><p className="hero-copy">Выбери сценарий, дату и государство. Дальше именно ты определишь судьбу своей страны.</p><div className="telegram-status"><span className={telegramReady ? "status-dot online" : "status-dot"} />{telegramReady ? "Telegram Mini App подключён" : "Режим предварительного просмотра"}</div></section>
        <section className="section">
          <div className="section-heading"><div><p className="eyebrow">ШАГ 1 · СЦЕНАРИЙ</p><h2>Настрой кампанию</h2></div><span className="counter">НОВАЯ ИГРА</span></div>
          <label className="field-label">Название кампании<input className="text-field" value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} maxLength={48} /></label>
          <div className="form-grid"><label className="field-label">Дата начала<input className="text-field" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label><label className="field-label">Тип сценария<select className="text-field" value={scenario} onChange={(e) => setScenario(e.target.value)}><option value="custom">Своя история</option><option value="modern">Современный мир</option><option value="ww2">Вторая мировая война</option><option value="coldwar">Холодная война</option><option value="ww1">Первая мировая война</option></select></label></div>
          <div className="section-heading country-heading"><div><p className="eyebrow">ШАГ 2 · ГОСУДАРСТВО</p><h2>За кого играть?</h2></div><span className="counter">6 СТРАН ДОСТУПНО</span></div>
          <p className="section-intro">Выбери страну, которой будешь управлять в этой кампании.</p>
          <div className="country-grid">{countries.map((item) => <button className={selected === item.id ? "country-card selected" : "country-card"} key={item.id} onClick={() => setSelected(item.id)} type="button"><span className="country-flag">{item.flag}</span><span className="country-info"><strong>{item.name}</strong><small>{item.capital} · {item.region}</small></span><span className="country-check">{selected === item.id ? "✓" : ""}</span></button>)}</div>
          <div className="selection-panel"><div><span className="eyebrow">ТВОЯ СТРАНА</span><strong>{country.flag} {country.name}</strong><small>Столица: {country.capital}</small></div><button className="primary-button" onClick={createCampaign} type="button">Создать кампанию</button></div>
          <p className="small-note">Партия сохраняется на этом устройстве. Серверные сохранения и синхронизация между устройствами будут добавлены отдельно.</p>
        </section>
      </>}

      {tab === "world" && activeCampaign && activeCountry && <>
        <section className="strategy-topline">
          <div className="strategy-title"><span className="country-emblem">{activeCountry.flag}</span><div><p className="eyebrow">НАЦИОНАЛЬНЫЙ ШТАБ · ХОД {activeCampaign.turn}</p><h2>{activeCampaign.title}</h2><small>{activeCountry.name} · Столица: {activeCountry.capital}</small></div></div>
          <div className="date-box"><span>ТЕКУЩАЯ ДАТА</span><strong>{new Date(new Date(activeCampaign.date + "T00:00:00").getTime() + (activeCampaign.turn - 1) * 7 * 86400000).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" })}</strong><button onClick={advanceTurn} type="button">Следующий ход →</button></div>
        </section>
        <section className="command-strip">
          <div className="command-stat"><span>💰</span><div><small>Казна</small><strong>{activeCampaign.money.toLocaleString("ru-RU")}</strong></div></div>
          <div className="command-stat"><span>⚙️</span><div><small>Сталь</small><strong>{activeCampaign.steel.toLocaleString("ru-RU")}</strong></div></div>
          <div className="command-stat"><span>👥</span><div><small>Население / резерв</small><strong>{activeCampaign.manpower.toLocaleString("ru-RU")}</strong></div></div>
          <div className="command-stat"><span>🏛️</span><div><small>Стабильность</small><strong>{activeCampaign.stability}%</strong></div></div>
        </section>
        <section className="war-room">
          <div className="map-heading"><div><p className="eyebrow">ГЕОПОЛИТИЧЕСКАЯ ОБСТАНОВКА</p><h3>Карта мира</h3></div><div className="map-tools"><span><i className="legend-dot own"></i> Ваша страна</span><span><i className="legend-dot other"></i> Другие державы</span></div></div>
          <div className="visual-map">
            <div className="map-gridlines"></div>
            <svg className="world-svg" viewBox="0 0 1000 500" role="img" aria-label="Схематическая карта мира">
              <defs><pattern id="mapTexture" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="#9eaa8d" opacity=".12"/></pattern></defs>
              <g className="continent"><path d="M75 112 L118 75 188 63 226 91 267 99 285 139 257 170 238 205 208 218 197 261 166 280 143 248 115 236 103 199 75 180 56 143Z"/><path d="M231 278 L272 292 295 332 286 377 264 425 245 397 237 352 216 320Z"/><path d="M420 106 L454 84 492 92 512 116 500 143 473 153 448 139Z"/><path d="M455 159 L493 153 526 176 541 220 524 270 503 314 477 287 464 241 443 207Z"/><path d="M514 88 L566 60 642 67 690 91 755 85 821 112 875 153 857 195 811 207 786 244 742 249 706 221 668 234 634 208 598 221 573 185 536 171Z"/><path d="M525 267 L570 255 606 280 614 326 587 376 556 397 532 359 510 316Z"/><path d="M816 325 L859 310 901 330 920 365 889 390 845 378Z"/><path d="M350 70 L365 60 380 73 370 91Z"/></g>
              <g className="map-borders"><path d="M105 145 L175 150 220 125 M160 205 L225 190 M472 180 L512 190 M580 126 L620 165 680 151 730 180 790 150 M650 205 L690 220 740 205 M552 286 L584 320"/></g>
              <g className="map-labels"><text x="155" y="170">СЕВЕРНАЯ АМЕРИКА</text><text x="480" y="132">ЕВРОПА</text><text x="690" y="130">АЗИЯ</text><text x="560" y="350">АФРИКА</text><text x="255" y="365">ЮЖНАЯ АМЕРИКА</text></g>
            </svg>
            <button className={activeCampaign.countryId === "ru" ? "map-pin pin-ru selected" : "map-pin pin-ru"} onClick={() => setNotice("Россия · Москва · Ваше государство")} type="button"><b>🇷🇺</b><span>Россия</span></button>
            <button className={activeCampaign.countryId === "us" ? "map-pin pin-us selected" : "map-pin pin-us"} onClick={() => setNotice("США · Вашингтон")} type="button"><b>🇺🇸</b><span>США</span></button>
            <button className={activeCampaign.countryId === "cn" ? "map-pin pin-cn selected" : "map-pin pin-cn"} onClick={() => setNotice("Китай · Пекин")} type="button"><b>🇨🇳</b><span>Китай</span></button>
            <button className={activeCampaign.countryId === "fr" ? "map-pin pin-fr selected" : "map-pin pin-fr"} onClick={() => setNotice("Франция · Париж")} type="button"><b>🇫🇷</b><span>Франция</span></button>
            <button className={activeCampaign.countryId === "de" ? "map-pin pin-de selected" : "map-pin pin-de"} onClick={() => setNotice("Германия · Берлин")} type="button"><b>🇩🇪</b><span>Германия</span></button>
            <button className={activeCampaign.countryId === "jp" ? "map-pin pin-jp selected" : "map-pin pin-jp"} onClick={() => setNotice("Япония · Токио")} type="button"><b>🇯🇵</b><span>Япония</span></button>
            <div className="map-zoom"><button type="button" onClick={() => setNotice("Масштаб карты будет расширен в следующем обновлении.")}>＋</button><button type="button" onClick={() => setNotice("Масштаб карты будет уменьшен в следующем обновлении.")}>−</button></div>
            <span className="map-watermark">WORLD DOMINANCE · STRATEGIC MAP</span>
          </div>
          <div className="map-footer"><span>◉ Схематическая карта · глобальный обзор</span><button type="button" onClick={() => setActiveId(null)}>← Все кампании</button></div>
        </section>
        <section className="strategy-columns">
          <div className="strategy-panel"><div className="panel-heading"><div><p className="eyebrow">ГОСУДАРСТВО</p><h3>Министерства</h3></div><span>УПРАВЛЕНИЕ</span></div>
            <button className="ministry-row" onClick={() => setNotice("Экономика: промышленность приносит доход каждый ход.")} type="button"><span className="ministry-icon">🏭</span><span><b>Экономика</b><small>{activeCampaign.buildings.factory} заводов · {activeCampaign.buildings.infrastructure} инфраструктурных объектов</small></span><i>›</i></button>
            <button className="ministry-row" onClick={() => setNotice("Военное ведомство: военные базы и верфи доступны для строительства.")} type="button"><span className="ministry-icon">⚔️</span><span><b>Военное ведомство</b><small>{activeCampaign.buildings.barracks} военных баз · {activeCampaign.buildings.shipyard} верфей</small></span><i>›</i></button>
            <button className="ministry-row" onClick={() => setNotice("Наука: научные центры будут использоваться для исследований.")} type="button"><span className="ministry-icon">🔬</span><span><b>Наука и технологии</b><small>{activeCampaign.buildings.research} научных центров</small></span><i>›</i></button>
          </div>
          <div className="strategy-panel"><div className="panel-heading"><div><p className="eyebrow">СВОДКА</p><h3>Состояние страны</h3></div><span>ОТЧЁТ</span></div>
            <div className="stability-line"><span>Внутренняя стабильность</span><b>{activeCampaign.stability}%</b></div><div className="stability-track"><i style={{ width: activeCampaign.stability + "%" }} /></div>
            <div className="quick-facts"><div><small>Столица</small><b>{activeCountry.capital}</b></div><div><small>Регион</small><b>{activeCountry.region}</b></div><div><small>Сценарий</small><b>{activeCampaign.scenario === "custom" ? "Своя история" : activeCampaign.scenario === "modern" ? "Современный мир" : activeCampaign.scenario === "ww2" ? "Вторая мировая" : activeCampaign.scenario === "coldwar" ? "Холодная война" : "Первая мировая"}</b></div></div>
          </div>
        </section>
        <section className="section construction-section"><div className="section-heading"><div><p className="eyebrow">РАЗВИТИЕ ТЕРРИТОРИЙ</p><h2>Строительство</h2></div><span className="counter">ПРОМЫШЛЕННОСТЬ И ИНФРАСТРУКТУРА</span></div>
          <div className="building-grid">{buildings.map((building) => <article className="building-card" key={building.id}><div className="building-top"><span className="building-icon">{building.icon}</span><span className="building-count">Уровень: {activeCampaign.buildings[building.id]}</span></div><h3>{building.name}</h3><p>{building.description}</p><div className="cost-list"><span>💰 {building.money.toLocaleString("ru-RU")}</span><span>🔩 {building.steel}</span><span>👥 {building.manpower.toLocaleString("ru-RU")}</span></div><small className="production-note">{building.production}</small><button className="secondary-button build-button" onClick={() => build(building)} type="button">Построить объект</button></article>)}</div>
          {notice && <p className="notice" role="status">{notice}</p>}
        </section>
        <section className="section log-section"><div className="section-heading"><div><p className="eyebrow">РАЗВЕДСВОДКА И ЛЕТОПИСЬ</p><h2>Последние события</h2></div></div><div className="event-log">{activeCampaign.log.slice(0,4).map((entry,index)=><div className="log-entry" key={index}><span>◈</span>{entry}</div>)}</div></section>
      </>}

      {tab === "history" && <section className="page-section"><p className="eyebrow">ТВОИ КАМПАНИИ</p><h2>История игр</h2><p className="section-intro">Продолжай старые партии или начинай новую историю.</p>{campaigns.length === 0 ? <div className="empty-state"><span>📚</span><h3>Пока нет кампаний</h3><p>Создай первую кампанию, выбери государство и начни управлять им.</p><button className="secondary-button" onClick={() => { setTab("world"); setActiveId(null); }} type="button">Создать кампанию</button></div> : <div className="history-list">{campaigns.map((campaign) => { const c = countries.find((item) => item.id === campaign.countryId)!; return <article className="history-card" key={campaign.id}><div className="history-flag">{c.flag}</div><div className="history-info"><strong>{campaign.title}</strong><span>{c.name} · {campaign.date} · Ход {campaign.turn}</span><small>{campaign.status === "active" ? "Активная кампания" : "Завершена"}</small></div><button className="secondary-button" onClick={() => openCampaign(campaign)} type="button">Открыть</button></article>; })}</div>}</section>}

      {tab === "online" && <section className="page-section"><p className="eyebrow">МУЛЬТИПЛЕЕР</p><h2>Онлайн-режим</h2><p className="section-intro">Играй вместе с другими правителями в одном историческом мире.</p><div className="feature-card"><span className="feature-icon">🤝</span><div><h3>Совместные партии</h3><p>Каждый игрок управляет своим государством, заключает союзы и соперничает с другими.</p></div><span className="coming-soon">СКОРО</span></div><div className="feature-card"><span className="feature-icon">🔎</span><div><h3>Комнаты и приглашения</h3><p>Создание закрытых лобби, приглашения друзей и поиск открытых партий.</p></div></div><div className="feature-card"><span className="feature-icon">💬</span><div><h3>Дипломатия игроков</h3><p>Переговоры, договоры, союзы и совместные решения.</p></div></div><p className="notice">Для настоящего мультиплеера потребуется сервер: он будет хранить партии, проверять приказы и синхронизировать ходы всех участников.</p></section>}

      {tab === "profile" && <section className="page-section"><p className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</p><h2>Профиль игрока</h2><div className="profile-card"><div className="avatar">{(player?.first_name || nickname).slice(0, 1).toUpperCase()}</div><div><h3>{player?.first_name || nickname}</h3><p>{player?.username ? "@" + player.username : "Игрок WorldDominance"}</p></div><span className="profile-level">НОВИЧОК</span></div><div className="stats-grid"><div className="stat-card"><strong>{campaigns.length}</strong><small>Кампаний создано</small></div><div className="stat-card"><strong>{campaigns.filter((c) => c.status === "finished").length}</strong><small>Завершено</small></div><div className="stat-card"><strong>{campaigns.reduce((sum, c) => sum + c.turn, 0)}</strong><small>Ходов сыграно</small></div></div><p className="notice">Профиль использует имя из Telegram. Данные кампаний сейчас хранятся локально на устройстве.</p></section>}

      <footer><span>WorldDominance © 2026</span><span>Тестовая сборка · Русский язык</span></footer>
    </main>
  );
}
