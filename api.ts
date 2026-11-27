import axios from 'axios'

export const api = axios.create({ baseURL: '/api', timeout: 20000 })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('gm_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})
api.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) { localStorage.removeItem('gm_token'); window.location.href = '/login' }
  return Promise.reject(err)
})

const d = (r: { data: { data: unknown } }) => r.data.data

export const authApi = {
  register: (b: Record<string,string>) => api.post('/auth/register', b).then(r => r.data),
  login:    (email: string, password: string) => api.post('/auth/login', { email, password }).then(r => r.data),
  me:       () => api.get('/auth/me').then(r => r.data),
}
export const carbonApi = {
  getLogs:      (limit=30) => api.get(`/carbon?limit=${limit}`).then(d),
  createLog:    (inputs: Record<string,unknown>) => api.post('/carbon', inputs).then(d),
  getWeekly:    (weeks=16) => api.get(`/carbon/weekly?weeks=${weeks}`).then(d),
  getPredictions:(days=90)  => api.get(`/carbon/predict?days=${days}`).then(d),
}
export const goalsApi = {
  getGoals:    () => api.get('/goals').then(d),
  createGoal:  (data: Record<string,unknown>) => api.post('/goals', data).then(d),
  updateGoal:  (id: string, data: Record<string,unknown>) => api.patch(`/goals/${id}`, data).then(d),
  deleteGoal:  (id: string) => api.delete(`/goals/${id}`),
}
export const badgesApi = {
  getAll:  () => api.get('/badges').then(d),
  getMine: () => api.get('/badges/mine').then(d),
}
export const leaderboardApi = {
  global:  () => api.get('/leaderboard/global').then(d),
  friends: () => api.get('/leaderboard/friends').then(d),
}
export const tipsApi = {
  getTips: (cat?: string) => api.get(`/tips${cat?`?category=${cat}`:''}`).then(d),
  saveTip: (id: string) => api.patch(`/tips/${id}/save`),
  likeTip: (id: string) => api.patch(`/tips/${id}/like`),
}
export const challengesApi = {
  getCurrent: () => api.get('/challenges/current').then(d),
}
export const friendsApi = {
  getFriends:  () => api.get('/friends').then(d),
  addFriend:   (username: string) => api.post('/friends/add', { username }),
}
export const tripsApi = {
  getTrips:  () => api.get('/trips').then(d),
  saveTrip:  (data: Record<string,unknown>) => api.post('/trips', data).then(d),
}
// AI calls — now handled on the server
export const aiApi = {
  call: (payload: Record<string,unknown>) => api.post('/ai/analyze', payload).then(d),
}
export const mlApi = {
  health:   () => api.get('/ml/health').then(r => r.data),
  nextWeek: () => api.get('/ml/predict/next-week').then(d),
  forecast: (weeks=13) => api.get(`/ml/predict/forecast?weeks=${weeks}`).then(d),
  churn:    () => api.get('/ml/predict/churn').then(d),
  ecoScore: () => api.get('/ml/predict/eco-score').then(d),
  anomaly:  () => api.get('/ml/predict/anomaly').then(d),
}
export const profileApi = {
  update: (data: Record<string,unknown>) => api.patch('/profile', data).then(d),
}
export const churnApi = {
  getScores: () => api.get('/churn').then(d),
}
