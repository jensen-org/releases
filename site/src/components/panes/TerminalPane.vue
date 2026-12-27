<script setup lang="ts">
import '../../styles/app.css'

const lines = [
  { kind: '', text: '$ git commit -m "wip"' },
  { kind: 'refused', text: 'jensen: commit blocked, staged changes contain secrets or junk:' },
  { kind: 'refused', text: '  env-file in .env' },
  { kind: '', text: '' },
  { kind: '', text: '$ git push --force' },
  { kind: 'refused', text: 'jensen: push blocked, it would discard commits the remote already has' },
  { kind: '', text: '' },
  { kind: '', text: '$ git branch -D develop' },
  { kind: 'refused', text: 'jensen: refused: develop stays.' },
  { kind: '', text: '' },
  { kind: '', text: '$ git commit -m "feat: add a token bucket"' },
  { kind: 'passed', text: '[rate-limit-public-api 4c1e9d2] feat: add a token bucket' },
]
</script>

<template>
  <div class="pn" role="img" aria-label="Terminal: three commands refused by the guard and one commit that goes through"><div class="hd"><span class="gr"></span><span class="tab">Terminal</span></div><div class="bd pad-term"><div class="mo log"><div v-for="(line, index) in lines" :key="index" :class="['tl', line.kind]">{{ line.text }}</div></div></div></div>
</template>
