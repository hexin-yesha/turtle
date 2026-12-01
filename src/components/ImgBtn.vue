<template>
  <button
    type="button"
    class="img-btn"
    :class="{ 'is-pressed': pressed }"
    @pointerdown="onDown"
    @click="onClick"
  >
    <img :src="src" :alt="alt" :style="imgStyle" draggable="false" />
  </button>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from "vue";

const props = defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: "" },
  width: { type: String, default: "min(180px, 72vw)" },
});

const emit = defineEmits(["click"]);

const pressed = ref(false);
const imgStyle = computed(() => ({ width: props.width }));

let locked = false;
let holdTimer = 0;
let releaseTimer = 0;

function clearTimers() {
  window.clearTimeout(holdTimer);
  window.clearTimeout(releaseTimer);
  holdTimer = 0;
  releaseTimer = 0;
}

function onDown(e) {
  if (e.pointerType === "mouse" && e.button !== 0) return;
  if (locked) return;
  pressed.value = true;
}

function onClick(e) {
  e.preventDefault();
  e.stopPropagation();
  if (locked) return;
  locked = true;
  pressed.value = true;

  clearTimers();
  holdTimer = window.setTimeout(() => {
    pressed.value = false;
    releaseTimer = window.setTimeout(() => {
      locked = false;
      emit("click", e);
    }, 150);
  }, 120);
}

onBeforeUnmount(() => {
  clearTimers();
  locked = false;
});
</script>

<style scoped>
.img-btn {
  position: relative;
  z-index: 1;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}

.img-btn img {
  display: block;
  height: auto;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  transform: scale(1);
  transition: transform 0.15s ease;
  transform-origin: center center;
  will-change: transform;
}

.img-btn.is-pressed img {
  transform: scale(1.1);
}
</style>
