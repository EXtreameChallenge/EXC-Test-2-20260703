<template>
  <el-select
    :model-value="modelValue"
    @update:model-value="onSelect"
    filterable
    :placeholder="placeholder"
    :size="size"
    style="width: 100%"
  >
    <el-option
      v-for="opt in options"
      :key="opt.value"
      :label="opt.location.name"
      :value="opt.value"
    >
      <span style="font-weight: 600;">{{ opt.location.name }}</span>
      <span style="color: var(--text-tertiary); font-size: 12px; margin-left: 8px;">{{ opt.location.address }}</span>
    </el-option>
  </el-select>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { getLocationOptions, getLocationById, type LocationPoint } from '../../data/locations'
import { t, locale } from '../../i18n'

const props = withDefaults(defineProps<{
  modelValue?: string
  types?: LocationPoint['type'][]
  placeholder?: string
  size?: 'large' | 'default' | 'small'
}>(), {
  modelValue: '',
  placeholder: '选择地址',
  size: 'default'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'location-change': [location: LocationPoint]
}>()

const options = computed(() => getLocationOptions(props.types))

function onSelect(id: string) {
  emit('update:modelValue', id)
  const loc = getLocationById(id)
  if (loc) emit('location-change', loc)
}
</script>
