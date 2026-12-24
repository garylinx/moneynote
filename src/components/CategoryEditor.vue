<script setup>
import { ref, nextTick } from 'vue'
import { ArrowUp, ArrowDown, Trash2 } from '@lucide/vue'
import { api } from '../api'
const props = defineProps({ type: String, items: Array })
const emit = defineEmits(['saved'])
const dialog = ref(),
  draft = ref([]),
  problem = ref(''),
  busy = ref(false),
  list = ref()
function open() {
  draft.value = [...props.items]
  problem.value = ''
  dialog.value.showModal()
}
defineExpose({ open })
async function add() {
  draft.value.push('')
  await nextTick()
  list.value.lastElementChild.querySelector('input').focus()
}
function move(i, delta) {
  const rows = draft.value
  rows.splice(i + delta, 0, ...rows.splice(i, 1))
}
async function save() {
  const values = draft.value.map((x) => x.trim())
  if (values.some((x) => !x) || new Set(values).size !== values.length) {
    problem.value = '請填寫不重複的分類名稱。'
    return
  }
  busy.value = true
  try {
    await api('categories', { type: props.type, values })
    emit('saved', props.type, values)
    dialog.value.close()
  } catch (e) {
    problem.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <dialog id="editor" ref="dialog" aria-labelledby="heading">
    <h2 id="heading">編輯{{ type }}分類</h2>
    <p>分類會同步到你的帳本。改名或移除分類不會變更過去的帳目。</p>
    <div id="draft" ref="list">
      <div class="flex" v-for="(_, i) in draft" :key="i">
        <input
          v-model="draft[i]"
          :aria-label="'分類 ' + (i + 1)"
          maxlength="100"
        /><button aria-label="上移" :disabled="!i" @click="move(i, -1)">
          <ArrowUp /></button
        ><button
          aria-label="下移"
          :disabled="i === draft.length - 1"
          @click="move(i, 1)"
        >
          <ArrowDown /></button
        ><button
          aria-label="移除"
          :disabled="draft.length === 1"
          @click="draft.splice(i, 1)"
        >
          <Trash2 />
        </button>
      </div>
    </div>
    <p id="problem" role="alert">{{ problem }}</p>
    <div class="flex between">
      <button id="add" @click="add" :disabled="draft.length >= 200">
        ＋ 新增
      </button>
      <div class="flex">
        <button @click="dialog.close()">取消</button
        ><button id="apply" :disabled="busy" @click="save">儲存</button>
      </div>
    </div>
  </dialog>
</template>
