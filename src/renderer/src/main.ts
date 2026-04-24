import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import './styles/global.css'
import { useArticleStore } from './stores/articles'
import { useUserCodesStore } from './stores/userCodes'
import { useProgressStore } from './stores/progress'

const app = createApp(App)
app.use(createPinia())
app.use(router)

async function boot() {
  await Promise.all([
    useArticleStore().init(),
    useUserCodesStore().init(),
    useProgressStore().init()
  ])
  app.mount('#app')
}

void boot()
