import { CARGO_MANIFEST } from '../../data/manifest';

export function CargoManifestView() {
  return (
    <section aria-label="Грузовой манифест стека">
      <div className="section-header">
        <div>
          <div className="mono-label">CARGO MANIFEST · TECH STACK DECISIONS</div>
          <h2 className="section-title">Грузовой манифест: выбор технологий через отсечённое лишнее</h2>
        </div>
      </div>

      <p className="lead-note" style={{ marginBottom: 14 }}>
        Стек выбран соразмерно масштабу задачи: быстрый отклик, ноль утечек ключей, жёсткий контроль
        бюджета и простая поддержка на VPS. На мобильном экране карточки перестраиваются в вертикальный
        стек без горизонтального скролла.
      </p>

      <div className="manifest-grid">
        {CARGO_MANIFEST.map((row) => (
          <article key={row.layer} className="manifest-card">
            <div>
              <div className="mono-label">Узел / Слой</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '14px', marginTop: 4 }}>
                {row.layer}
              </div>
            </div>

            <div>
              <div className="mono-label" style={{ color: 'var(--stamp-clean)' }}>
                Принято на борт: {row.chosen}
              </div>
              <p className="lead-note" style={{ fontSize: '13.5px', marginTop: 4 }}>
                {row.whyChosen}
              </p>
            </div>

            <div>
              <div className="mono-label" style={{ color: 'var(--stamp-warn)' }}>
                Отвергнуто: {row.rejected}
              </div>
              <p className="lead-note" style={{ fontSize: '13.5px', marginTop: 4 }}>
                {row.whyRejected}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
