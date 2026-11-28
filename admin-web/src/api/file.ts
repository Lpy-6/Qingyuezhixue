import { request } from '@/api/request'
import type { R } from '@/types/api'

/** 文件接口（04 §5.17，A-F01） */

/** A-F01 上传图片：FormData 携带 file，返回站内 /files/ 链接（类型与大小以后端校验为准） */
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  const res = await request.post<R<{ url: string }>>('/files/image', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data.data.url
}
