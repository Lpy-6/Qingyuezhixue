import { onBeforeUnmount, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { sendSmsCode } from '@/api/auth'
import type { SmsCodeType } from '@/types/user'

const MOBILE_RE = /^1[3-9]\d{9}$/
// 改绑旧号时页面只持有脱敏手机号（如 138****8001），后端按当前登录用户解析真实号码
const MASKED_MOBILE_RE = /^1[3-9]\d\*{4}\d{4}$/

/** 短信验证码发送与 60 秒倒计时（P-A01），注册/登录/找回/改绑共用；devCode 为开发模式直显验证码 */
export function useSmsCode(getMobile: () => string) {
  const seconds = ref(0)
  const sending = ref(false)
  const devCode = ref<string | null>(null)
  const devMobile = ref('')
  let timer: number | undefined

  function stop(): void {
    if (timer) {
      window.clearInterval(timer)
      timer = undefined
    }
    seconds.value = 0
  }

  function start(secondsToWait = 60): void {
    stop()
    seconds.value = secondsToWait
    timer = window.setInterval(() => {
      seconds.value -= 1
      if (seconds.value <= 0) stop()
    }, 1000)
  }

  function errorText(err: unknown, fallback = '验证码发送失败，请稍后重试'): string {
    const e = err as { message?: string; code?: number }
    if (e?.code === 10005 || e?.code === 20006) return e.message || fallback
    if (e?.code === 20001) return e.message || '该手机号已注册，请直接登录'
    if (e?.code === 10003) return e.message || '该手机号尚未注册'
    if (e?.code === 10002) return e.message || '无权发送'
    return e?.message || fallback
  }

  async function send(type: SmsCodeType): Promise<boolean> {
    const mobile = getMobile().trim()
    const validPattern = type === 'rebind_old' ? MASKED_MOBILE_RE : MOBILE_RE
    if (!MOBILE_RE.test(mobile) && !(type === 'rebind_old' && validPattern.test(mobile))) {
      ElMessage.warning('请输入正确的 11 位手机号')
      return false
    }
    if (seconds.value > 0 || sending.value) return false
    sending.value = true
    try {
      const result = await sendSmsCode(mobile, type)
      start(60)
      // 开发模式：后端把验证码放在 devCode 返回，直接在上方展示并提示
      devCode.value = result.devCode ?? null
      devMobile.value = mobile
      if (devCode.value) {
        ElMessage.success(`验证码已发送：${devCode.value}（开发模式直显）`)
      } else {
        ElMessage.success('验证码已发送，5 分钟内有效')
      }
      return true
    } catch (err) {
      ElMessage.error(errorText(err))
      return false
    } finally {
      sending.value = false
    }
  }

  onBeforeUnmount(stop)

  return { seconds, sending, devCode, devMobile, send, errorText }
}