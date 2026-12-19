import { del, get, post, put, upload } from '@/api/request'
import type {
  ProfileView,
  SubjectBrief,
  UpdateProfilePayload,
  UploadResult,
} from '@/types/user'

/** 学员端个人中心接口（04 §4.3，P-M01~P-M08）与公开学科（P-B01） */

// P-M01 查看个人信息
export function getProfile(): Promise<ProfileView> {
  return get<ProfileView>('/profile')
}

// P-M02 修改个人资料
export function updateProfile(payload: UpdateProfilePayload): Promise<ProfileView> {
  return put<ProfileView>('/profile', payload)
}

// P-M03 修改密码（成功后全部旧令牌失效）
export function changePassword(payload: { oldPassword: string; newPassword: string }): Promise<void> {
  return put<void>('/profile/password', payload)
}

// P-M04 改绑手机号（双验证码校验）
export function rebindMobile(payload: {
  oldMobileCode: string
  newMobile: string
  newMobileCode: string
}): Promise<void> {
  return post<void>('/profile/mobile/rebind', payload)
}

// P-M05 解除第三方绑定
export function unbindOauth(bindingId: number): Promise<void> {
  return del<void>(`/profile/oauth-bindings/${bindingId}`)
}

// P-M06 完成新手引导
export function finishGuide(preferredSubjectId?: number | null): Promise<void> {
  return post<void>('/profile/guide', preferredSubjectId ? { preferredSubjectId } : {})
}

// P-M08 上传头像（JPG/PNG ≤2MB，返回 /files/ 链接）
export function uploadAvatar(file: File): Promise<UploadResult> {
  const form = new FormData()
  form.append('file', file)
  return upload<UploadResult>('/files/avatar', form)
}

// P-B01 公开学科列表
export function getSubjects(): Promise<SubjectBrief[]> {
  return get<SubjectBrief[]>('/subjects')
}