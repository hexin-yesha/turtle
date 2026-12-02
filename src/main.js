import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'

const viewport = window.visualViewport
if (viewport) {
  const syncViewport = () => {
    document.documentElement.style.height = `${viewport.height}px`
    document.body.style.transform = viewport.offsetTop
      ? `translateY(${viewport.offsetTop}px)`
      : ""
  }
  viewport.addEventListener("resize", syncViewport)
  viewport.addEventListener("scroll", syncViewport)
  syncViewport()
}

createApp(App).mount('#app')