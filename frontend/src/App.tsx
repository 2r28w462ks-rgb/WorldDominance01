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
        <section className="campaign-banner"><div><p className="eyebrow">АКТИВНАЯ КАМПАНИЯ · ХОД {activeCampaign.turn}</p><h2>{activeCampaign.title}</h2><p>{activeCountry.flag} {activeCountry.name} · {new Date(activeCampaign.date + "T00:00:00").toLocaleDateString("ru-RU")}</p></div><button className="ghost-button" onClick={() => setActiveId(null)} type="button">К кампаниям</button></section>
        <section className="resource-grid">
          <div className="resource-card"><span>💰 Казна</span><strong>{activeCampaign.money.toLocaleString("ru-RU")}</strong></div>
          <div className="resource-card"><span>🔩 Сталь</span><strong>{activeCampaign.steel.toLocaleString("ru-RU")}</strong></div>
          <div className="resource-card"><span>👥 Людские ресурсы</span><strong>{activeCampaign.manpower.toLocaleString("ru-RU")}</strong></div>
          <div className="resource-card"><span>🏛️ Стабильность</span><strong>{activeCampaign.stability}%</strong></div>
        </section>
        <section className="section"><div className="section-heading"><div><p className="eyebrow">ГОСУДАРСТВО</p><h2>Строительство</h2></div><span className="counter">ОБЪЕКТЫ И ПРОМЫШЛЕННОСТЬ</span></div>
          <p className="section-intro">Развивай экономику и военную инфраструктуру. Каждый объект требует денег, стали и рабочих.</p>
          <div className="building-grid">{buildings.map((building) => <article className="building-card" key={building.id}><div className="building-top"><span className="building-icon">{building.icon}</span><span className="building-count">Построено: {activeCampaign.buildings[building.id]}</span></div><h3>{building.name}</h3><p>{building.description}</p><div className="cost-list"><span>💰 {building.money.toLocaleString("ru-RU")}</span><span>🔩 {building.steel}</span><span>👥 {building.manpower.toLocaleString("ru-RU")}</span></div><small className="production-note">{building.production}</small><button className="secondary-button build-button" onClick={() => build(building)} type="button">Построить</button></article>)}</div>
          <div className="turn-panel"><div><p className="eyebrow">УПРАВЛЕНИЕ ВРЕМЕНЕМ</p><strong>Готовы отдать приказы?</strong><small>За ход страна получает базовые доходы, ресурсы и промышленную продукцию.</small></div><button className="primary-button" onClick={advanceTurn} type="button">Завершить ход →</button></div>
          {notice && <p className="notice" role="status">{notice}</p>}
        </section>
        <section className="section log-section"><div className="section-heading"><div><p className="eyebrow">ЛЕТОПИСЬ</p><h2>События кампании</h2></div></div><div className="event-log">{activeCampaign.log.map((entry, index) => <div className="log-entry" key={index}><span>◈</span>{entry}</div>)}</div></section>
      </>}

      {tab === "history" && <section className="page-section"><p className="eyebrow">ТВОИ КАМПАНИИ</p><h2>История игр</h2><p className="section-intro">Продолжай старые партии или начинай новую историю.</p>{campaigns.length === 0 ? <div className="empty-state"><span>📚</span><h3>Пока нет кампаний</h3><p>Создай первую кампанию, выбери государство и начни управлять им.</p><button className="secondary-button" onClick={() => { setTab("world"); setActiveId(null); }} type="button">Создать кампанию</button></div> : <div className="history-list">{campaigns.map((campaign) => { const c = countries.find((item) => item.id === campaign.countryId)!; return <article className="history-card" key={campaign.id}><div className="history-flag">{c.flag}</div><div className="history-info"><strong>{campaign.title}</strong><span>{c.name} · {campaign.date} · Ход {campaign.turn}</span><small>{campaign.status === "active" ? "Активная кампания" : "Завершена"}</small></div><button className="secondary-button" onClick={() => openCampaign(campaign)} type="button">Открыть</button></article>; })}</div>}</section>}

      {tab === "online" && <section className="page-section"><p className="eyebrow">МУЛЬТИПЛЕЕР</p><h2>Онлайн-режим</h2><p className="section-intro">Играй вместе с другими правителями в одном историческом мире.</p><div className="feature-card"><span className="feature-icon">🤝</span><div><h3>Совместные партии</h3><p>Каждый игрок управляет своим государством, заключает союзы и соперничает с другими.</p></div><span className="coming-soon">СКОРО</span></div><div className="feature-card"><span className="feature-icon">🔎</span><div><h3>Комнаты и приглашения</h3><p>Создание закрытых лобби, приглашения друзей и поиск открытых партий.</p></div></div><div className="feature-card"><span className="feature-icon">💬</span><div><h3>Дипломатия игроков</h3><p>Переговоры, договоры, союзы и совместные решения.</p></div></div><p className="notice">Для настоящего мультиплеера потребуется сервер: он будет хранить партии, проверять приказы и синхронизировать ходы всех участников.</p></section>}

      {tab === "profile" && <section className="page-section"><p className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</p><h2>Профиль игрока</h2><div className="profile-card"><div className="avatar">{(player?.first_name || nickname).slice(0, 1).toUpperCase()}</div><div><h3>{player?.first_name || nickname}</h3><p>{player?.username ? "@" + player.username : "Игрок WorldDominance"}</p></div><span className="profile-level">НОВИЧОК</span></div><div className="stats-grid"><div className="stat-card"><strong>{campaigns.length}</strong><small>Кампаний создано</small></div><div className="stat-card"><strong>{campaigns.filter((c) => c.status === "finished").length}</strong><small>Завершено</small></div><div className="stat-card"><strong>{campaigns.reduce((sum, c) => sum + c.turn, 0)}</strong><small>Ходов сыграно</small></div></div><p className="notice">Профиль использует имя из Telegram. Данные кампаний сейчас хранятся локально на устройстве.</p></section>}

      <footer><span>WorldDominance © 2026</span><span>Тестовая сборка · Русский язык</span></footer>
    </main>
  );
}
