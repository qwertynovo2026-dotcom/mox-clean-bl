interface ActRecipientProps {
  companyName: string;
  onSave: (name: string, skipped: boolean) => void;
}

export function ActRecipient({ companyName, onSave }: ActRecipientProps) {
  return (
    <details className="act-recipient no-print">
      <summary>{companyName ? 'Изменить получателя акта' : 'Указать получателя акта'}</summary>
      <form onSubmit={event => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get('company') ?? '').trim();
        onSave(value, !value);
        const details = event.currentTarget.closest('details');
        if (details) {
          details.open = false;
          details.querySelector('summary')?.focus();
        }
      }}>
        <label htmlFor="act-company">Компания (по желанию)</label>
        <input id="act-company" name="company" maxLength={80} defaultValue={companyName}
          autoComplete="organization" aria-describedby="recipient-help" />
        <p id="recipient-help">После сохранения название появится в акте и журнале посещений.
          {companyName && ' Пустое поле уберёт название только из акта.'}</p>
        <button type="submit" className="btn">Сохранить</button>
      </form>
    </details>
  );
}
