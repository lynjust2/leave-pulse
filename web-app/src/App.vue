<script setup lang="ts">

import ManualAnalysis from "./components/ManualAnalysis.vue";

</script>

<template>
  <div>
    <manual-analysis :on-view-analysis="() => {}" />
  </div>
</template>


<style scoped>
.container {
  height: 100vh;
  width: 100%;
  justify-content: center;
  background-color: black;
}
.content {
  max-width: 1200px;
  display: flex;
  flex-direction: column;
}
</style>
