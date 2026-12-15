import { Plus } from 'lucide-react';
import { WORKLOG_STAGES } from '../../data/workflowLog';

export function ShipLogView() {
  return (
    <section aria-labelledby="log-title">
      <div className="doc-kicker">Чистый коносамент · Декабрь 2026</div>
      <h1 id="log-title" tabIndex={-1}>Судовой журнал</h1>
      <p className="doc-intro">Как я работал с AI над этим сайтом. От первого макета до проверок,
        которые пришлось добавить после запуска.</p>

      <article className="log-feature">
        <div>
          <div className="doc-kicker">Из ревью кода · 5 декабря</div>
          <h2>Семь тестов прошли. Запрос до модели не дошёл.</h2>
          <p>Я попросил AI собрать обработчик вопросов и проверить его тестами.
            Тесты запускали без ключа API, поэтому они не проверяли подготовку запроса к модели.
            Ошибку обнаружили при ревью.</p>
        </div>
        <div>
          <p>Python принимал скобки в примере JSON за поля шаблона.
            Вызов <code>.format()</code> завершался с <code>KeyError</code>.</p>
          <pre aria-label="Замена способа подстановки фактов"><code><del>− tpl.format(facts=data)</del>
            <ins>+ tpl.replace("{'{facts}'}", data)</ins></code></pre>
          <p>Теперь подставляются только факты. Я добавил тест с имитацией ответа модели,
            а саму ошибку перенёс в шестой раунд игры.</p>
        </div>
      </article>

      <div className="doc-section-heading">
        <h2>Ход разработки</h2>
        <a href="https://github.com/qwertynovo2026-dotcom/mox-clean-bl/blob/main/AI_WORKLOG.md"
          target="_blank" rel="noreferrer">Журнал на GitHub ↗</a>
      </div>
      <div className="log-list">
        {WORKLOG_STAGES.map(item => {
          const [index, title] = item.stage.split(' · ');
          return (
            <details key={item.stage}>
              <summary>
                <span className="doc-index">{item.date.slice(0, 5)}</span>
                <strong>{title}</strong>
                <span className="log-number">{index}</span>
                <Plus size={19} aria-hidden="true" />
              </summary>
              <div className="log-entry">
                <p>{item.summary}</p>
                <p>{item.humanVsAi}</p>
                {item.realFixes.length > 0 && (
                  <ul>{item.realFixes.map(fix => <li key={fix}>{fix}</li>)}</ul>
                )}
                <p><strong>Проверка. </strong>{item.verification}</p>
                <div className="doc-index">{item.tools}{item.duration && ' · ' + item.duration}</div>
              </div>
            </details>
          );
        })}
      </div>
      <p className="doc-note">На этапы 0–6 ушло около 13 часов. Для последующих этапов время отдельно
        не измерялось. Общего счётчика токенов за разработку я не вёл.</p>
    </section>
  );
}
