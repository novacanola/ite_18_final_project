<script setup lang="ts">
const store = useMiningStore()
</script>

<template>
  <div class="min-h-screen lg:flex">
    <AppSidebar />
    <main class="min-w-0 flex-1 px-4 pb-12 lg:px-8">
      <div v-if="store.error" class="card mt-5 text-center" role="alert">
        <h2>{{ store.error }}</h2>
        <p class="my-3 text-muted">Check your connection, then try again.</p>
        <button class="btn btn-solid" :disabled="store.loading" @click="store.loadAll()">Try again</button>
      </div>
      <div v-show="!store.error">
        <slot />
      </div>
    </main>
  </div>
</template>