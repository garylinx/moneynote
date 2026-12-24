<script setup>
import { ref, onMounted } from 'vue'
import { api } from '../api'
const props = defineProps({ reason: String })
const status = ref(props.reason || '請使用已獲授權的 Google 帳號登入')
const googleButton = ref(null)
onMounted(async () => {
  try {
    if (!__GOOGLE_CLIENT_ID__) throw Error('請先設定 Google 用戶端 ID')
    const { nonce } = await api('nonce')
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.onerror = () => (status.value = '無法載入 Google 登入，請重新整理')
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: __GOOGLE_CLIENT_ID__,
        nonce,
        ux_mode: 'popup',
        callback: async ({ credential }) => {
          try {
            await api('login', { credential })
            location.reload()
          } catch (e) {
            status.value = e.message
          }
        },
      })
      window.google.accounts.id.renderButton(googleButton.value, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        locale: 'zh_TW',
      })
    }
    document.head.append(script)
  } catch (e) {
    status.value = e.message
  }
})
</script>
<template>
  <section id="gate">
    <img src="/lulu.png" alt="Lulu" />
    <h1>雲端記帳本</h1>
    <p role="status">{{ status }}</p>
    <div id="google" ref="googleButton" />
  </section>
</template>
