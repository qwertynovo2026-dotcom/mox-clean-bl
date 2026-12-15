import { ArrowUpRight } from 'lucide-react';
import { PORTFOLIO_CASES } from '../../data/portfolio';
import { CARGO_MANIFEST } from '../../data/manifest';

export function CargoManifestView() {
  return (
    <section aria-labelledby="manifest-title">
      <div className="doc-kicker">Грузовой манифест</div>
      <h1 id="manifest-title" tabIndex={-1}>Технологии</h1>
      <p className="doc-intro">Что я использую в каждом проекте и почему выбрал такой стек для портфолио.</p>
      <div className="tech-register">
        {PORTFOLIO_CASES.map(item => (
          <article key={item.id}>
            <span className="doc-index">{item.code}</span>
            <h2>{item.title}</h2>
            <div>
              <p>{item.summary}</p>
              <p className="tech-stack">{item.stack.join(' · ')}</p>
            </div>
            {item.linkUrl && (
              <a href={item.linkUrl} target="_blank" rel="noreferrer">
                {item.linkLabel} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
          </article>
        ))}
      </div>
      <div className="doc-section-heading">
        <h2>Как устроен «Чистый коносамент»</h2>
      </div>
      <div className="tech-choices">
        <div className="tech-legend" aria-hidden="true"><span>Задача</span><span>Мой выбор</span><span>Альтернатива</span></div>
        {CARGO_MANIFEST.map(row => (
          <article key={row.layer}>
            <h3>{row.layer}</h3>
            <div>
              <span className="tech-label">Мой выбор</span>
              <strong>{row.chosen}</strong>
              <p>{row.whyChosen}</p>
            </div>
            <div>
              <span className="tech-label">Альтернатива</span>
              <strong>{row.rejected}</strong>
              <p>{row.whyRejected}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
