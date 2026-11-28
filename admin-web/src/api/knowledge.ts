import { get, post, put } from '@/api/request'
import type { KnowledgeCreateResult, KnowledgeNodeView } from '@/types/api'

/** 知识点树管理接口（04 §5.8，A-K01~A-K04；A-K05 批量设知识点在 question.ts） */

export function listKnowledgeNodes(subjectId?: number): Promise<KnowledgeNodeView[]> {
  return get('/knowledge-nodes', { subjectId })
}

export function createKnowledgeNode(data: {
  subjectId: number
  parentId?: number
  name: string
  sortOrder?: number
}): Promise<KnowledgeCreateResult> {
  return post('/knowledge-nodes', data)
}

/** 仅名称/排序；不提供删除接口（D4-11） */
export function updateKnowledgeNode(
  id: number,
  data: { name?: string; sortOrder?: number; version?: number },
): Promise<KnowledgeNodeView> {
  return put(`/knowledge-nodes/${id}`, data)
}

/** 启用/停用（停用不参与新录入，不影响历史） */
export function updateKnowledgeNodeStatus(id: number, status: number): Promise<KnowledgeNodeView> {
  return put(`/knowledge-nodes/${id}/status`, { status })
}
