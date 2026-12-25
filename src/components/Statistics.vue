<script setup>
import { computed } from 'vue'
import { money } from '../helpers'
const props = defineProps({ rows: Array })
const sections = computed(() => {
  const cats = new Map(),
    months = new Map()
  let total = 0,
    max = 0
  for (const r of props.rows) {
    const month = r.date.slice(0, 7),
      cents = Math.round(r.amount * 100)
    if (r.type === '支出') {
      total += cents
      cats.set(r.cat, (cats.get(r.cat) || 0) + cents)
    }
    if (!months.has(month)) months.set(month, { 收入: 0, 支出: 0 })
    const m = months.get(month)
    m[r.type] += cents
    max = Math.max(max, m[r.type])
  }
  return [
    {
      title: '支出分類',
      bars: [...cats]
        .sort((a, b) => b[1] - a[1])
        .map(([name, n], i) => ({
          color: ['var(--ochre)', 'var(--gold)', 'var(--azure)', '#827360'][
            i % 4
          ],
          label: name + ' · ' + Math.round((100 * n) / total) + '%',
          n,
          width: (100 * n) / total,
        })),
    },
    {
      title: '每月收支',
      bars: [...months].flatMap(([key, m]) =>
        Object.entries(m).map(([type, n]) => ({
          label: key + ' ' + type,
          n,
          width: (100 * n) / (max || 1),
          income: type === '收入',
        })),
      ),
    },
  ]
})
</script>
<template>
  <div v-for="group in sections" :key="group.title">
    <h3>{{ group.title }}</h3>
    <p v-if="!group.bars.length">尚無支出</p>
    <div v-for="bar in group.bars" :key="bar.label">
      <div class="flex between">
        {{ bar.label }}<b>{{ money(bar.n / 100) }}</b>
      </div>
      <div class="bar">
        <div
          :style="{
            width: bar.width + '%',
            background: bar.income ? 'var(--azure)' : bar.color,
          }"
        />
      </div>
    </div>
  </div>
</template>
