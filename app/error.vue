<script setup lang="ts">
const props = defineProps<{ error: { statusCode?: number } }>()

const notFound = computed(() => props.error.statusCode === 404)
const goHome = () => clearError({ redirect: '/' })
</script>

<template>
  <main class="grid min-h-screen place-items-center px-4">
    <div class="card max-w-md text-center">
      <p class="text-6xl font-bold text-accent">{{ error.statusCode ?? 500 }}</p>
      <h1 class="!text-3xl md:!text-3xl">{{ notFound ? 'Page not found' : 'Something went wrong' }}</h1>
      <p class="my-4 text-muted">
        {{ notFound ? 'The address may be wrong, or the page was moved.' : 'Please try again in a moment.' }}
      </p>
      <button class="btn btn-solid" @click="goHome">Back to Dashboard</button>
    </div>
  </main>
</template>