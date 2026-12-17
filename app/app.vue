<script setup lang="ts">
const colorMode = useColorMode()

const color = computed(() => colorMode.value === 'dark' ? '#1b1718' : 'white')

useHead({
  meta: [
    { charset: 'utf-8' },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { key: 'theme-color', name: 'theme-color', content: color }
  ],
  link: [
    { rel: 'icon', type: 'image/png', href: '/favicon.png' }
  ],
  htmlAttrs: {
    lang: 'en'
  }
})

const title = 'Airupt — Free GTA V tools for FiveM developers'
const description = 'Free tools for FiveM developers: a 3D map with coordinates, vehicles, peds, objects, interiors, animations, scaleforms, sounds, screen effects, blips and cutscenes, with ready-to-use Lua, JavaScript and C# snippets.'

useSeoMeta({
  titleTemplate: t => t && t !== title ? `${t} · Airupt` : title,
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  twitterCard: 'summary_large_image'
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
