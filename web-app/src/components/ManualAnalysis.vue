<template>
  <div class="space-y-8">
    <!-- Header -->
    <div class="flex justify-between items-end">
      <div  class="text-left">
        <h1 class="text-3xl font-bold text-white tracking-tight">Manual Analysis</h1>
        <p class="text-zinc-400 mt-1">Upload log files for on-demand AI debugging.</p>
      </div>
      <div class="flex gap-3">
        <div class="relative">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" :size="18" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search uploads..."
            class="bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-colors w-64"
          />
        </div>
        <button class="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors">
          <Filter :size="18" />
          Filter
        </button>
      </div>
    </div>

    <!-- Drop Zone -->
    <div
      @dragover.prevent="onDragOver"
      @dragleave="onDragLeave"
      @drop.prevent="onDrop"
      class="relative border-2 border-dashed rounded-2xl p-8 transition-all duration-300 flex flex-col items-center justify-center gap-3"
      :class="isDragging
        ? 'border-emerald-500 bg-emerald-500/5 scale-[1.01]'
        : 'border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900/50 hover:border-zinc-700'"
    >
      <div
        class="w-12 h-12 rounded-xl flex items-center justify-center transition-colors"
        :class="isDragging ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'"
      >
        <Upload :size="24" />
      </div>
      <div class="text-center">
        <p class="text-base font-medium text-zinc-200">
          {{ isDragging ? 'Drop logs here' : 'Drag and drop log files here' }}
        </p>
        <p class="text-zinc-500 text-xs mt-1">Supports .log, .txt, .json (Max 10MB)</p>
      </div>
      <input
        type="file"
        multiple
        class="absolute inset-0 opacity-0 cursor-pointer"
        @change="(e) => handleFileUpload((e.target as HTMLInputElement).files)"
      />
    </div>

    <!-- Uploads Table -->
    <div class="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
      <div class="grid grid-cols-12 gap-4 p-4 border-b border-zinc-800 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
        <div class="col-span-1">Status</div>
        <div class="col-span-2">Timestamp</div>
        <div class="col-span-3">Filename</div>
        <div class="col-span-5">Content Preview</div>
        <div class="col-span-1 text-right">Action</div>
      </div>

      <div class="divide-y divide-zinc-800">
        <TransitionGroup name="upload-list">
          <div
            v-for="upload in uploads"
            :key="upload.id"
            class="grid grid-cols-12 gap-4 p-4 items-center hover:bg-zinc-800/30 transition-colors group cursor-pointer"
            @click="onViewAnalysis(upload)"
          >
            <div class="col-span-1 flex justify-center">
              <component :is="getStatusIcon(upload.status)" />
            </div>
            <div class="col-span-2 text-sm text-zinc-400 font-mono">
              {{ new Date(upload.timestamp).toLocaleTimeString() }}
            </div>
            <div class="col-span-3">
              <div class="flex items-center gap-2">
                <FileText :size="14" class="text-zinc-500" />
                <span class="text-sm font-medium text-zinc-200 truncate">{{ upload.filename }}</span>
              </div>
            </div>
            <div class="col-span-5">
              <p class="text-sm text-zinc-500 truncate italic">
                {{ upload.log_content.split('\n')[0].substring(0, 100) }}...
              </p>
            </div>
            <div class="col-span-1 text-right">
              <button class="p-2 hover:bg-emerald-500/10 hover:text-emerald-500 text-zinc-500 rounded-lg transition-all">
                <ChevronRight :size="20" />
              </button>
            </div>
          </div>
        </TransitionGroup>

        <!-- Empty State -->
        <div v-if="uploads.length === 0 && !loading" class="p-12 text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-zinc-800 mb-4">
            <FileText class="text-zinc-600" :size="24" />
          </div>
          <h3 class="text-zinc-300 font-medium">No manual uploads</h3>
          <p class="text-zinc-500 text-sm mt-1">Upload a log file to start analysis.</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, h, defineComponent } from 'vue';
import { Upload, FileText, Clock, CheckCircle2, AlertCircle, ChevronRight, Search, Filter } from 'lucide-vue-next';

interface ManualUpload {
  id: string;
  timestamp: string;
  filename: string;
  status: 'pending' | 'analyzing' | 'completed' | 'error';
  log_content: string;
  analysis?: string;
}

const props = defineProps<{
  onViewAnalysis: (upload: ManualUpload) => void;
}>();

const uploads = ref<ManualUpload[]>([]);
const isDragging = ref(false);
const loading = ref(true);
const searchQuery = ref('');

// Spinning clock component for "analyzing" status
const SpinningClock = defineComponent({
  setup() {
    const rotation = ref(0);
    let animFrame: number;

    const animate = () => {
      rotation.value = (rotation.value + 2) % 360;
      animFrame = requestAnimationFrame(animate);
    };

    onMounted(() => { animFrame = requestAnimationFrame(animate); });
    onUnmounted(() => cancelAnimationFrame(animFrame));

    return () =>
      h('span', {
        style: { display: 'inline-flex', transform: `rotate(${rotation.value}deg)` }
      }, [h(Clock, { size: 16, class: 'text-emerald-500' })]);
  }
});

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'pending':   return h(Clock,         { size: 16, class: 'text-zinc-500' });
    case 'analyzing': return h(SpinningClock);
    case 'completed': return h(CheckCircle2,  { size: 16, class: 'text-emerald-500' });
    default:          return h(AlertCircle,   { size: 16, class: 'text-rose-500' });
  }
};

const fetchUploads = async () => {
  try {
    const res = await fetch('api/incidents');
    const data = await res.json();
    console.log(data)
    uploads.value = data;
  } catch (err) {
    console.error(err);
  } finally {
    loading.value = false;
  }
};

const handleFileUpload = async (files: FileList | null) => {
  if (!files) return;

  for (const file of Array.from(files)) {
    const reader = new FileReader();
    reader.onload = async (e) => {
      const content = e.target?.result as string;
      const id = Math.random().toString(36).substring(7);

      const newUpload: ManualUpload = {
        id,
        timestamp: new Date().toISOString(),
        filename: file.name,
        status: 'pending',
        log_content: content,
      };

      try {
        await fetch('/api/uploads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUpload),
        });
        uploads.value = [newUpload, ...uploads.value];
      } catch (err) {
        console.error(err);
      }
    };
    reader.readAsText(file);
  }
};

const onDragOver = () => { isDragging.value = true; };
const onDragLeave = () => { isDragging.value = false; };
const onDrop = (e: DragEvent) => {
  isDragging.value = false;
  handleFileUpload(e.dataTransfer?.files ?? null);
};

const handleItemUpdated = (e: Event) => {
  const { id, status, analysis } = (e as CustomEvent).detail;
  uploads.value = uploads.value.map(up =>
    up.id === id ? { ...up, status, analysis } : up
  );
};

onMounted(() => {
  fetchUploads();
  window.addEventListener('item-updated', handleItemUpdated);
});

onUnmounted(() => {
  window.removeEventListener('item-updated', handleItemUpdated);
});
</script>

<style scoped>
.upload-list-enter-active,
.upload-list-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.upload-list-enter-from {
  opacity: 0;
  transform: translateY(-20px);
}
.upload-list-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
