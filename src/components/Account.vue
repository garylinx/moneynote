<script setup>
import { ref } from 'vue'
import {
  ShieldCheck,
  Trash2,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  MonitorSmartphone,
  History,
} from '@lucide/vue'
import { api } from '../api'
defineProps({ user: Object })
const emit = defineEmits(['changed', 'logout'])
const dialog = ref(),
  page = ref(''),
  data = ref({}),
  email = ref(''),
  busy = ref(false),
  message = ref('')
const labels = {
  security: '帳號與安全',
  trash: '垃圾桶',
  access: '使用者與備份',
}
const stamp = (t) =>
  new Date(t * 1000).toLocaleString('zh-TW', {
    dateStyle: 'short',
    timeStyle: 'short',
  })
const remaining = (t) => Math.max(0, Math.ceil((t - Date.now() / 1000) / 86400))
defineExpose({
  open() {
    show('')
    dialog.value.showModal()
  },
})
async function show(target) {
  if (busy.value) return
  message.value = ''
  data.value = {}
  email.value = ''
  page.value = target
  dialog.value.scrollTop = 0
  if (!target) return
  busy.value = true
  try {
    data.value = await api(target)
  } catch (e) {
    message.value = e.message
  } finally {
    busy.value = false
  }
}
async function act(path, body, prompt) {
  if (busy.value || (prompt && !confirm(prompt))) return
  busy.value = true
  message.value = ''
  try {
    await api(path, body)
    if (body.all) {
      location.reload()
      return
    }
    if (path === 'restore') emit('changed', '已還原紀錄')
    busy.value = false
    await show(page.value)
  } catch (e) {
    message.value = e.message
  } finally {
    busy.value = false
  }
}
function grant(address, enabled) {
  const mail = address.trim().toLowerCase()
  act(
    'access',
    { email: mail, enabled },
    enabled
      ? '允許 ' + mail + ' 登入並建立自己的帳本？'
      : '停用 ' + mail + ' 並登出此帳號的所有裝置？帳目會保留。',
  )
}
function logout() {
  dialog.value.close()
  emit('logout')
}
</script>
<template>
  <dialog
    ref="dialog"
    class="account"
    aria-labelledby="account-title"
    @cancel="busy && $event.preventDefault()"
  >
    <div class="accountHead">
      <button v-if="page" :disabled="busy" aria-label="返回" @click="show('')">
        <ChevronLeft />
      </button>
      <h2 id="account-title">{{ labels[page] || '我的帳號' }}</h2>
      <button aria-label="關閉" :disabled="busy" @click="dialog.close()">
        <X />
      </button>
    </div>
    <p role="status" v-if="message || busy">{{ message || '處理中…' }}</p>
    <template v-if="!page">
      <section class="profile">
        <strong>{{ user.name }}</strong> ·
        {{ user.originalOwner ? '管理員' : '使用者' }}<br />{{ user.email }}
      </section>
      <button class="link" @click="show('security')">
        <ShieldCheck />帳號與安全<ChevronRight />
      </button>
      <button class="link" @click="show('trash')">
        <Trash2 />垃圾桶<ChevronRight />
      </button>
      <button v-if="user.originalOwner" class="link" @click="show('access')">
        <Users />使用者與備份<ChevronRight />
      </button>
      <button @click="logout"><LogOut />登出</button>
    </template>
    <template v-else-if="page === 'security' && data.sessions">
      <h3><MonitorSmartphone />登入裝置</h3>
      <section v-for="s in data.sessions" :key="s.sid">
        <strong>{{ s.device }}</strong>
        <p>有效至 {{ stamp(s.expires) }}</p>
        <b v-if="s.current">目前使用中</b>
        <button
          v-else
          :disabled="busy"
          @click="act('revoke', { sid: s.sid }, '登出這個裝置？')"
        >
          登出此裝置
        </button>
      </section>
      <button
        class="danger"
        :disabled="busy"
        @click="
          act('revoke', { all: true }, '登出所有裝置，包含目前使用的裝置？')
        "
      >
        登出所有裝置
      </button>
      <h3><History />登入活動</h3>
      <p>近 90 天，最多顯示最近 100 筆。</p>
      <p v-if="!data.history.length">目前沒有活動紀錄</p>
      <section v-for="(h, i) in data.history" :key="i">
        {{ h.event }} · {{ h.device }}
        <p>{{ stamp(h.at) }}</p>
      </section>
    </template>
    <template v-else-if="page === 'trash' && data.items">
      <p>
        刪除後保留 30 天。永久刪除後無法從網站還原，既有備份會依保存期限到期。
      </p>
      <p v-if="!data.items.length">垃圾桶是空的</p>
      <section v-for="r in data.items" :key="r.id">
        <strong
          >{{ r.cat }} · {{ r.type }} ${{
            r.amount.toLocaleString('zh-TW')
          }}</strong
        >
        <p>{{ r.date }} {{ r.note }}</p>
        <p>
          {{
            remaining(r.expiry)
              ? '剩餘 ' + remaining(r.expiry) + ' 天'
              : '已到期，等待清除'
          }}
        </p>
        <div class="flex">
          <button
            :disabled="busy || !remaining(r.expiry)"
            @click="act('restore', r)"
          >
            還原
          </button>
          <button
            class="danger"
            :disabled="busy"
            @click="act('purge', r, '永久刪除這筆紀錄？此操作無法復原。')"
          >
            永久刪除
          </button>
        </div>
      </section>
      <button
        v-if="data.items.length"
        class="danger"
        :disabled="busy"
        @click="
          act(
            'empty',
            { confirm: true },
            '永久刪除垃圾桶內所有紀錄？此操作無法復原。',
          )
        "
      >
        清空垃圾桶
      </button>
    </template>
    <template v-else-if="page === 'access' && data.list">
      <p>開放其他 Google 帳號登入，每人各有獨立帳本。</p>
      <form @submit.prevent="grant(email, true)">
        <input
          type="email"
          aria-label="Google 信箱"
          autocomplete="off"
          placeholder="Google 信箱"
          v-model="email"
          required
          maxlength="254"
        />
        <button :disabled="busy">新增</button>
      </form>
      <section class="profile">
        {{ user.email }}
        <p>管理員 · 固定啟用</p>
      </section>
      <section v-for="a in data.list" :key="a.email">
        {{ a.email }}
        <p>{{ a.enabled ? '已啟用' : '已停用' }}</p>
        <button :disabled="busy" @click="grant(a.email, !a.enabled)">
          {{ a.enabled ? '停用' : '重新啟用' }}
        </button>
      </section>
      <h3>加密備份</h3>
      <p>每日台灣時間凌晨 3 點執行，保存 30 天。</p>
      <p>
        {{
          data.backup
            ? '上次備份 ' + stamp(Number(data.backup) / 1000)
            : '尚未收到排程成功紀錄'
        }}
      </p>
    </template>
  </dialog>
</template>
<style scoped>
.account {
  overflow: auto;
  overflow-wrap: anywhere;
}
.account > * {
  flex-shrink: 0;
}
.accountHead,
h3,
form {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}
.accountHead h2 {
  flex: 1;
  margin: 0;
}
.accountHead button {
  border: none;
  padding: 8px;
}
section {
  padding: 14px;
  background: var(--paper);
  border-radius: 14px;
  border: 1px solid var(--line);
}
.profile {
  background: var(--blue-tint);
  border: 0;
}
section p {
  margin: 4px 0;
}
section button {
  margin-top: 6px;
  font-size: 14px;
  padding: 9px 12px;
}
.link {
  justify-content: start;
  background: var(--paper);
  padding: 15px;
}
.link svg:first-child,
h3 svg {
  color: var(--ochre);
}
.link svg:last-child {
  margin-left: auto;
}
.danger,
[role='status'] {
  color: #8c3f30;
}
input {
  flex: 1;
  width: 0;
}
form button {
  background: var(--ochre);
  color: white;
}
</style>
