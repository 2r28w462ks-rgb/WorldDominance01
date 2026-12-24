const scenarios = [
  {
    title: "Новый мировой порядок",
    date: "1 января 2025 года",
    description: "Начните современную кампанию и определите будущее мира.",
    status: "Доступен скоро",
  },
  {
    title: "Чистый лист",
    date: "Настраиваемая дата",
    description: "Создайте собственную альтернативную историческую эпоху.",
    status: "Редактор сценариев — в разработке",
  },
];

export default function App() {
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
        <div className="hero-actions">
          <button className="primary-button" disabled>
            Скоро — начать партию
          </button>
          <span className="hint">Игровой прототип находится в разработке</span>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ВЫБЕРИ СВОЮ ЭПОХУ</p>
            <h2>Сценарии</h2>
          </div>
          <span className="counter">02 / 02</span>
        </div>
        <div className="scenario-grid">
          {scenarios.map((scenario) => (
            <article className="scenario-card" key={scenario.title}>
              <span className="card-kicker">СЦЕНАРИЙ</span>
              <h3>{scenario.title}</h3>
              <p className="scenario-date">{scenario.date}</p>
              <p className="scenario-description">{scenario.description}</p>
              <span className="status">{scenario.status}</span>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <span>WorldDominance © 2026</span>
        <span>Ранний прототип · Русский язык</span>
      </footer>
    </main>
  );
}
