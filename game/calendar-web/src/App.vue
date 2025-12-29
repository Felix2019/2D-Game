<template>
  <div class="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-slate-100">
    <header class="border-b border-slate-200 bg-white/70 backdrop-blur">
      <div class="mx-auto flex max-w-5xl flex-col gap-4 px-6 py-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-sm font-semibold uppercase tracking-wide text-indigo-600">Google Calendar Helper</p>
          <h1 class="text-3xl font-bold text-slate-900">Priorisierte Tasks automatisch einplanen</h1>
          <p class="mt-2 text-slate-600">
            Verbinde dich mit deinem Google Kalender, sammle To-dos mit Dauer & Priorität und lass sie automatisch
            auf freie Slots verteilt eintragen.
          </p>
        </div>
        <div class="flex flex-col items-start gap-2 text-sm text-slate-700">
          <div class="flex items-center gap-2">
            <span class="h-3 w-3 rounded-full" :class="isSignedIn ? 'bg-emerald-500' : 'bg-amber-400'"></span>
            <span>{{ isSignedIn ? 'Verbunden' : 'Nicht verbunden' }}</span>
          </div>
          <p v-if="profileEmail" class="text-xs text-slate-500">{{ profileEmail }}</p>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
            :disabled="connecting"
            @click="connect"
          >
            <span v-if="connecting" class="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
            {{ connecting ? 'Verbinden…' : 'Mit Google verbinden' }}
          </button>
          <p v-if="statusMessage" class="text-xs text-slate-500">{{ statusMessage }}</p>
        </div>
      </div>
    </header>

    <main class="mx-auto grid max-w-5xl gap-6 px-6 py-8 lg:grid-cols-[1.3fr_1fr]">
      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 class="text-xl font-semibold text-slate-900">Taskliste</h2>
            <p class="text-sm text-slate-600">Lege Aufgaben mit Dauer (in Minuten) und Priorität fest.</p>
          </div>
          <span class="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {{ tasks.length }} offene Tasks
          </span>
        </div>

        <form class="grid gap-4 md:grid-cols-2" @submit.prevent="addTask">
          <label class="space-y-1">
            <span class="text-sm font-semibold text-slate-800">Titel</span>
            <input
              v-model="taskForm.title"
              type="text"
              required
              class="w-full rounded-lg border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              placeholder="Team-Meeting vorbereiten"
            />
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold text-slate-800">Dauer (Minuten)</span>
            <input
              v-model.number="taskForm.duration"
              type="number"
              min="15"
              step="15"
              required
              class="w-full rounded-lg border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold text-slate-800">Priorität</span>
            <select
              v-model.number="taskForm.priority"
              class="w-full rounded-lg border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            >
              <option :value="3">Hoch</option>
              <option :value="2">Mittel</option>
              <option :value="1">Niedrig</option>
            </select>
          </label>

          <label class="space-y-1">
            <span class="text-sm font-semibold text-slate-800">Fällig bis (optional)</span>
            <input
              v-model="taskForm.dueDate"
              type="date"
              class="w-full rounded-lg border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
            />
          </label>

          <label class="md:col-span-2 space-y-1">
            <span class="text-sm font-semibold text-slate-800">Beschreibung</span>
            <textarea
              v-model="taskForm.description"
              rows="2"
              class="w-full rounded-lg border-slate-200 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
              placeholder="Aufgabenbeschreibung oder Link"
            />
          </label>

          <div class="md:col-span-2 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              class="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500"
            >
              <span class="h-4 w-4 rounded-full bg-white/30" />
              Task hinzufügen
            </button>
            <span class="text-xs text-slate-500">Tasks werden nach Priorität sortiert (Hoch &gt; Mittel &gt; Niedrig).</span>
          </div>
        </form>

        <div v-if="tasks.length" class="space-y-3 pt-2">
          <div
            v-for="task in sortedTasks"
            :key="task.id"
            class="flex flex-col gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-4 shadow-inner"
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <span :class="['h-2 w-2 rounded-full', priorityColor(task.priority)]" />
                <p class="font-semibold text-slate-900">{{ task.title }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-700">
                <span class="rounded-full bg-white px-2 py-1 shadow-sm">{{ task.duration }} Min</span>
                <span class="rounded-full bg-white px-2 py-1 shadow-sm">Prio {{ task.priorityLabel }}</span>
                <span v-if="task.dueDate" class="rounded-full bg-white px-2 py-1 shadow-sm">
                  Fällig: {{ formatDate(task.dueDate) }}
                </span>
              </div>
            </div>
            <p v-if="task.description" class="text-sm text-slate-700">{{ task.description }}</p>
          </div>
        </div>

        <div v-else class="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
          Noch keine Tasks angelegt. Ergänze oben ein paar To-dos mit Dauer.
        </div>

        <div class="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
            :disabled="!tasks.length || scheduling || !isSignedIn"
            @click="planTasks"
          >
            <span v-if="scheduling" class="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
            {{ scheduling ? 'Plane…' : 'Freie Slots finden & eintragen' }}
          </button>
          <p class="text-xs text-slate-500">
            Es werden Termine zwischen 9 und 18 Uhr in den nächsten 7 Tagen gesucht. Bestehende Termine bleiben frei.
          </p>
        </div>
      </section>

      <aside class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 class="text-lg font-semibold text-slate-900">Planungs-Feed</h3>
          <span class="text-xs text-slate-500">Live-Status</span>
        </div>

        <div class="space-y-3 text-sm text-slate-700">
          <p>
            Hinterlege deine Google-API-Daten in <code class="rounded bg-slate-100 px-1">.env</code>:
          </p>
          <pre class="rounded-lg bg-slate-900 p-3 text-xs text-slate-50 shadow-inner"><code>VITE_GOOGLE_CLIENT_ID=...apps.googleusercontent.com
VITE_GOOGLE_API_KEY=...</code></pre>
          <p>
            Danach kannst du dich verbinden, Termine abfragen und neue Events in den Kalender schreiben. Tasks mit höherer
            Priorität werden zuerst eingeplant. Frei gebliebene Aufgaben bleiben in der Liste.
          </p>
        </div>

        <div class="space-y-3 pt-2">
          <h4 class="text-sm font-semibold text-slate-800">Letzte Aktionen</h4>
          <ul class="space-y-2 text-sm text-slate-700">
            <li
              v-for="entry in planningLog"
              :key="entry.id"
              class="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
            >
              <p class="font-semibold">{{ entry.title }}</p>
              <p class="text-xs text-slate-500">{{ entry.detail }}</p>
            </li>
            <li v-if="!planningLog.length" class="text-xs text-slate-500">Noch keine Aktionen ausgeführt.</li>
          </ul>
        </div>

        <div class="space-y-3 border-t border-slate-100 pt-4">
          <h4 class="text-sm font-semibold text-slate-800">Geplante Termine</h4>
          <div v-if="scheduledEvents.length" class="space-y-2 text-sm text-slate-700">
            <div v-for="event in scheduledEvents" :key="event.id" class="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
              <p class="font-semibold">{{ event.summary }}</p>
              <p class="text-xs text-slate-500">{{ formatDateTime(event.start) }} · {{ event.duration }} Min</p>
            </div>
          </div>
          <p v-else class="text-xs text-slate-500">Noch nichts eingeplant.</p>
        </div>
      </aside>
    </main>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useGoogleCalendar } from './composables/useGoogleCalendar';

const { connect, listEvents, insertEvent, connecting, isSignedIn, profileEmail, statusMessage } = useGoogleCalendar();

const tasks = ref([]);
const scheduledEvents = ref([]);
const scheduling = ref(false);
const planningLog = ref([]);
const taskForm = ref({
  title: '',
  duration: 60,
  priority: 3,
  dueDate: '',
  description: '',
});

const sortedTasks = computed(() =>
  [...tasks.value].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    return a.createdAt - b.createdAt;
  })
);

const addLog = (title, detail) => {
  planningLog.value = [{ id: crypto.randomUUID(), title, detail }, ...planningLog.value].slice(0, 10);
};

const addTask = () => {
  tasks.value.push({
    id: crypto.randomUUID(),
    title: taskForm.value.title,
    duration: Number(taskForm.value.duration),
    priority: Number(taskForm.value.priority),
    priorityLabel: priorityLabel(Number(taskForm.value.priority)),
    dueDate: taskForm.value.dueDate || null,
    description: taskForm.value.description,
    createdAt: new Date(),
  });
  taskForm.value = { title: '', duration: 60, priority: 3, dueDate: '', description: '' };
};

const priorityLabel = (prio) => {
  if (prio === 3) return 'Hoch';
  if (prio === 2) return 'Mittel';
  return 'Niedrig';
};

const priorityColor = (prio) => {
  if (prio === 3) return 'bg-emerald-500';
  if (prio === 2) return 'bg-amber-500';
  return 'bg-slate-400';
};

const formatDate = (value) => new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' }).format(new Date(value));
const formatDateTime = (value) =>
  new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

const getDailySlots = (events, dayStart, dayEnd) => {
  const busy = events
    .map((event) => {
      if (event.start?.date) {
        return { start: dayStart, end: dayEnd };
      }
      return { start: new Date(event.start.dateTime), end: new Date(event.end.dateTime) };
    })
    .filter((event) => event.start < dayEnd && event.end > dayStart)
    .sort((a, b) => a.start - b.start);

  const slots = [];
  let cursor = new Date(dayStart);

  busy.forEach((event) => {
    if (event.start > cursor) {
      slots.push({ start: new Date(cursor), end: new Date(event.start) });
    }
    if (event.end > cursor) {
      cursor = new Date(event.end);
    }
  });

  if (cursor < dayEnd) {
    slots.push({ start: cursor, end: dayEnd });
  }

  return slots;
};

const planTasks = async () => {
  scheduling.value = true;
  addLog('Planung gestartet', 'Suche freie Slots für die nächsten 7 Tage');
  try {
    const now = new Date();
    const horizon = new Date();
    horizon.setDate(now.getDate() + 7);

    const events = await listEvents(now, horizon);

    const slots = [];
    for (let i = 0; i < 7; i += 1) {
      const day = new Date(now);
      day.setDate(now.getDate() + i);
      const dayStart = new Date(day.setHours(9, 0, 0, 0));
      const dayEnd = new Date(day.setHours(18, 0, 0, 0));
      const dailyEvents = events.filter((event) => {
        const startDate = event.start?.date ? new Date(event.start.date) : new Date(event.start.dateTime);
        return startDate.toDateString() === dayStart.toDateString();
      });
      slots.push(...getDailySlots(dailyEvents, dayStart, dayEnd));
    }

    const remainingSlots = [...slots];
    const planned = [];

    for (const task of sortedTasks.value) {
      const slotIndex = remainingSlots.findIndex((slot) => {
        const diff = (slot.end - slot.start) / (1000 * 60);
        return diff >= task.duration;
      });

      if (slotIndex === -1) {
        addLog(task.title, 'Kein passender Slot gefunden');
        continue;
      }

      const slot = remainingSlots[slotIndex];
      const start = new Date(slot.start);
      const end = new Date(slot.start.getTime() + task.duration * 60000);

      await insertEvent({
        summary: task.title,
        description: task.description,
        start,
        end,
      });

      planned.push({
        id: crypto.randomUUID(),
        summary: task.title,
        start,
        duration: task.duration,
      });

      addLog(task.title, `Geplant am ${formatDateTime(start)} (${task.duration} Min)`);

      if (end < slot.end) {
        remainingSlots[slotIndex] = { start: end, end: slot.end };
      } else {
        remainingSlots.splice(slotIndex, 1);
      }
    }

    scheduledEvents.value = [...planned, ...scheduledEvents.value];
  } catch (error) {
    console.error(error);
    addLog('Fehler', error.message || 'Unbekannter Fehler');
  } finally {
    scheduling.value = false;
  }
};
</script>
