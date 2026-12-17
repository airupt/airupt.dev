<script setup lang="ts">
import type { Snippet } from '~/composables/useSnippets'

defineProps<{ snippet: Snippet }>()
</script>

<template>
  <ProseCodeGroup sync="language">
    <ProsePre
      :code="snippet.lua"
      language="lua"
      filename="Lua"
      icon="i-vscode-icons-file-type-lua"
    >
      {{ snippet.lua }}
    </ProsePre>
    <ProsePre
      :code="snippet.js"
      language="js"
      filename="JavaScript"
      icon="i-vscode-icons-file-type-js-official"
    >
      {{ snippet.js }}
    </ProsePre>
    <ProsePre
      :code="snippet.cs"
      language="csharp"
      filename="C#"
      icon="i-vscode-icons-file-type-csharp2"
    >
      {{ snippet.cs }}
    </ProsePre>
  </ProseCodeGroup>
</template>
