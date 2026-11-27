import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { carbonApi, goalsApi, badgesApi, leaderboardApi, tipsApi, challengesApi, friendsApi, tripsApi, churnApi } from './api'
import { useAuthStore } from './store'
import toast from 'react-hot-toast'

const u = () => useAuthStore.getState().user

export const useCarbonLogs      = (limit=30)  => useQuery({ queryKey:['logs',limit],      queryFn:()=>carbonApi.getLogs(limit),      enabled:!!u() })
export const useWeeklyEmissions = (weeks=16)  => useQuery({ queryKey:['weekly',weeks],     queryFn:()=>carbonApi.getWeekly(weeks),    enabled:!!u() })
export const usePredictions     = (days=90)   => useQuery({ queryKey:['predict',days],     queryFn:()=>carbonApi.getPredictions(days), enabled:!!u(), staleTime:30*60*1000 })
export const useGoals           = ()          => useQuery({ queryKey:['goals'],             queryFn:()=>goalsApi.getGoals(),            enabled:!!u() })
export const useAllBadges       = ()          => useQuery({ queryKey:['badges'],            queryFn:()=>badgesApi.getAll(),             staleTime:Infinity })
export const useUserBadges      = ()          => useQuery({ queryKey:['user_badges'],       queryFn:()=>badgesApi.getMine(),            enabled:!!u() })
export const useGlobalLeaderboard  = ()       => useQuery({ queryKey:['lb_global'],         queryFn:()=>leaderboardApi.global(),        staleTime:5*60*1000 })
export const useFriendsLeaderboard = ()       => useQuery({ queryKey:['lb_friends'],        queryFn:()=>leaderboardApi.friends(),       enabled:!!u() })
export const useTips            = (cat?:string) => useQuery({ queryKey:['tips',cat],        queryFn:()=>tipsApi.getTips(cat),           enabled:!!u() })
export const useCurrentChallenge= ()          => useQuery({ queryKey:['challenge'],         queryFn:()=>challengesApi.getCurrent() })
export const useFriends         = ()          => useQuery({ queryKey:['friends'],            queryFn:()=>friendsApi.getFriends(),        enabled:!!u() })
export const useRouteTrips      = ()          => useQuery({ queryKey:['trips'],              queryFn:()=>tripsApi.getTrips(),            enabled:!!u() })
export const useChurnScores     = ()          => useQuery({ queryKey:['churn'],              queryFn:()=>churnApi.getScores(),           enabled:u()?.role==='admin', staleTime:15*60*1000 })

export function useLogCarbon() {
  const qc = useQueryClient(); const { refreshUser } = useAuthStore()
  return useMutation({ mutationFn:(i:Record<string,unknown>)=>carbonApi.createLog(i), onSuccess:()=>{ qc.invalidateQueries({queryKey:['logs']}); qc.invalidateQueries({queryKey:['weekly']}); refreshUser(); toast.success('Activity logged! +50 XP 🌿') }, onError:()=>toast.error('Failed to log') })
}
export function useCreateGoal() {
  const qc = useQueryClient()
  return useMutation({ mutationFn:(d:Record<string,unknown>)=>goalsApi.createGoal(d), onSuccess:()=>{ qc.invalidateQueries({queryKey:['goals']}); toast.success('Goal created! +25 XP 🎯') }, onError:()=>toast.error('Failed to create goal') })
}
export function useUpdateGoal() {
  const qc = useQueryClient()
  return useMutation({ mutationFn:({id,...d}:Record<string,unknown>&{id:string})=>goalsApi.updateGoal(id,d), onSuccess:()=>qc.invalidateQueries({queryKey:['goals']}) })
}
export function useSaveTip() {
  const qc = useQueryClient()
  return useMutation({ mutationFn:(id:string)=>tipsApi.saveTip(id), onSuccess:()=>{ qc.invalidateQueries({queryKey:['tips']}); toast.success('Tip saved!') } })
}
export function useSaveTrip() {
  const qc = useQueryClient()
  return useMutation({ mutationFn:(d:Record<string,unknown>)=>tripsApi.saveTrip(d), onSuccess:()=>{ qc.invalidateQueries({queryKey:['trips']}); toast.success('Trip saved! +10 XP') } })
}
export function useAddFriend() {
  const qc = useQueryClient()
  return useMutation({ mutationFn:(username:string)=>friendsApi.addFriend(username), onSuccess:()=>{ qc.invalidateQueries({queryKey:['friends']}); toast.success('Friend added! +30 XP 👥') }, onError:(e:unknown)=>toast.error((e as {response?:{data?:{message?:string}}}).response?.data?.message??'Failed') })
}
export function useUpdateProfile() {
  const { refreshUser } = useAuthStore()
  return useMutation({ mutationFn:(d:Record<string,unknown>)=>import('./api').then(m=>m.profileApi.update(d)), onSuccess:()=>{ refreshUser(); toast.success('Profile updated!') }, onError:()=>toast.error('Failed to update profile') })
}
