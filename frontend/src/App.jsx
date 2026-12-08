import React, { useEffect, useRef, useState } from 'react';
import { demoMode, examples, getOptions, getRecord, setState } from './api.js';

const iconPaths = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  settings: <><path d="m9.2 4 .8-2h4l.8 2 2 .9 2.2-.3 2 3.4-1.4 1.8v2.4L21 14l-2 3.5-2.2-.4-2 .9-.8 2h-4l-.8-2-2-.9-2.2.4L3 14l1.4-1.8V9.8L3 8l2-3.4 2.2.3z" /><circle cx="12" cy="11.1" r="3" /></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18" />,
  caret: <path d="m8 10 4 4 4-4" />,
  right: <path d="m9 6 6 6-6 6" />,
  file: <><path d="M5 3h10l4 4v14H5z" /><path d="M14 3v5h5M8.5 12h7M8.5 16h5" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
  sliders: <><path d="M4 7h3m5 0h8M4 17h8m5 0h3" /><circle cx="9.5" cy="7" r="2.5" /><circle cx="14.5" cy="17" r="2.5" /></>,
  shield: <><path d="M12 2.8c3 2.1 6 3.1 8 3.4v5.6c0 4.9-3.6 7.8-8 9.5-4.4-1.7-8-4.6-8-9.5V6.2C6 5.9 9 4.9 12 2.8Z" /><path d="m8.6 12 2.2 2.2 4.6-4.7" /></>,
  arrow: <path d="M4 12h15m-5-5 5 5-5 5" />,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  alert: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5m0 4v.1" /></>,
  activity: <path d="M2 12h5l3-7 4 14 3-7h5" />,
  dot: <><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" /></>,
  folder: <path d="M3 6h6l2 2h10v12H3z" />,
};

function Icon({ name, className = '' }) {
  return <svg className={'icon ' + className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{iconPaths[name]}</svg>;
}

function EmptyIllustration() {
  return <svg className="empty-illustration" width="102" height="74" viewBox="0 0 102 74" fill="none" aria-hidden="true">
    <path d="M27 15a5 5 0 0 1 4.4-5.5l37-4a5 5 0 0 1 5.5 4.4l4 42a5 5 0 0 1-4.5 5.5l-37 4a5 5 0 0 1-5.5-4.4z" fill="#eef2ff" stroke="#b1bde7" strokeWidth="1.3"/>
    <g transform="rotate(5 46 39)"><rect x="21" y="13" width="47" height="49" rx="5" fill="#fff" stroke="#8f9ec4" strokeWidth="1.4"/><path d="M30 25h20m-20 7h28m-28 7h22m-22 7h12" stroke="#b2bdd6" strokeWidth="2" strokeLinecap="round"/></g>
    <circle cx="65" cy="48" r="12" fill="#eef2ff" stroke="#677dc4" strokeWidth="2"/><path d="m74 57 8 8" stroke="#677dc4" strokeWidth="4" strokeLinecap="round"/><circle cx="65" cy="48" r="7.7" stroke="#c3cdec"/><circle cx="15" cy="48" r="1.7" fill="#bdc9eb"/><path d="M83 16v6m-3-3h6" stroke="#b8c5e8" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>;
}

function Sidebar({ mobileOpen, closeDrawer }) {
  const [settingsOpen, setSettingsOpen] = useState(true);
  const [appealsOpen, setAppealsOpen] = useState(true);
  const firstItem = useRef(null);
  const sidebar = useRef(null);
  useEffect(() => {
    if (!mobileOpen) return;
    firstItem.current?.focus();
    const handleKey = event => {
      if (event.key === 'Escape') closeDrawer();
      if (event.key !== 'Tab') return;
      const buttons = Array.from(sidebar.current.querySelectorAll('button, a[href]'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);
  return <>
    {mobileOpen && <button className="drawer-backdrop" aria-label="Закрыть меню" onClick={closeDrawer} tabIndex={-1} />}
    <aside ref={sidebar} className={'sidebar' + (mobileOpen ? ' is-open' : '')} id="main-navigation" aria-label="Основная навигация">
      <div className="brand"><div className="brand-mark" aria-hidden="true"><Icon name="layers" /></div><div className="brand-copy"><strong>Личный кабинет</strong><small>Администрирование</small></div></div>
      <nav className="side-nav" aria-label="Разделы кабинета">
        <div className="nav-label">Навигация</div>
        <div className="nav-group">
          <button ref={firstItem} type="button" className="nav-row" onClick={() => setSettingsOpen(value => !value)} aria-expanded={settingsOpen} aria-controls="settings-menu"><Icon name="settings" /><span>Настройки</span><Icon name="caret" className={settingsOpen ? 'nav-caret is-open' : 'nav-caret'} /></button>
          {settingsOpen && <div id="settings-menu" className="nav-tree">
            <span className="nav-child nav-static">Шаблоны</span>
            <button type="button" className="nav-child nav-appeals" onClick={() => setAppealsOpen(value => !value)} aria-expanded={appealsOpen} aria-controls="appeals-menu"><span>Управление обращениями</span><Icon name="caret" className={appealsOpen ? 'nav-caret is-open' : 'nav-caret'} /></button>
            {appealsOpen && <div id="appeals-menu" className="nav-subtree"><a href="#appeal-management" aria-current="page" className="nav-leaf" onClick={() => { if (mobileOpen) closeDrawer(); }}><span className="leaf-dot" aria-hidden="true" />Управление статусами и состояниями</a></div>}
          </div>}
        </div>
      </nav>
      <div className="sidebar-footer"><Icon name="shield" /><span>Административная панель</span></div>
    </aside>
  </>;
}

function PanelHeading({ icon, title, description, id, children }) {
  return <header className="panel-heading">
    <span className={'section-icon section-' + icon}><Icon name={icon} /></span>
    <div className="panel-title"><h2 id={id}>{title}</h2>{description && <p>{description}</p>}</div>
    {children}
  </header>;
}

const fields = [
  { field: 'statusId', name: 'statuses', current: 'status', label: 'Какой статус присвоить', summary: 'Текущий статус', icon: 'dot' },
  { field: 'dossierStateId', name: 'dossierStates', current: 'dossierState', label: 'Какое досье-состояние присвоить', summary: 'Досье-состояние', icon: 'folder' },
  { field: 'activityId', name: 'activities', current: 'activity', label: 'Какую присвоить активность', summary: 'Текущая активность', icon: 'activity' },
];

const currentDraft = record => ({ statusId: record.status.id, dossierStateId: record.dossierState.id, activityId: record.activity.id });
const matches = (left, right) => fields.every(({ field }) => left[field] === right[field]);
const emptyCatalog = { statuses: [], dossierStates: [], activities: [], transitions: [] };
const exampleNames = { '10482': 'Заявка', '20715': 'Ходатайство', '31006': 'Закрытая заявка' };

// Each visible combination must resolve to one of the transitions offered for this appeal.
function availableValues(options, targets, key, draft) {
  const index = fields.findIndex(({ field }) => field === key);
  const allowed = targets.filter(target => fields.slice(0, index).every(({ field }) => target[field] === draft[field]));
  return options[fields[index].name].filter(entry => allowed.some(target => target[key] === entry.id));
}

function formatError(error) {
  return error?.message || 'Не удалось выполнить запрос. Повторите попытку.';
}

function validateRecord(record) {
  if (!record || !record.id || !record.number || !record.type || !Number.isInteger(record.version) || fields.some(({ current }) => !record[current]?.id || !record[current]?.label)) {
    throw new Error('В ответе сервера отсутствуют данные о текущем состоянии.');
  }
  return record;
}

function validateOptions(options) {
  if (!options || [...fields.map(field => field.name), 'transitions'].some(key => !Array.isArray(options[key]))) {
    throw new Error('Не удалось получить список доступных переходов.');
  }
  return options;
}

export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [inputError, setInputError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [record, setRecord] = useState(null);
  const [options, setOptions] = useState(emptyCatalog);
  const [draft, setDraft] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [searchError, setSearchError] = useState('');
  const inputRef = useRef(null);
  const menuRef = useRef(null);
  const requestId = useRef(0);

  function closeDrawer() {
    setMobileOpen(false);
    menuRef.current?.focus();
  }

  function clearRecord() {
    setRecord(null);
    setDraft(null);
    setOptions(emptyCatalog);
    setFeedback(null);
    setSearchError('');
  }

  function changeQuery(value) {
    requestId.current++;
    setQuery(value);
    setInputError('');
    setLoading(false);
    clearRecord();
  }

  async function lookup(rawId) {
    const attempt = ++requestId.current;
    const id = rawId.trim();
    clearRecord();
    setQuery(id);
    setLoading(false);
    if (!id) {
      setInputError('Введите id заявки/ходатайства');
      inputRef.current?.focus();
      return;
    }
    setInputError('');
    setLoading(true);
    try {
      const [nextRecord, nextOptions] = await Promise.all([getRecord(id).then(validateRecord), getOptions(id).then(validateOptions)]);
      if (requestId.current !== attempt) return;
      setRecord(nextRecord);
      setOptions(nextOptions);
      setDraft(currentDraft(nextRecord));
    } catch (error) {
      if (requestId.current === attempt) setSearchError(formatError(error));
    } finally {
      if (requestId.current === attempt) setLoading(false);
    }
  }

  const current = record && currentDraft(record);
  const targets = current ? [current, ...options.transitions] : [];
  const hasCatalogs = fields.every(({ name }) => options[name].length > 0);
  const changed = Boolean(current && draft && !matches(current, draft));
  const valid = changed && options.transitions.some(target => matches(target, draft));
  const canApply = valid && hasCatalogs && !saving;

  function choose(key, value) {
    const next = { ...draft, [key]: value };
    const index = fields.findIndex(({ field }) => field === key);
    for (const { field } of fields.slice(index + 1)) {
      const allowed = availableValues(options, targets, field, next);
      if (!allowed.some(item => item.id === next[field])) next[field] = allowed[0]?.id || '';
    }
    setDraft(next);
    setFeedback(null);
  }

  async function apply(event) {
    event.preventDefault();
    if (!canApply) return;
    setSaving(true);
    setFeedback(null);
    let updated = null;
    try {
      updated = validateRecord(await setState(record.id, { ...draft, version: record.version }));
      setRecord(updated);
      setDraft(currentDraft(updated));
      setOptions(validateOptions(await getOptions(record.id)));
      setFeedback({ type: 'success', text: 'Изменения сохранены.' });
    } catch (error) {
      if (updated) {
        setOptions(emptyCatalog);
        setFeedback({ type: 'warning', text: 'Изменения сохранены. Повторите поиск, чтобы обновить список доступных переходов.' });
      } else if (error.status === 409) {
        try {
          const [latest, allowed] = await Promise.all([getRecord(record.id).then(validateRecord), getOptions(record.id).then(validateOptions)]);
          setRecord(latest);
          setDraft(currentDraft(latest));
          setOptions(allowed);
          setFeedback({ type: 'warning', text: 'Заявка была изменена другим пользователем. Карточка обновлена. Проверьте значения и выберите переход заново.' });
        } catch {
          setOptions(emptyCatalog);
          setFeedback({ type: 'error', text: 'Заявка была изменена. Повторите поиск, чтобы получить актуальные данные.' });
        }
      } else {
        if (error.status === 422 || error.status === 404) setOptions(emptyCatalog);
        setFeedback({ type: 'error', text: formatError(error) });
      }
    } finally {
      setSaving(false);
    }
  }

  return <div className="app-shell">
    <Sidebar mobileOpen={mobileOpen} closeDrawer={closeDrawer} />
    <div className="workspace">
      <header className="topbar">
        <button ref={menuRef} type="button" className="mobile-menu-btn" aria-label="Открыть меню" aria-controls="main-navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)}><Icon name="menu" /></button>
        <nav className="breadcrumbs" aria-label="Хлебные крошки"><span>Администрирование</span><Icon name="right" /><strong>Управление обращениями</strong></nav>
        <div className="profile"><span className="avatar" aria-hidden="true">АД</span><span>Администратор</span></div>
      </header>
      <main className="main" id="appeal-management">
        <div className="page-heading"><div className="heading-copy"><div className="eyebrow">Обращения</div><h1>Управление статусами и состояниями</h1><p>Просматривайте и изменяйте состояние заявок и ходатайств.</p></div>
          {demoMode && <span className="mode-pill"><span className="mode-dot" aria-hidden="true" />Демо-режим</span>}
        </div>
        <section className="lookup-card panel" aria-labelledby="lookup-heading">
          <PanelHeading icon="search" title="Поиск обращения" description="Найдите заявку или ходатайство по идентификатору." id="lookup-heading" />
          <div className={'lookup-content card-body' + (demoMode ? '' : ' api-lookup')}><form className="lookup-form" onSubmit={event => { event.preventDefault(); lookup(query); }} noValidate>
            <label className="field-label" htmlFor="appeal-id">Введите Id заявки</label>
            <div className="lookup-row"><div className={'input-wrap' + (inputError ? ' is-invalid' : '')}><Icon name="search" /><input ref={inputRef} id="appeal-id" value={query} onChange={event => changeQuery(event.target.value)} disabled={saving} placeholder={demoMode ? 'Например, 10482' : 'Идентификатор заявки'} autoComplete="off" spellCheck={false} aria-required="true" aria-invalid={Boolean(inputError)} aria-describedby={inputError ? 'id-error' : undefined} /></div>
              {inputError && <p className="field-error" id="id-error" role="alert">{inputError}</p>}
              <button type="submit" className="primary-button lookup-button" disabled={saving || loading}>{loading ? 'Загрузка…' : 'Показать текущее состояние'}<Icon name="arrow" /></button>
            </div>
          </form>
          {demoMode && <aside className="examples" aria-label="Примеры обращений"><span className="examples-title">Примеры обращений</span>{examples.map(id => <button key={id} type="button" className={'example-chip' + (query === id ? ' is-selected' : '')} onClick={() => lookup(id)} disabled={saving}><span className="example-id">{id}</span><span className="example-name">{exampleNames[id]}</span><Icon name="right" /></button>)}</aside>}
          {searchError && <p className="lookup-error feedback error" role="alert"><Icon name="alert" />{searchError}</p>}
          </div>
        </section>
        <section className="state-panel panel" aria-labelledby="current-state-heading" aria-busy={loading}>
          <PanelHeading icon="layers" title="Текущее состояние" id="current-state-heading" />
          {!record ? <div className="empty-state"><EmptyIllustration /><h3>{loading ? 'Загружаем обращение' : 'Обращение не выбрано'}</h3><p>{loading ? 'Получаем текущее состояние заявки.' : demoMode ? 'Введите ID или выберите пример, чтобы увидеть данные обращения.' : 'Введите ID, чтобы увидеть данные обращения.'}</p></div> :
            <div className="record-body card-body"><div className="record-ident"><div className="ident-field"><span className="ident-label">Тип заявки</span><span className="record-type"><Icon name="file" />{record.type}</span></div><div className="ident-field"><span className="ident-label">Номер заявки</span><strong>{record.number}</strong></div></div>
              <div className="current-grid">{fields.map(({ current: key, summary, icon }) => <div className={'value-tile tile-' + key} key={key}><span className="value-label"><Icon name={icon} />{summary}</span><strong className={'value-data value-' + key}>{record[key].label}</strong></div>)}</div>
            </div>}
        </section>
        {record && draft && <section className="edit-panel panel" aria-labelledby="edit-heading">
          <PanelHeading icon="sliders" title="Изменение состояния" description="Выберите значения доступного перехода." id="edit-heading" />
          <form onSubmit={apply} className="edit-form">
            <div className="edit-grid">{fields.map(({ field, label }) => {
              const items = availableValues(options, targets, field, draft);
              return <div key={field} className="select-field"><label htmlFor={field}>{label}</label><div className="select-wrap"><select id={field} value={items.some(item => item.id === draft[field]) ? draft[field] : ''} disabled={saving || !hasCatalogs || items.length < 2} onChange={event => choose(field, event.target.value)}>
                {!items.length && <option value="">Нет доступных значений</option>}
                {items.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
              </select><Icon name="caret" /></div></div>;
            })}</div>
            {feedback && <div className={'feedback ' + feedback.type} role={feedback.type === 'error' ? 'alert' : 'status'}><Icon name={feedback.type === 'success' ? 'check' : 'alert'} /><span>{feedback.text}</span></div>}
            <div className="edit-footer"><p>{!hasCatalogs ? 'Список значений недоступен. Повторите поиск.' : !options.transitions.length ? 'Для этого обращения нет доступных переходов.' : changed ? 'Изменения готовы к применению.' : 'Выберите новое значение для применения.'}</p><button className="primary-button apply-button" disabled={!canApply} type="submit">{saving ? 'Сохранение…' : 'Применить'}<Icon name="check" /></button></div>
          </form>
        </section>}
      </main>
    </div>
  </div>;
}
