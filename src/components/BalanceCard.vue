<script setup>
import { computed } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  ArrowDownLeft,
  ArrowUpRight,
} from '@lucide/vue'
import { today, money } from '../helpers'
const props = defineProps({
  month: String,
  filter: Number,
  rows: Array,
})
const emit = defineEmits(['move'])
const totals = computed(() => {
  const sums = { 收入: 0, 支出: 0 }
  for (const r of props.rows) sums[r.type] += Math.round(r.amount * 100)
  return sums
})
const balance = computed(() =>
  money((totals.value.收入 - totals.value.支出) / 100),
)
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
    <img
      id="lulu"
      src="/lulu.png"
      alt="Lulu 抱著小錢包"
      :style="{ opacity: balance.length > 10 ? 0.12 : 1 }"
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
