import { create } from 'zustand'
import { authApi } from './api'

export interface User {
  _id: string; username: string; displayName: string; email: string
  avatarUrl?: string; country: string; role: 'user'|'admin'
  level: number; xp: number; currentStreak: number; longestStreak: number
  ecoScore: number; createdAt: string
}

interface AuthState {
  user: User|null; token: string|null; initialized: boolean; loading: boolean
  initialize: () => Promise<void>
  login: (email: string, password: string) => Promise<{error:string|null}>
  register: (data: Record<string,string>) => Promise<{error:string|null}>
  logout: () => void
  refreshUser: () => Promise<void>
}

const err = (e: unknown) => (e as {response?:{data?:{message?:string}}}).response?.data?.message ?? 'Error'

export const useAuthStore = create<AuthState>((set) => ({
  user: null, token: localStorage.getItem('gm_token'), initialized: false, loading: false,

  initialize: async () => {
    if (!localStorage.getItem('gm_token')) { set({ initialized:true }); return }
    try   { const { user } = await authApi.me(); set({ user, initialized:true }) }
    catch { localStorage.removeItem('gm_token'); set({ user:null, token:null, initialized:true }) }
  },

  login: async (email, password) => {
    set({ loading:true })
    try {
      const { token, user } = await authApi.login(email, password)
      localStorage.setItem('gm_token', token)
      set({ user, token, loading:false }); return { error:null }
    } catch(e) { set({ loading:false }); return { error:err(e) } }
  },

  register: async (data) => {
    set({ loading:true })
    try {
      const { token, user } = await authApi.register(data)
      localStorage.setItem('gm_token', token)
      set({ user, token, loading:false }); return { error:null }
    } catch(e) { set({ loading:false }); return { error:err(e) } }
  },

  logout: () => { localStorage.removeItem('gm_token'); set({ user:null, token:null }) },

  refreshUser: async () => {
    try { const { user } = await authApi.me(); set({ user }) } catch { /* ignore */ }
  },
}))
