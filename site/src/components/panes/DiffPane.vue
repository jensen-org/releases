<script setup lang="ts">
import '../../styles/app.css'

const files = [
  { path: 'services/api/config.ts', added: '+5', lines: [
    { kind: '', text: '  export const config = {' },
    { kind: '', text: '    port: env.number("PORT", 8080),' },
    { kind: 'del', text: '-   requestLog: true,' },
    { kind: 'add', text: '+   requestLog: env.flag("REQUEST_LOG"),' },
    { kind: 'add', text: '+   rateLimit: {' },
    { kind: 'add', text: '+     burst: env.number("RATE_BURST", 40),' },
    { kind: 'add', text: '+     perSecond: env.number("RATE_REFILL", 10),' },
    { kind: 'add', text: '+   },' },
    { kind: '', text: '  }' },
  ] },
  { path: 'services/api/server.ts', added: '+1', lines: [
    { kind: '', text: '  app.get("/health", health)' },
    { kind: 'add', text: '+ app.use("/v1", rateLimit(config.rateLimit))' },
    { kind: '', text: '  app.use("/v1", requireSession)' },
  ] },
]
</script>

<template>
  <div class="pn" role="img" aria-label="Sample diff of the agent's edits in two files"><div class="hd"><span class="gr"></span><span class="tab">Live diff</span><span class="tabo">Chat</span><span class="tabo">Plan</span><span class="tabo">Inspector</span></div><div class="bd"><div v-for="file in files" :key="file.path" class="bx flush"><div class="row mo filehd"><span class="grow">{{ file.path }}</span><span class="plus">{{ file.added }}</span></div><div class="mo code"><div v-for="(line, index) in file.lines" :key="index" :class="['dl', line.kind]">{{ line.text }}</div></div></div><div class="row mu"><span class="sg on small"></span>The agent is editing on rate-limit-public-api</div></div></div>
</template>
