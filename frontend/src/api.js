const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(status, message, field = null) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

const FALLBACK_TEXT = {
  400: "Некорректные данные",
  401: "Требуется вход",
  403: "Недостаточно прав для этого действия",
  404: "Запись не найдена",
  409: "Конфликт данных",
  429: "Слишком много запросов, попробуйте позже",
};

function errorText(status, data) {
  if (status >= 500) {
    return "Ошибка на сервере, попробуйте позже";
  }
  return data?.error ?? FALLBACK_TEXT[status] ?? "Неизвестная ошибка";
}

export async function apiRequest(path, { method = "GET", body, csrf } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (csrf) {
    headers["X-CSRF-Token"] = csrf;
  }

  let response;
  try {
    response = await fetch(API_URL + path, {
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      0,
      "Нет связи с сервером. Проверьте, что бэкенд запущен.",
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // тело не JSON, оставляем null
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      errorText(response.status, data),
      data?.field ?? null,
    );
  }
  return data;
}

export function getTeams(limit = 20, offset = 0) {
  return apiRequest(`/api/teams?limit=${limit}&offset=${offset}`);
}

export function register(username, password) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: { username, password },
  });
}

// Вход: сервер ставит cookie, а в ответе возвращает CSRF-токен
export async function login(username, password) {
  const data = await apiRequest("/auth/session", {
    method: "POST",
    body: { username, password },
  });
  return data.csrf_token;
}

export function logout() {
  return apiRequest("/auth/logout", { method: "POST" });
}

export function getMe() {
  return apiRequest("/auth/me");
}

export function getCsrf() {
  return apiRequest("/auth/csrf");
}

export function createTeam(team, csrf) {
  return apiRequest("/api/teams", { method: "POST", body: team, csrf });
}

export function updateTeam(id, team, csrf) {
  return apiRequest(`/api/teams/${id}`, { method: "PATCH", body: team, csrf });
}

export function deleteTeam(id, csrf) {
  return apiRequest(`/api/teams/${id}`, { method: "DELETE", csrf });
}

export function getTeam(id) {
  return apiRequest(`/api/teams/${id}`);
}

export function getPlayers(teamId) {
  return apiRequest(`/api/teams/${teamId}/players`);
}

export function createPlayer(teamId, player, csrf) {
  return apiRequest(`/api/teams/${teamId}/players`, {
    method: "POST",
    body: player,
    csrf,
  });
}
