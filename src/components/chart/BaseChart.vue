<template>
  <canvas ref="canvas" role="img" :aria-label="label"></canvas>
</template>
<script setup>

import { ref, onMounted, onBeforeUnmount, watch, nextTick } from "vue";
import Chart from "chart.js/auto";
const props = defineProps({
  config: { type: Object, required: true },
  label: { type: String, default: "Analytics chart" },
});
const canvas = ref(null);
let chart;
function render() {
  if (!canvas.value) return;
  chart?.destroy();
  chart = new Chart(canvas.value, structuredClone(props.config));
}
onMounted(render);
watch(
  () => props.config,
  async () => {
    await nextTick();
    render();
  },
  { deep: true },
);
onBeforeUnmount(() => chart?.destroy());
</script>
