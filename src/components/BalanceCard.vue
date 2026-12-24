<script setup>
import { ref, computed } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Camera,
  ArrowDownLeft,
  ArrowUpRight,
} from '@lucide/vue'
import { today, money } from '../helpers'
const props = defineProps({
  user: Object,
  month: String,
  filter: Number,
  rows: Array,
})
const emit = defineEmits(['move', 'notice'])
const totals = computed(() => {
  const sums = { 收入: 0, 支出: 0 }
  for (const r of props.rows) sums[r.type] += Math.round(r.amount * 100)
  return sums
})
const balance = computed(() =>
  money((totals.value.收入 - totals.value.支出) / 100),
)
const fileInput = ref(null),
  photo = ref('')
const key = 'mn-photo-' + props.user.id
try {
  if (props.user.originalOwner && localStorage.getItem('mn-photo')) {
    localStorage.setItem(key, localStorage.getItem('mn-photo'))
    localStorage.removeItem('mn-photo')
  }
  photo.value = localStorage.getItem(key) || ''
} catch {}
function selectPhoto() {
  if (photo.value && confirm('要恢復 Lulu 插畫嗎？按取消可選擇其他照片。')) {
    photo.value = ''
    try {
      localStorage.removeItem(key)
    } catch {}
  } else fileInput.value.click()
}
async function changePhoto(event) {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  try {
    const bitmap = await createImageBitmap(file),
      canvas = document.createElement('canvas')
    const scale = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    photo.value = canvas.toDataURL('image/webp', 0.9)
    try {
      localStorage.setItem(key, photo.value)
      emit('notice', '照片已儲存在此瀏覽器。')
    } catch {
      emit('notice', '照片只在本次有效。')
    }
  } catch {
    emit('notice', '無法開啟照片，請選擇 JPG 或 PNG。')
  }
}
</script>
<template>
  <section class="hero">
    <div class="month flex">
      <button
        class="bare"
        id="prev"
        aria-label="上個月"
        @click="emit('move', -1)"
      >
        <ChevronLeft /></button
      ><b>{{ month.slice(0, 4) }} 年 {{ Number(month.slice(5)) }} 月</b
      ><button
        class="bare"
        id="next"
        aria-label="下個月"
        @click="emit('move', 1)"
      >
        <ChevronRight />
      </button>
    </div>
    <button
      id="pet"
      aria-label="更換 Lulu 照片"
      @click="selectPhoto"
      :style="{ opacity: balance.length > 10 ? 0.12 : 1 }"
    >
      <img
        id="lulu"
        alt="Lulu"
        :class="{ custom: photo }"
        :src="photo || '/lulu.png'"
      /><span id="camera"><Camera /></span>
    </button>
    <input
      hidden
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      @change="changePhoto"
    />
    <div class="caption">
      {{
        filter
          ? '區間結餘'
          : month === today().slice(0, 7)
            ? '本月結餘'
            : '當月結餘'
      }}
    </div>
    <strong id="balance">{{ balance }}</strong>
    <div class="totals">
      <div class="flex">
        <span class="round"><ArrowDownLeft /></span>
        <div>
          <small>收入</small><b>{{ money(totals.收入 / 100) }}</b>
        </div>
      </div>
      <div class="flex">
        <span class="round out"><ArrowUpRight /></span>
        <div>
          <small>支出</small><b>{{ money(totals.支出 / 100) }}</b>
        </div>
      </div>
    </div>
  </section>
</template>
