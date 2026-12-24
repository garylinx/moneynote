<script setup>
import {
  Utensils,
  Coffee,
  ShoppingBag,
  Shirt,
  Heart,
  Bus,
  BookOpen,
  Gamepad2,
  HeartPulse,
  Wifi,
  Landmark,
  CalendarCheck,
  ShieldCheck,
  BriefcaseBusiness,
  Ellipsis,
  House,
  Banknote,
} from '@lucide/vue'
import { styleFor } from '../helpers'
defineProps({ name: String })
const icons = {
  utensils: Utensils,
  coffee: Coffee,
  'shopping-bag': ShoppingBag,
  shirt: Shirt,
  heart: Heart,
  bus: Bus,
  'book-open': BookOpen,
  'gamepad-2': Gamepad2,
  'heart-pulse': HeartPulse,
  wifi: Wifi,
  landmark: Landmark,
  'calendar-check': CalendarCheck,
  'shield-check': ShieldCheck,
  'briefcase-business': BriefcaseBusiness,
  ellipsis: Ellipsis,
  house: House,
  banknote: Banknote,
}
</script>
<template>
  <component :is="icons[styleFor(name)[0]] || Ellipsis" :stroke-width="1.8" />
</template>
