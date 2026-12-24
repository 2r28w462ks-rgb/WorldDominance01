import { useEffect, useState } from "react";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready: () => void;
        expand: () => void;
        close: () => void;
        initData: string;
        initDataUnsafe?: { user?: { first_name?: string } };
        colorScheme?: "light" | "dark";
        platform?: string;
      };
    };
  }
}

const countries = [
  { name: "Российская Федерация", flag: "🇷🇺", capital: "Москва" },
  { name: "Соединённые Штаты", flag: "🇺🇸", capital: "Вашингтон" },
  { name: "Китай", flag: "🇨🇳", capital: "Пекин" },
  { name: "Франция", flag: "🇫🇷", capital: "Париж" },
  { name: "Германия", flag: "🇩🇪", capital: "Берлин" },
  { name: "Япония", flag: "🇯🇵", capital: "Токио" },
];

export default function App() {
  const [selected, setSelected] = useState("Российская Федерация");
  const [telegramReady, setTelegramReady] = useState(false);
  const [showNotice, setShowNotice] = useState(false);

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (webApp) {
      webApp.ready();
      webApp.expand();
      setTelegramReady(true);
    }
  }, []);

  const playerName = window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">WD</div>
        <div>
          <p className="eyebrow">ГЕОПОЛИТИЧЕСКАЯ СТРАТЕГИЯ</p>
          <h1>WorldDominance</h1>
        </div>
        <span className="version">PRE-ALPHA</span>
      </header>

      <section className="hero">
        <p className="eyebrow">ТВОЯ ИСТОРИЯ. ТВОИ РЕШЕНИЯ.</p>
        <h2>Измени ход истории</h2>
        <p className="hero-copy">
          Управляй государством, заключай союзы, развивай экономику и создавай
          собственную альтернативную реальность.
        </p>
        <div className="telegram-status">
          <span className={telegramReady ? "status-dot online" : "status-dot"} />
          {telegramReady ? "Telegram Mini App подключён" : "Режим предварительного просмотра"}
          {playerName ? ` · Привет, ${playerName}!` : ""}
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ПЕРВЫЙ ШАГ</p>
            <h2>Выбери государство</h2>
          </div>
          <span className="counter">01 / 03</span>
        </div>
        <p className="section-intro">Выбор страны станет отправной точкой твоей кампании.</p>
        <div className="country-grid">
          {countries.map((country) => (
            <button
              className={selected === country.name ? "country-card selected" : "country-card"}
              key={country.name}
              onClick={() => setSelected(country.name)}
              type="button"
            >
              <span className="country-flag">{country.flag}</span>
              <span className="country-info">
                <strong>{country.name}</strong>
                <small>Столица: {country.capital}</small>
              </span>
              <span className="country-check">{selected === country.name ? "✓" : ""}</span>
            </button>
          ))}
        </div>
        <div className="selection-panel">
          <div>
            <span className="eyebrow">ТВОЙ ВЫБОР</span>
            <strong>{countries.find((country) => country.name === selected)?.name}</strong>
          </div>
          <button className="primary-button" onClick={() => setShowNotice(true)} type="button">
            Продолжить
          </button>
        </div>
        {showNotice && (
          <p className="notice" role="status">
            Отлично! Выбор страны работает. Следующий этап — сценарии, карта и создание игровой партии.
          </p>
        )}
      </section>

      <footer>
        <span>WorldDominance © 2026</span>
        <span>Тестовая сборка · Русский язык</span>
      </footer>
    </main>
  );
}
