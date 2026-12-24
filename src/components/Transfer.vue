<script setup>
import Papa from 'papaparse'
import { ref } from 'vue'
import { api } from '../api'
import { today, parseRows } from '../helpers'
const props = defineProps({ rows: Array })
const emit = defineEmits(['notice', 'changed'])
const fileInput = ref(),
  busy = ref(false)
const fields = ['date', 'type', 'cat', 'amount', 'note']
const columns = ['ID', 'Date', 'Type', 'Category', 'Amount', 'Description']
function download() {
  const data = props.rows.map((r) => [r.id, ...fields.map((k) => r[k])])
  const url = URL.createObjectURL(
    new Blob(
      ['\uFEFF', Papa.unparse([columns, ...data], { escapeFormulae: true })],
      { type: 'text/csv;charset=utf-8' },
    ),
  )
  const link = document.createElement('a')
  link.download = '雲端記帳本-' + today() + '.csv'
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
async function upload() {
  const file = fileInput.value.files[0]
  if (!file) return
  fileInput.value.value = ''
  try {
    const { data, errors } = Papa.parse(await file.text(), {
      skipEmptyLines: 'greedy',
      delimiter: ',',
    })
    const header = data.shift() || []
    if (
      errors.length ||
      ![columns.join(), columns.join() + ',Payment'].includes(header.join()) ||
      data.some((r) => r.length !== header.length || !r[0])
    )
      throw Error('請使用匯出的 CSV 格式並保留 ID')
    const rows = parseRows(
      data.map((r) =>
        r
          .map((x) => x.replace(/^'(?=[=+@\-\t\r])/, ''))
          .map((x, i) => (i === 1 && /^\d{5}$/.test(x) ? Number(x) : x)),
      ),
    )
    if (!rows.length || rows.length > 500) throw Error('每次可匯入 1 至 500 筆')
    if (
      confirm('匯入 ' + rows.length + ' 筆？相同 ID 會略過，包含已刪除的紀錄。')
    ) {
      busy.value = true
      const { added } = await api('import', rows)
      emit(
        'changed',
        '新增 ' + added + ' 筆，略過 ' + (rows.length - added) + ' 筆',
      )
    }
  } catch (e) {
    emit('notice', e.message)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <footer class="flex">
    <button id="download" @click="download">匯出全部 CSV</button
    ><button id="upload" :disabled="busy" @click="fileInput.click()">
      匯入 CSV</button
    ><input
      hidden
      id="csv"
      ref="fileInput"
      type="file"
      accept=".csv"
      @change="upload"
    />
  </footer>
</template>
