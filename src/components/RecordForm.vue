<script setup>
import { ref, computed, watch } from 'vue'
import {
  SquarePen,
  ArrowUpRight,
  ArrowDownLeft,
  Settings2,
  Plus,
} from '@lucide/vue'
import CategoryIcon from './CategoryIcon.vue'
import CategoryEditor from './CategoryEditor.vue'
import { today } from '../helpers'
import { api } from '../api'
const props = defineProps({ categories: Object })
const emit = defineEmits(['created', 'categories', 'notice'])
const type = ref('支出'),
  cat = ref(''),
  amount = ref(''),
  date = ref(today()),
  note = ref(''),
  editor = ref(),
  busy = ref(false)
const options = computed(() => props.categories[type.value])
watch(
  options,
  (items) => {
    if (!items.includes(cat.value)) cat.value = items[0]
  },
  { immediate: true },
)
let pending
async function submit() {
  if (busy.value) return
  busy.value = true
  const r = {
    type: type.value,
    cat: cat.value,
    amount: amount.value,
    date: date.value,
    note: note.value.trim(),
  }
  const signature = JSON.stringify(r)
  if (pending?.signature !== signature)
    pending = { signature, id: crypto.randomUUID() }
  try {
    await api('add', { id: pending.id, ...r })
    pending = null
    amount.value = ''
    note.value = ''
    emit('created', r.date)
  } catch (e) {
    emit('notice', e.message)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <form id="entry" @submit.prevent="submit" :inert="busy">
    <h2><SquarePen />記一筆</h2>
    <div class="switch">
      <button
        type="button"
        v-for="kind in ['支出', '收入']"
        :key="kind"
        :class="{ on: type === kind }"
        :aria-pressed="type === kind"
        @click="type = kind"
      >
        <ArrowUpRight v-if="kind === '支出'" /><ArrowDownLeft v-else />{{
          kind
        }}
      </button>
    </div>
    <label for="amount">金額</label>
    <div class="money flex">
      $<input
        id="amount"
        v-model.number="amount"
        type="number"
        min="0.01"
        step="0.01"
        inputmode="decimal"
        required
        placeholder="0"
      />
    </div>
    <div class="flex between">
      <div class="label">分類</div>
      <button class="bare" type="button" id="manage" @click="editor.open()">
        <Settings2 />編輯分類
      </button>
    </div>
    <div id="cats">
      <button
        v-for="item in options"
        type="button"
        :key="item"
        :aria-pressed="cat === item"
        :class="{ on: cat === item }"
        @click="cat = item"
      >
        <CategoryIcon :name="item" />{{ item }}
      </button>
    </div>
    <div class="pair">
      <label>日期<input type="date" v-model="date" id="date" required /></label>
    </div>
    <label
      >備註<input
        id="note"
        v-model="note"
        maxlength="2000"
        placeholder="寫點備註（選填）"
    /></label>
    <button id="save"><Plus />新增紀錄</button>
  </form>
  <CategoryEditor
    ref="editor"
    :items="options"
    :type="type"
    @saved="(t, v) => emit('categories', t, v)"
  />
</template>
