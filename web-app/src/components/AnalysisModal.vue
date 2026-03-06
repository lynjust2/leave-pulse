<template>
  <Teleport to="body">
    <Transition name="backdrop">
      <div
        v-if="visible"
        class="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
        @click="onClose"
      >
        <Transition name="panel" appear>
          <div
            class="bg-zinc-950 border-l border-zinc-800 w-[60vw] max-w-4xl h-full rounded-l-3xl overflow-hidden flex flex-col shadow-[-40px_0_80px_rgba(0,0,0,0.8)]"
            @click.stop
          >
            <!-- Header -->
            <div class="px-10 py-6 flex items-center justify-between bg-zinc-900 border-b border-zinc-800">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center text-emerald-500 border border-emerald-500/20 shadow-lg">
                  <Brain :size="28" />
                </div>
                <div>
                  <h2 class="text-2xl font-bold text-white tracking-tight">
                    {{ type === 'incident' ? item.service : item.filename }}
                  </h2>
                  <div class="flex items-center gap-2 text-zinc-500 font-medium">
                    <span class="bg-zinc-800 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest text-zinc-400 border border-zinc-700">
                      {{ type === 'incident' ? 'Incident' : 'Manual' }}
                    </span>
                    <span class="text-zinc-700">•</span>
                    <span class="text-xs">ID: {{ item.id }}</span>
                  </div>
                </div>
              </div>
              <button
                @click="onClose"
                class="w-10 h-10 flex items-center justify-center bg-zinc-800 border border-zinc-700 hover:bg-zinc-700 rounded-full text-zinc-400 hover:text-white transition-all active:scale-95 shadow-sm"
              >
                <X :size="20" />
              </button>
            </div>

            <!-- Main Content -->
            <div class="flex-1 overflow-hidden flex bg-zinc-950">
              <div class="flex-1 overflow-auto p-10 bg-zinc-950">

                <!-- Analyzing State -->
                <div v-if="isAnalyzing" class="h-full flex flex-col items-center justify-center text-center">
                  <div class="relative mb-8">
                    <Brain :size="120" class="text-zinc-800 spin-slow" />
                    <div class="absolute inset-0 flex items-center justify-center">
                      <Loader2 :size="32" class="animate-spin text-emerald-500" />
                    </div>
                  </div>
                  <h3 class="text-2xl font-bold text-white tracking-tight">Synthesizing Diagnostic Data...</h3>
                  <p class="text-zinc-500 mt-2 max-w-sm mx-auto text-base font-medium">Gemini is isolating the root cause.</p>
                </div>

                <!-- Analysis Content -->
                <div v-else class="max-w-4xl mx-auto">

                  <!-- No analysis -->
                  <p v-if="!analysis" class="text-zinc-500">No analysis available.</p>

                  <!-- Structured JSON report -->
                  <div v-else-if="parsedReport" class="space-y-10 pb-10">

                    <!-- Severity & Summary -->
                    <div class="flex flex-wrap items-center gap-4 p-6 bg-zinc-900/50 rounded-2xl border border-zinc-800 shadow-sm">
                      <div
                        class="px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-[0.2em] border"
                        :class="severityClass(parsedReport.severity)"
                      >
                        Severity: {{ parsedReport.severity }}
                      </div>
                      <div v-if="parsedReport.historicalPatterns" class="flex items-center gap-2 text-zinc-400 text-xs font-medium">
                        <AlertTriangle :size="16" class="text-zinc-700" />
                        <span class="italic">"{{ parsedReport.historicalPatterns }}"</span>
                      </div>
                    </div>

                    <!-- Explanations -->
                    <div class="space-y-8">
                      <div class="flex items-end justify-between px-2">
                        <div>
                          <h3 class="text-2xl font-bold text-white tracking-tight mb-1">Possible Explanations</h3>
                          <p class="text-zinc-500 text-sm font-medium">
                            Gemini identified {{ parsedReport.explanations.length }} potential causes
                          </p>
                        </div>
                      </div>

                      <div class="grid gap-6">
                        <div
                          v-for="(exp, idx) in parsedReport.explanations"
                          :key="idx"
                          class="explanation-card group relative bg-zinc-900/40 border border-zinc-800 rounded-2xl p-10 hover:shadow-2xl hover:border-zinc-700 transition-all duration-500"
                          :style="{ animationDelay: `${idx * 100}ms` }"
                        >
                          <div class="flex justify-between items-start gap-8 mb-8">
                            <div class="flex-1">
                              <div class="flex items-center gap-3 mb-3">
                                <span class="text-[9px] font-black text-zinc-700 uppercase tracking-[0.3em]">
                                  Explanation 0{{ idx + 1 }}
                                </span>
                                <div class="h-px flex-1 bg-zinc-800"></div>
                              </div>
                              <h4 class="text-zinc-100 font-bold text-xl leading-tight group-hover:text-white transition-colors">
                                {{ exp.cause }}
                              </h4>
                            </div>
                            <div class="flex flex-col items-end shrink-0">
                              <span class="text-[9px] text-zinc-500 uppercase font-black tracking-widest mb-1.5">Confidence</span>
                              <div class="flex items-center gap-3">
                                <div class="w-24 h-1.5 bg-zinc-950 rounded-full overflow-hidden">
                                  <div
                                    class="h-full rounded-full confidence-bar"
                                    :class="confidenceBarColor(exp.confidence)"
                                    :style="{ width: resolveConfidencePercent(exp.confidence) }"
                                  ></div>
                                </div>
                                <span
                                  class="text-base font-mono font-bold"
                                  :class="confidenceTextColor(exp.confidence)"
                                >
                                  {{ resolveConfidencePercent(exp.confidence) }}
                                </span>
                              </div>
                            </div>
                          </div>

                          <!-- Evidence -->
                          <div class="bg-zinc-950/50 rounded-xl border border-zinc-800 p-6 mb-8">
                            <div class="flex items-center gap-2 mb-3">
                              <Terminal :size="14" class="text-zinc-700" />
                              <span class="text-[9px] text-zinc-600 uppercase font-black tracking-widest">Evidence</span>
                            </div>
                            <code class="text-[11px] text-zinc-400 font-mono leading-relaxed block whitespace-pre-wrap">
                              {{ exp.evidence }}
                            </code>
                          </div>

                          <!-- Fixes -->
                          <div class="space-y-4">
                            <div class="flex items-center gap-2 px-1">
                              <Lightbulb :size="16" class="text-zinc-400" />
                              <span class="text-[9px] text-zinc-500 uppercase font-black tracking-widest">Recommended Actions</span>
                            </div>
                            <div class="grid grid-cols-1 gap-2">
                              <button
                                v-for="(fix, fixIdx) in exp.fixes"
                                :key="fixIdx"
                                class="group/btn flex items-center justify-between p-4 bg-zinc-950/30 border border-zinc-800 rounded-lg hover:bg-zinc-800 hover:text-white transition-all duration-300 text-left"
                              >
                                <p class="text-zinc-400 group-hover/btn:text-white text-xs leading-relaxed font-bold">{{ fix }}</p>
                                <ChevronRight :size="16" class="text-zinc-700 group-hover/btn:text-white transition-colors" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Markdown fallback -->
                  <div v-else class="prose prose-invert max-w-none p-10 bg-zinc-900/50 rounded-2xl border border-zinc-800">
                    <div class="markdown-body" v-html="renderedMarkdown"></div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { X, Terminal, Brain, Lightbulb, Loader2, ChevronRight, AlertTriangle } from 'lucide-vue-next';
import { analyzeLogs } from '../services/geminiService';

interface Explanation {
  cause: string;
  confidence: string;
  evidence: string;
  fixes: string[];
}

interface AnalysisReport {
  severity: string;
  historicalPatterns?: string;
  explanations: Explanation[];
}

const props = defineProps<{
  item: any;
  type: 'incident' | 'upload';
  onClose: () => void;
  onUpdate: (id: string, status: string, analysis: string) => void;
}>();

const visible = ref(true);
const analysis = ref<string | null>(props.item.analysis || null);
const isAnalyzing = ref(false);

// Try to parse analysis as structured JSON report
const parsedReport = computed<AnalysisReport | null>(() => {
  if (!analysis.value) return null;
  try {
    return JSON.parse(analysis.value) as AnalysisReport;
  } catch {
    return null;
  }
});

// Basic markdown → HTML (no external dep). For richer output, swap in marked/markdown-it.
const renderedMarkdown = computed(() => {
  if (!analysis.value) return '';
  return analysis.value
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br/>');
});

// ── Helpers ─────────────────────────────────────────────────────────────────

const severityClass = (severity: string) => {
  const s = severity.toLowerCase();
  if (s.includes('high') || s.includes('critical'))
    return 'bg-rose-500/10 text-rose-500 border-rose-500/20';
  if (s.includes('medium'))
    return 'bg-amber-500/10 text-amber-500 border-amber-500/20';
  return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
};

const resolveConfidencePercent = (confidence: string): string => {
  if (confidence.includes('%')) return confidence;
  const n = parseInt(confidence);
  if (!isNaN(n)) return `${n}%`;
  const l = confidence.toLowerCase();
  if (l.includes('high'))   return '95%';
  if (l.includes('medium')) return '75%';
  if (l.includes('low'))    return '45%';
  return '70%';
};

const isHighConfidence = (confidence: string) =>
  parseInt(confidence) > 70 || confidence.toLowerCase().includes('high');

const confidenceBarColor  = (c: string) => isHighConfidence(c) ? 'bg-emerald-500' : 'bg-amber-500';
const confidenceTextColor = (c: string) => isHighConfidence(c) ? 'text-emerald-500' : 'text-amber-500';

// ── Analysis trigger ─────────────────────────────────────────────────────────

const triggerAnalysis = async () => {
  isAnalyzing.value = true;
  props.onUpdate(props.item.id, 'analyzing', '');

  const result = await analyzeLogs(props.item.log_content);

  analysis.value = result;
  isAnalyzing.value = false;

  const endpoint = props.type === 'incident'
    ? `/api/incidents/${props.item.id}`
    : `/api/uploads/${props.item.id}`;

  await fetch(endpoint, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'completed', analysis: result }),
  });

  props.onUpdate(props.item.id, 'completed', result);
};

onMounted(() => {
  if (!props.item.analysis && props.item.status !== 'analyzing') {
    triggerAnalysis();
  }
});
</script>

<style scoped>
/* Backdrop fade */
.backdrop-enter-active,
.backdrop-leave-active { transition: opacity 0.3s ease; }
.backdrop-enter-from,
.backdrop-leave-to     { opacity: 0; }

/* Panel slide-in from right (spring-like via cubic-bezier) */
.panel-enter-active { transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
.panel-leave-active { transition: transform 0.3s ease-in; }
.panel-enter-from,
.panel-leave-to     { transform: translateX(100%); }

/* Slow-spinning brain icon */
.spin-slow {
  animation: spin 8s linear infinite;
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

/* Explanation cards fade-in on mount */
.explanation-card {
  animation: fadeUp 0.4s ease both;
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Confidence bar animate on mount */
.confidence-bar {
  animation: growWidth 0.6s ease both 0.2s;
}
@keyframes growWidth {
  from { width: 0 !important; }
}
</style>
