<script setup lang="ts">
import LandingAgents from '@/components/motion/LandingAgents.vue'
import LandingDownload from '@/components/motion/LandingDownload.vue'
import LandingLine from '@/components/motion/LandingLine.vue'
import LandingOpening from '@/components/motion/LandingOpening.vue'
import LandingPosts from '@/components/motion/LandingPosts.vue'
import LandingStatement from '@/components/motion/LandingStatement.vue'
</script>

<template>
  <div>
    <LandingOpening />
    <LandingStatement />
    <LandingLine />
    <LandingAgents />
    <LandingDownload />
    <LandingPosts />
  </div>
</template>
