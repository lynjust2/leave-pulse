import { createApp } from 'vue'
import PrimeVue from 'primevue/config';
import Aura from '@primeuix/themes/aura';
import Button from 'primevue/button';
import Column from 'primevue/column';
import DataTable from 'primevue/datatable';
import Drawer from 'primevue/drawer';
import FileUpload from 'primevue/fileupload';



import './style.css'
import App from './App.vue'

const app = createApp(App);

app.component('Button', Button);
app.component('Column', Column);
app.component('DataTable', DataTable);
app.component('Drawer', Drawer);
app.component('FileUpload', FileUpload);

app.use(PrimeVue, {
    theme: {
        preset: Aura
    }
});

app.mount('#app')
