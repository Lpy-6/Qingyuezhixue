import type { Directive } from 'vue'
import { useUserStore } from '@/store/user'

/**
 * v-permission：按钮级权限控制（结论 110）。
 * 用法：v-permission="'system:user:create'"，无权限时移除元素。
 */
const permission: Directive<HTMLElement, string | string[]> = {
  mounted(el, binding) {
    const userStore = useUserStore()
    const required = Array.isArray(binding.value) ? binding.value : [binding.value]
    if (required.length > 0 && !required.some((code) => userStore.hasPermission(code))) {
      el.parentElement?.removeChild(el)
    }
  },
}

export default permission
