<script setup>
import { ref } from 'vue'
import { api } from '../api'
defineProps({ categories: Object })
const emit = defineEmits(['changed'])
const dialog = ref(),
  r = ref({}),
  problem = ref(''),
  busy = ref(false)
defineExpose({
  open(row) {
    problem.value = ''
    r.value = { ...row }
    dialog.value.showModal()
  },
})
async function save(action) {
  if (
    busy.value ||
    (action === 'delete' && !confirm('移到垃圾桶？30 天內可以還原。'))
  )
    return
  busy.value = true
  try {
    await api(action, r.value)
    dialog.value.close()
    emit('changed', action === 'delete' ? '已移至垃圾桶' : '已更新')
  } catch (e) {
    problem.value = e.message
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <dialog ref="dialog" id="edit">
    <form @submit.prevent="save('edit')" :inert="busy">
      <h2>編輯紀錄</h2>
      <label
        >日期<input id="edate" type="date" required v-model="r.date"
      /></label>
      <label
        >類型<select id="etype" v-model="r.type">
          <option>支出</option>
          <option>收入</option>
        </select></label
      >
      <label
        >分類<input
          id="ecat"
          list="catList"
          required
          v-model.trim="r.cat" /></label
      ><datalist id="catList">
        <option v-for="item in categories[r.type]" :key="item" :value="item" />
      </datalist>
      <label
        >金額<input
          id="eamount"
          type="number"
          min="0.01"
          step="0.01"
          required
          v-model.number="r.amount"
      /></label>
      <label
        >備註<input id="enote" v-model.trim="r.note" maxlength="2000"
      /></label>
      <p role="alert">{{ problem }}</p>
      <div class="flex between">
        <button type="button" id="remove" @click="save('delete')">刪除</button
        ><button type="button" @click="dialog.close()">取消</button
        ><button id="update">儲存</button>
      </div>
    </form>
  </dialog>
</template>
