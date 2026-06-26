import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import './style.css'
import 'boxicons/css/boxicons.min.css';

const app = createApp(App)

// Pinia avant le routeur : la garde de navigation lit le store d'auth.
app.use(createPinia())
app.use(router)

app.mount('#app')
