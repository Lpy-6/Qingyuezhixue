/** 统一响应体（后端 common/response/R.java 对应） */
export interface R<T> {
  code: number
  message: string
  data: T
  fieldErrors?: Record<string, string>
}

/** 统一分页结构 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}
