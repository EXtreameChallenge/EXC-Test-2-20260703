<template>
  <div class="page" :class="{ active: store.curTab === 'fleet' }">
    <div class="view-tabs">
      <button class="view-tab" :class="{ active: store.fleetViewMode === 'data' }" @click="store.fleetViewMode = 'data'">{{ t('fleet.tabData') }}</button>
      <button class="view-tab" :class="{ active: store.fleetViewMode === 'fleet' }" @click="store.fleetViewMode = 'fleet'">{{ t('fleet.tabFleet') }}</button>
    </div>

    <!-- Fleet list view -->
    <div v-if="store.fleetViewMode === 'fleet'">
      <div class="sec-head">{{ t('fleet.realtimeOverview') }}</div>
      <div class="fleet-summary">
        <div class="fs-card glass"><div class="fs-num" style="color:var(--green)">{{ vehicleStats.idle }}</div><div class="fs-lbl">{{ t('fleet.idle') }}</div></div>
        <div class="fs-card glass"><div class="fs-num" style="color:var(--blue)">{{ vehicleStats.busy }}</div><div class="fs-lbl">{{ t('fleet.delivering') }}</div></div>
        <div class="fs-card glass"><div class="fs-num" style="color:var(--orange)">{{ vehicleStats.charge }}</div><div class="fs-lbl">{{ t('fleet.charging') }}</div></div>
        <div class="fs-card glass"><div class="fs-num" style="color:var(--red)">{{ vehicleStats.fault }}</div><div class="fs-lbl">{{ t('fleet.fault') }}</div></div>
      </div>
      <div class="sec-head">{{ t('fleet.allVehicles') }}</div>
      <div class="fleet-list">
        <div v-for="v in store.vehicles" :key="v.id" class="v-row glass" @click="tapV(v.id)">
          <div class="v-ind" :class="v.status"></div>
          <div class="v-info">
            <div class="v-name">{{ v.id }}</div>
            <div class="v-detail"><span>{{ v.type }}</span><span>{{ v.loc }}</span></div>
          </div>
          <div class="v-batt">
            <div class="v-batt-bar"><div class="v-batt-fill" :style="{ width: v.battery + '%', background: battColor(v.battery) }"></div></div>
            <span class="v-batt-pct" :style="{ color: battColor(v.battery) }">{{ v.battery }}%</span>
          </div>
          <span class="v-st-tag" :class="'tag-' + v.status">{{ statusText(v.status) }}</span>
        </div>
      </div>
    </div>

    <!-- Data view -->
    <div v-if="store.fleetViewMode === 'data'" :key="'data'">
      <div class="data-page-inner">
        <div class="sec-head">{{ t('fleet.coreMetrics') }}</div>
        <div class="d-card glass">
          <div class="d-card-title">{{ t('fleet.todayDelivery') }}</div>
          <div><span class="d-big">{{ todayOrders.toLocaleString() }}</span><span class="d-big-sub">{{ t('fleet.orders') }}</span></div>
          <div class="d-trend">{{ t('fleet.vsYesterday') }}</div>
          <div class="d-grid">
            <div class="d-item"><div class="d-val" style="color:var(--green)">{{ completionRate }}%</div><div class="d-lbl">{{ t('fleet.completionRate') }}</div></div>
            <div class="d-item"><div class="d-val" style="color:var(--blue)">--</div><div class="d-lbl">{{ t('fleet.avgTime') }}</div></div>
            <div class="d-item"><div class="d-val" style="color:var(--orange)">{{ totalMileage.toLocaleString() }}</div><div class="d-lbl">{{ t('fleet.totalMileage') }}</div></div>
            <div class="d-item"><div class="d-val" style="color:var(--red)">{{ faultRate }}%</div><div class="d-lbl">{{ t('fleet.faultRate') }}</div></div>
          </div>
        </div>
        <div class="sec-head">{{ t('fleet.vehicleTypeDist') }}</div>
        <div class="d-card glass">
          <div class="d-bar-row"><span class="d-bar-lbl">{{ t('fleet.small') }}</span><div class="d-bar-track"><div class="d-bar-fill" :style="{ width: typeDistribution.small + '%', background: 'var(--blue)' }"></div></div><span class="d-bar-pct">{{ typeDistribution.small }}%</span></div>
          <div class="d-bar-row"><span class="d-bar-lbl">{{ t('fleet.medium') }}</span><div class="d-bar-track"><div class="d-bar-fill" :style="{ width: typeDistribution.medium + '%', background: 'var(--purple)' }"></div></div><span class="d-bar-pct">{{ typeDistribution.medium }}%</span></div>
          <div class="d-bar-row"><span class="d-bar-lbl">{{ t('fleet.large') }}</span><div class="d-bar-track"><div class="d-bar-fill" :style="{ width: typeDistribution.large + '%', background: 'var(--orange)' }"></div></div><span class="d-bar-pct">{{ typeDistribution.large }}%</span></div>
        </div>
        <div class="sec-head">{{ t('fleet.taskActivity') }}</div>
        <div class="d-card glass">
          <div class="act-list">
            <div v-for="l in store.logs.slice(0, 6)" :key="l.time + l.text" class="act-row">
              <div class="act-dot" :class="l.type"></div>
              <div class="act-txt">{{ l.text }}</div>
              <div class="act-t">{{ l.time }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { store, vehicleStats } from '../store/index.js'
import { useFleet } from '../composables/useFleet.js'
import { useToast } from '../composables/useToast.js'
import { t } from '../i18n/index.js'

const { statusText, battColor } = useFleet()
const { showToast } = useToast()

const todayOrders = computed(() => store.logs.length)

const completionRate = computed(() => {
  const total = store.vehicles.length
  if (total === 0) return '--'
  const active = vehicleStats.value.idle + vehicleStats.value.busy
  return ((active / total) * 100).toFixed(1)
})

const totalMileage = computed(() =>
  store.vehicles.reduce((sum, v) => sum + (v.mileage || 0), 0)
)

const faultRate = computed(() => {
  const total = store.vehicles.length
  if (total === 0) return '--'
  return ((vehicleStats.value.fault / total) * 100).toFixed(1)
})

const typeDistribution = computed(() => {
  const total = store.vehicles.length
  if (total === 0) return { small: 0, medium: 0, large: 0 }
  const smallTypes = ['small', '小型', '小']
  const mediumTypes = ['medium', '中型', '中']
  const largeTypes = ['large', '大型', '大']
  const small = store.vehicles.filter(v => smallTypes.includes(v.type)).length
  const medium = store.vehicles.filter(v => mediumTypes.includes(v.type)).length
  const large = store.vehicles.filter(v => largeTypes.includes(v.type)).length
  return {
    small: Math.round((small / total) * 100),
    medium: Math.round((medium / total) * 100),
    large: Math.round((large / total) * 100)
  }
})

function tapV(id) {
  const v = store.vehicles.find(x => x.id === id)
  if (v) showToast(v.id, statusText(v.status) + ' · ' + v.battery + '% · ' + v.loc)
}
</script>
