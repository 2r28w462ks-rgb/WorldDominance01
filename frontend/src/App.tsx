import { useEffect, useMemo, useState } from "react";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        close: () => void;
        initData: string;
        initDataUnsafe?: { user?: { first_name?: string; username?: string; id?: number } };
        colorScheme?: "light" | "dark";
        platform?: string;
      };
    };
  }
}

type Tab = "world" | "history" | "online" | "profile";

const countries = [
  { id: "ru", name: "Россия", flag: "🇷🇺", capital: "Москва", region: "Евразия", power: "Крупная держава" },
  { id: "us", name: "США", flag: "🇺🇸", capital: "Вашингтон", region: "Северная Америка", power: "Крупная держава" },
  { id: "cn", name: "Китай", flag: "🇨🇳", capital: "Пекин", region: "Восточная Азия", power: "Крупная держава" },
  { id: "fr", name: "Франция", flag: "🇫🇷", capital: "Париж", region: "Европа", power: "Региональная держава" },
  { id: "de", name: "Германия", flag: "🇩🇪", capital: "Берлин", region: "Европа", power: "Региональная держава" },
  { id: "jp", name: "Япония", flag: "🇯🇵", capital: "Токио", region: "Восточная Азия", power: "Региональная держава" },
];

const tabItems: { id: Tab; label: string; icon: string }[] = [
  { id: "world", label: "Мир", icon: "🌍" },
  { id: "history", label: "История", icon: "📜" },
  { id: "online", label: "Онлайн", icon: "⚔️" },
  { id: "profile", label: "Профиль", icon: "👤" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("world");
  const [selected, setSelected] = useState("ru");
  const [telegramReady, setTelegramReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [nickname, setNickname] = useState("Командующий");
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (webApp) {
      webApp.ready();
      webApp.expand();
      setTelegramReady(true);
      const firstName = webApp.initDataUnsafe?.user?.first_name;
      if (firstName) setNickname(firstName);
    }
  }, []);

  const player = window.Telegram?.WebApp?.initDataUnsafe?.user;
  const country = useMemo(() => countries.find((item) => item.id === selected)!, [selected]);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">WD</div>
        <div className="brand-copy">
          <p className="eyebrow">ГЕОПОЛИТИЧЕСКАЯ СТРАТЕГИЯ</p>
          <h1>WorldDominance</h1>
        </div>
        <span className="version">PRE-ALPHA</span>
      </header>

      <nav className="main-nav" aria-label="Главная навигация">
        {tabItems.map((item) => (
          <button key={item.id} className={tab === item.id ? "nav-item active" : "nav-item"} onClick={() => { setTab(item.id); setNotice(""); }} type="button">
            <span>{item.icon}</span><small>{item.label}</small>
          </button>
        ))}
      </nav>

      {tab === "world" && (
        <>
          <section className="hero compact-hero">
            <p className="eyebrow">ТВОЯ ИСТОРИЯ. ТВОИ РЕШЕНИЯ.</p>
            <h2>Измени ход истории</h2>
            <p className="hero-copy">Выбери государство и начни создавать собственную альтернативную историю.</p>
            <div className="telegram-status"><span className={telegramReady ? "status-dot online" : "status-dot"} />{telegramReady ? "Telegram Mini App подключён" : "Режим предварительного просмотра"}</div>
          </section>

          <section className="section">
            <div className="section-heading"><div><p className="eyebrow">КАРТА МИРА</p><h2>Выбери государство</h2></div><span className="counter">СЦЕНАРИЙ · 2026</span></div>
            <p className="section-intro">Нажми на страну на стратегической схеме или выбери её в списке ниже.</p>
            <div className="world-map" role="group" aria-label="Схематичная карта выбора стран">
              <div className="map-land north-america"><button className={selected === "us" ? "map-country chosen" : "map-country"} onClick={() => setSelected("us")} type="button">🇺🇸<span>США</span></button></div>
              <div className="map-land europe"><button className={selected === "fr" ? "map-country chosen" : "map-country"} onClick={() => setSelected("fr")} type="button">🇫🇷<span>Франция</span></button><button className={selected === "de" ? "map-country chosen" : "map-country"} onClick={() => setSelected("de")} type="button">🇩🇪<span>Германия</span></button></div>
              <div className="map-land asia"><button className={selected === "ru" ? "map-country chosen" : "map-country"} onClick={() => setSelected("ru")} type="button">🇷🇺<span>Россия</span></button><button className={selected === "cn" ? "map-country chosen" : "map-country"} onClick={() => setSelected("cn")} type="button">🇨🇳<span>Китай</span></button><button className={selected === "jp" ? "map-country chosen" : "map-country"} onClick={() => setSelected("jp")} type="button">🇯🇵<span>Япония</span></button></div>
              <span className="map-caption">ИНТЕРАКТИВНАЯ СХЕМА · 6 ГОСУДАРСТВ</span>
            </div>
            <div className="country-grid">
              {countries.map((item) => (
                <button className={selected === item.id ? "country-card selected" : "country-card"} key={item.id} onClick={() => setSelected(item.id)} type="button">
                  <span className="country-flag">{item.flag}</span><span className="country-info"><strong>{item.name}</strong><small>Столица: {item.capital}</small></span><span className="country-check">{selected === item.id ? "✓" : ""}</span>
                </button>
              ))}
            </div>
            <div className="selection-panel"><div><span className="eyebrow">ТВОЙ ВЫБОР</span><strong>{country.flag} {country.name}</strong><small>{country.capital} · {country.region}</small></div><button className="primary-button" onClick={() => { setStarted(true); setNotice("Страна выбрана! Создание полноценной кампании и сохранение партии — следующий этап разработки."); }} type="button">Начать кампанию</button></div>
            {notice && <p className="notice" role="status">{notice}</p>}
          </section>
        </>
      )}

      {tab === "history" && (
        <section className="page-section">
          <p className="eyebrow">ТВОИ КАМПАНИИ</p><h2>История игр</h2>
          <p className="section-intro">Здесь будут храниться начатые и завершённые партии.</p>
          <div className="empty-state"><span>📚</span><h3>Пока нет сохранённых партий</h3><p>Начни кампанию во вкладке «Мир» — позже она появится здесь с датой, страной и результатами.</p><button className="secondary-button" onClick={() => setTab("world")} type="button">Выбрать страну</button></div>
          {started && <p className="notice">Последний выбор: {country.flag} {country.name}. Полноценное сохранение партии ещё предстоит подключить.</p>}
        </section>
      )}

      {tab === "online" && (
        <section className="page-section">
          <p className="eyebrow">МУЛЬТИПЛЕЕР</p><h2>Онлайн-режим</h2>
          <p className="section-intro">Играй вместе с другими правителями в одном историческом мире.</p>
          <div className="feature-card"><span className="feature-icon">🤝</span><div><h3>Совместные партии</h3><p>Каждый игрок управляет своим государством, заключает союзы и соперничает с другими.</p></div><span className="coming-soon">СКОРО</span></div>
          <div className="feature-card"><span className="feature-icon">🔎</span><div><h3>Поиск игры</h3><p>Комнаты, приглашения друзей и список доступных партий.</p></div></div>
          <div className="feature-card"><span className="feature-icon">💬</span><div><h3>Дипломатия игроков</h3><p>Переговоры, договоры и совместные решения.</p></div></div>
          <p className="notice">Онлайн-вкладка уже добавлена в интерфейс. Для реальных матчей потребуется серверная система аккаунтов и синхронизации ходов.</p>
        </section>
      )}

      {tab === "profile" && (
        <section className="page-section">
          <p className="eyebrow">УЧЁТНАЯ ЗАПИСЬ</p><h2>Профиль игрока</h2>
          <div className="profile-card"><div className="avatar">{(player?.first_name || nickname).slice(0, 1).toUpperCase()}</div><div><h3>{player?.first_name || nickname}</h3><p>{player?.username ? "@" + player.username : "Игрок WorldDominance"}</p></div><span className="profile-level">НОВИЧОК</span></div>
          <div className="stats-grid"><div className="stat-card"><strong>0</strong><small>Сыграно партий</small></div><div className="stat-card"><strong>0</strong><small>Побед</small></div><div className="stat-card"><strong>0 ч</strong><small>В игре</small></div></div>
          <p className="notice">Профиль пока использует имя из Telegram. Статистика, достижения и синхронизация между устройствами появятся после подключения базы данных.</p>
        </section>
      )}

      <footer><span>WorldDominance © 2026</span><span>Тестовая сборка · Русский язык</span></footer>
    </main>
  );
}
