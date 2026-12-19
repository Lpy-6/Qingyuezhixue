import { get, post } from '@/api/request'
import type { HotStage, LearningOverview, PlatformStats } from '@/types/api'

/** 首页接口（04 §4.2，P-H01~P-H03）与新手引导完成（P-M06） */

/** P-H01 平台数据（公开） */
export function getPlatformStats(): Promise<PlatformStats> {
  return get('/home/platform-stats')
}

/** P-H02 热门阶段（公开，按已上架题目数倒序） */
export function getHotStages(): Promise<HotStage[]> {
  return get('/home/hot-stages')
}

/** P-H03 学习概览（登录） */
export function getLearningOverview(): Promise<LearningOverview> {
  return get('/home/learning-overview')
}

/** P-M06 完成新手引导：完成或跳过均落库，之后不再展示（结论 71） */
export function finishGuide(preferredSubjectId?: number): Promise<void> {
  return post('/profile/guide', preferredSubjectId ? { preferredSubjectId } : {})
}
