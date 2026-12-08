// The Java façade and the local interactive prototype expose the same representation.
export const demoMode = new URLSearchParams(window.location.search).get('mode') !== 'api';

const statuses = [
  { id: 'SENDED', label: 'Отправлено' },
  { id: 'UNDER_REVIEW', label: 'На рассмотрении' },
  { id: 'PUBLISHED', label: 'Опубликовано' },
  { id: 'NEEDS_REVISION', label: 'На доработке' },
];
const dossierStates = [
  { id: 'OPEN', label: 'Открыто' },
  { id: 'IN_PROGRESS', label: 'В работе' },
  { id: 'CLOSED', label: 'Закрыто' },
  { id: 'REVISION', label: 'На доработке' },
  { id: 'ADDITIONAL_REVIEW', label: 'Дополнительная проверка' },
];
const activities = [
  { id: 'INTAKE', label: 'Приём документов', type: 'INFO' },
  { id: 'DOCUMENT_CHECK', label: 'Проверка документов', type: 'INFO' },
  { id: 'ARCHIVE', label: 'Архивирование', type: 'SUCCESS' },
  { id: 'CORRECT', label: 'Внесение исправлений', type: 'WARNING' },
];
const transitions = [
  { transitionId: 101, statusId: 'SENDED', dossierStateId: 'OPEN', activityId: 'INTAKE' },
  { transitionId: 102, statusId: 'UNDER_REVIEW', dossierStateId: 'IN_PROGRESS', activityId: 'DOCUMENT_CHECK' },
  { transitionId: 103, statusId: 'PUBLISHED', dossierStateId: 'CLOSED', activityId: 'ARCHIVE' },
  { transitionId: 104, statusId: 'NEEDS_REVISION', dossierStateId: 'REVISION', activityId: 'CORRECT' },
  { transitionId: 105, statusId: 'UNDER_REVIEW', dossierStateId: 'IN_PROGRESS', activityId: 'INTAKE' },
  { transitionId: 106, statusId: 'UNDER_REVIEW', dossierStateId: 'ADDITIONAL_REVIEW', activityId: 'DOCUMENT_CHECK' },
];

const seeds = {
  '10482': { type: 'Заявка', number: 'З-10482', index: 1 },
  '20715': { type: 'Ходатайство', number: 'Х-20715', index: 0 },
  '31006': { type: 'Заявка', number: 'З-31006', index: 2 },
};
export const examples = Object.keys(seeds);
const memory = new Map();
const storagePrefix = 'lk-appeal-admin.demo.v1.';

export class AppealError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function readLocal(id) {
  if (!Object.hasOwn(seeds, id)) {
    throw new AppealError(404, 'NOT_FOUND', 'Заявка или ходатайство с таким ID не найдены.');
  }
  const { type, number, index } = seeds[id];
  const initial = {
    id, type, number, status: statuses[index], dossierState: dossierStates[index],
    activity: activities[index], version: 1,
  };
  let saved;
  try {
    saved = JSON.parse(window.localStorage.getItem(storagePrefix + id));
  } catch {
    // Local file previews and private browsing can restrict storage access.
  }
  const cached = memory.get(id);
  if (cached && (!saved || cached.version > saved.version)) saved = cached;
  if (!saved || !Number.isSafeInteger(saved.version) || saved.version < 1) return initial;
  const status = statuses.find(item => item.id === saved.statusId);
  const dossierState = dossierStates.find(item => item.id === saved.dossierStateId);
  const activity = activities.find(item => item.id === saved.activityId);
  return status && dossierState && activity
    ? { ...initial, status, dossierState, activity, version: saved.version }
    : initial;
}

function allowedLocal(record) {
  if (record.dossierState.id === 'CLOSED') {
    return { statuses: [record.status], dossierStates: [record.dossierState], activities: [record.activity], transitions: [] };
  }
  const targets = transitions.filter(target => (
    target.statusId !== record.status.id || target.dossierStateId !== record.dossierState.id || target.activityId !== record.activity.id
  ));
  return { statuses, dossierStates, activities, transitions: targets };
}

async function request(path, init) {
  let response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { Accept: 'application/json', ...init?.headers },
    });
  } catch {
    throw new AppealError(0, 'OFFLINE', 'Нет связи с сервером. Проверьте подключение и повторите запрос.');
  }
  let body;
  try { body = await response.json(); } catch { /* Handled below. */ }
  if (!response.ok) {
    const messages = {
      400: 'Сервер отклонил запрос. Проверьте введённые данные.',
      401: 'Сеанс завершён. Войдите в кабинет повторно.',
      403: 'Недостаточно прав для этой операции.',
      404: 'Заявка или ходатайство с таким ID не найдены.',
      409: 'Заявка была изменена другим пользователем.',
      422: 'Выбранные значения больше недоступны. Обновите карточку.',
    };
    throw new AppealError(response.status, body?.code, messages[response.status] || 'Сервис временно недоступен. Повторите запрос.');
  }
  if (!body) throw new AppealError(502, 'INVALID_RESPONSE', 'Не удалось прочитать ответ сервера. Повторите запрос.');
  return body;
}

const recordPath = id => '/api/appeals/' + encodeURIComponent(id);

export async function getRecord(id) {
  return demoMode ? readLocal(id) : request(recordPath(id));
}

export async function getOptions(id) {
  return demoMode ? allowedLocal(readLocal(id)) : request(recordPath(id) + '/options');
}

function updateLocal(id, changes) {
  const record = readLocal(id);
  if (changes.version !== record.version) {
    throw new AppealError(409, 'VERSION_CONFLICT', 'Заявка была изменена другим пользователем.');
  }
  const options = allowedLocal(record);
  const status = options.statuses.find(item => item.id === changes.statusId);
  const dossierState = options.dossierStates.find(item => item.id === changes.dossierStateId);
  const activity = options.activities.find(item => item.id === changes.activityId);
  if (record.status.id === changes.statusId && record.dossierState.id === changes.dossierStateId && record.activity.id === changes.activityId) return record;
  const target = options.transitions.find(item => item.statusId === changes.statusId && item.dossierStateId === changes.dossierStateId && item.activityId === changes.activityId);
  if (!status || !dossierState || !activity || !target) {
    throw new AppealError(422, 'INVALID_OPTION', 'Выбранные значения недоступны.');
  }
  const saved = { ...changes, version: record.version + 1 };
  memory.set(id, saved);
  try { window.localStorage.setItem(storagePrefix + id, JSON.stringify(saved)); } catch { /* In-memory fallback. */ }
  return { ...record, status, dossierState, activity, version: saved.version };
}

export async function setState(id, changes) {
  if (!demoMode) {
    return request(recordPath(id) + '/state', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
  }
  if (navigator.locks?.request) {
    return navigator.locks.request(storagePrefix + id, () => updateLocal(id, changes));
  }
  return updateLocal(id, changes);
}
