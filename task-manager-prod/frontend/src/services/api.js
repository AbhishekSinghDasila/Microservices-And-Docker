const BASE = '/api'

function getToken() {
  return localStorage.getItem('token')
}

async function request(path, options = {}) {
  const token = getToken()
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`)
  return data
}

export const api = {
  // Auth
  register: (body) => request('/users/register', { method: 'POST', body: JSON.stringify(body) }),
  login:    (body) => request('/users/login',    { method: 'POST', body: JSON.stringify(body) }),
  me:       ()     => request('/users/me'),

  // Tasks
  getTasks:    (params = {}) => {
    const q = new URLSearchParams(params).toString()
    return request(`/tasks${q ? '?' + q : ''}`)
  },
  createTask:  (body)    => request('/tasks',       { method: 'POST',   body: JSON.stringify(body) }),
  updateTask:  (id, body) => request(`/tasks/${id}`, { method: 'PUT',    body: JSON.stringify(body) }),
  deleteTask:  (id)      => request(`/tasks/${id}`, { method: 'DELETE' }),

  // Notifications
  getNotifications: (userId) => request(`/notifications/${userId}`),
  markRead:         (id)     => request(`/notifications/${id}/read`, { method: 'PATCH' }),
}
