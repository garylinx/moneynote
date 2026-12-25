<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import {
  LayoutDashboard,
  List,
  ChartPie,
  History,
  ChevronRight,
} from '@lucide/vue'
import { api } from './api'
import {
  money,
  styleFor,
  today,
  localDate,
  sampleCats,
  sampleIncome,
} from './helpers'
import Brand from './Brand.vue'
import Login from './components/Login.vue'
import BalanceCard from './components/BalanceCard.vue'
import CategoryIcon from './components/CategoryIcon.vue'
import RecordForm from './components/RecordForm.vue'
import EditRecord from './components/EditRecord.vue'
import Statistics from './components/Statistics.vue'
import Account from './components/Account.vue'

import Transfer from './components/Transfer.vue'
const account = ref()
const rows = ref([]),
  categories = ref({}),
  user = ref(null),
  edit = ref(),
  loading = ref(true),
  error = ref(''),
  notice = ref('')
const tab = ref(0),
  month = ref(today().slice(0, 7)),
  filter = ref(0),
  start = ref(''),
  end = ref(''),
  query = ref('')
const tabs = ['總覽', '記帳明細', '統計分析']
const filtered = computed(() =>
  rows.value.filter((r) => {
    if (!filter.value && !r.date.startsWith(month.value)) return false
    if (
      filter.value === 2 &&
      ((start.value && r.date < start.value) ||
        (end.value && r.date > end.value))
    )
      return false
    return [r.cat, r.note]
      .join(' ')
      .toLowerCase()
      .includes(query.value.trim().toLowerCase())
  }),
)
let timer,
  seq = 0
function notify(msg) {
  clearTimeout(timer)
  notice.value = msg
  timer = setTimeout(() => (notice.value = ''), 5000)
}
function choose(index) {
  tab.value = index
  filter.value = 0
  query.value = ''
  window.scrollTo(0, 0)
}
function move(delta) {
  const [y, m] = month.value.split('-').map(Number)
  month.value = localDate(new Date(y, m - 1 + delta, 1)).slice(0, 7)
  filter.value = 0
}
function selectRange(i) {
  filter.value = i
  if (i === 2) {
    start.value = month.value + '-01'
    end.value = localDate(
      new Date(+month.value.slice(0, 4), +month.value.slice(5), 0),
    )
  }
}
async function refresh(message) {
  const request = ++seq
  try {
    const data = await api('book')
    if (request !== seq) return
    rows.value = data.rows
    categories.value = {
      支出: sampleCats,
      收入: sampleIncome,
      ...data.settings,
    }
    user.value = data.user
    if (message) notify(message)
  } catch (e) {
    if (user.value) notify('請重新整理確認最新帳目')
    else if (e.status !== 401) error.value = e.message
  } finally {
    loading.value = false
  }
}
function created(date) {
  month.value = date.slice(0, 7)
  choose(0)
  refresh('已新增紀錄')
}
function reloadVisible() {
  if (!document.hidden && user.value && !document.querySelector('dialog[open]'))
    refresh()
}
async function logout() {
  try {
    await api('logout', {})
    location.reload()
  } catch (e) {
    notify(e.message)
  }
}
onMounted(() => {
  refresh()
  document.addEventListener('visibilitychange', reloadVisible)
})
onUnmounted(() =>
  document.removeEventListener('visibilitychange', reloadVisible),
)
</script>
<template>
  <section id="gate" v-if="loading">
    <img src="/lulu.png" alt="Lulu" />
    <h1>雲端記帳本</h1>
    <p>正在讀取帳本…</p>
  </section>
  <Login v-else-if="!user" :reason="error" />
  <div v-else id="book" :class="{ other: tab }">
    <div class="top">
      <header>
        <Brand />
        <nav>
          <button
            v-for="(name, i) in tabs"
            :key="name"
            :data-tab="i"
            :class="{ on: i === tab }"
            @click="choose(i)"
          >
            <component :is="[LayoutDashboard, List, ChartPie][i]" />{{ name }}
          </button>
        </nav>
        <button
          class="flex identity"
          :title="user.email"
          aria-label="帳號選單"
          @click="account.open()"
        >
          <img
            v-if="user.picture"
            :src="user.picture"
            referrerpolicy="no-referrer"
            alt=""
            @error="user.picture = ''"
          /><span v-else>{{ user.name.slice(0, 1) }}</span
          ><b>{{ user.name }}</b
          >⌄
        </button>
      </header>
    </div>
    <main>
      <div id="left">
        <BalanceCard
          :user="user"
          :month="month"
          :filter="filter"
          :rows="filtered"
          @move="move"
          @notice="notify"
        />
        <section id="detail">
          <div class="flex between">
            <h2>
              <component :is="[History, List, ChartPie][tab]" />{{
                tab ? tabs[tab] : '最近紀錄'
              }}
            </h2>
            <button v-if="!tab" id="all" class="bare" @click="choose(1)">
              查看全部<ChevronRight />
            </button>
          </div>
          <div id="filters" v-if="tab">
            <div class="flex">
              <button
                v-for="(label, i) in ['當月', '全部日期', '自訂區間']"
                :key="label"
                :class="{ on: filter === i }"
                @click="selectRange(i)"
              >
                {{ label }}
              </button>
            </div>
            <div class="pair" v-if="filter === 2">
              <label>開始<input type="date" v-model="start" /></label
              ><label>結束<input type="date" v-model="end" /></label>
            </div>
            <input
              type="search"
              placeholder="搜尋分類或備註"
              aria-label="搜尋明細"
              v-model="query"
            />
          </div>
          <div id="list">
            <p v-if="!filtered.length">這個範圍沒有符合的紀錄。</p>
            <Statistics v-else-if="tab === 2" :rows="filtered" />
            <template v-else>
              <div
                v-for="r in tab ? filtered : filtered.slice(0, 5)"
                :key="r.id"
                class="row"
                tabindex="0"
                role="button"
                title="編輯紀錄"
                @click="edit.open(r)"
                @keydown.enter="edit.open(r)"
                @keydown.space.prevent="edit.open(r)"
              >
                <span class="round" :style="{ background: styleFor(r.cat)[1] }"
                  ><CategoryIcon :name="r.cat"
                /></span>
                <div>
                  <b>{{ r.note || r.cat }}</b><small
                    >{{
                      filter
                        ? r.date
                        : r.date === today()
                          ? '今天'
                          : r.date.slice(5).replace('-', '/')
                    }}{{ r.note ? ' · ' + r.cat : '' }}</small
                  >
                </div>
                <strong :class="{ plus: r.type === '收入' }"
                  >{{ r.type === '收入' ? '+' : '−'
                  }}{{ money(r.amount) }}</strong
                >
              </div>
            </template>
          </div>
        </section>
      </div>
      <RecordForm
        :categories="categories"
        @created="created"
        @categories="(t, v) => (categories[t] = v)"
        @notice="notify"
      />
    </main>
    <Account ref="account" :user="user" @logout="logout" @changed="refresh" />
    <EditRecord ref="edit" :categories="categories" @changed="refresh" />
    <Transfer :rows="rows" @changed="refresh" @notice="notify" />
    <div v-if="notice" id="notice" role="status">{{ notice }}</div>
  </div>
</template>
