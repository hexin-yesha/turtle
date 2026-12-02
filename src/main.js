import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'

const viewport = window.visualViewport
if (viewport) {
  const syncViewport = () => {
    // 布局已经被键盘缩短时，不要再平移，否则底部输入框会被裁半截。
    if (window.innerHeight <= viewport.height + 1) {
      document.documentElement.style.height = ""
      document.body.style.transform = ""
      return
    }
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