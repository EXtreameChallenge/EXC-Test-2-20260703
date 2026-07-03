<template>
  <router-view v-slot="{ Component }">
    <Transition name="page" mode="out-in">
      <KeepAlive :max="10">
        <component :is="Component" />
      </KeepAlive>
    </Transition>
  </router-view>
</template>
