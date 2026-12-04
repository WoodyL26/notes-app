<script setup>
import { ref, computed, onMounted } from 'vue';
import NoteCard from './components/NoteCard.vue';
import NoteEditor from './components/NoteEditor.vue';
import ConfirmDialog from './components/ConfirmDialog.vue';
import { toPlainText } from './noteContent.js';
import { getNotes, createNote, updateNote, deleteNote } from './api.js';

const notes = ref([]);
const loading = ref(true);
const loadError = ref('');
const query = ref('');

// Editor state: open + which note (null = new note).
const editorOpen = ref(false);
const editing = ref(null);
const saving = ref(false);
const saveError = ref('');

// Theme: start from the saved choice, otherwise follow the OS setting.
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
const theme = ref(document.documentElement.dataset.theme || (systemDark.matches ? 'dark' : 'light'));

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme.value;
  try {
    localStorage.setItem('theme', theme.value);
  } catch {
    // Storage can be blocked (e.g. private mode); the toggle still works for this visit.
  }
}

// Delete confirmation state.
const pendingDelete = ref(null);

// Small "Saved" / "Deleted" message at the bottom of the screen.
const toast = ref('');
let toastTimer;
function showToast(message) {
  toast.value = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ''), 2200);
}

const filteredNotes = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return notes.value;
  return notes.value.filter(
    (n) => n.title.toLowerCase().includes(q) || toPlainText(n.content).toLowerCase().includes(q)
  );
});

async function loadNotes() {
  loadError.value = '';
  try {
    notes.value = await getNotes();
  } catch (err) {
    loadError.value = err.message;
  } finally {
    loading.value = false;
  }
}

function openNew() {
  editing.value = null;
  saveError.value = '';
  editorOpen.value = true;
}

function openEdit(note) {
  editing.value = note;
  saveError.value = '';
  editorOpen.value = true;
}

function closeEditor() {
  editorOpen.value = false;
}

async function handleSave(data) {
  saving.value = true;
  saveError.value = '';
  try {
    if (editing.value) {
      await updateNote(editing.value.id, data);
    } else {
      await createNote(data);
    }
    // Only close (and so clear) the editor once the API confirms the save.
    editorOpen.value = false;
    showToast(editing.value ? 'Changes saved' : 'Note added');
    await loadNotes();
  } catch (err) {
    // Keep the editor open with the user's text and show why it failed.
    saveError.value = err.message;
  } finally {
    saving.value = false;
  }
}

function askDelete(note) {
  pendingDelete.value = note;
}

async function confirmDelete() {
  const note = pendingDelete.value;
  pendingDelete.value = null;
  try {
    await deleteNote(note.id);
    if (editing.value?.id === note.id) editorOpen.value = false;
    showToast('Note deleted');
    await loadNotes();
  } catch (err) {
    showToast(err.message);
  }
}

onMounted(loadNotes);
</script>

<template>
  <div class="page">
    <header class="topbar">
      <div class="brand">
        <h1>Notes</h1>
        <span v-if="!loading && !loadError" class="count">{{ notes.length }}</span>
      </div>

      <div class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <label class="sr-only" for="search">Search notes</label>
        <input id="search" v-model="query" type="search" placeholder="Search" autocomplete="off" />
      </div>

      <div class="topbar-actions">
        <button
          type="button"
          class="icon-btn theme-btn"
          :aria-label="theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
          :title="theme === 'dark' ? 'Light mode' : 'Dark mode'"
          @click="toggleTheme"
        >
          <!-- Sun icon in dark mode, moon icon in light mode -->
          <svg v-if="theme === 'dark'" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
        </button>
        <button type="button" class="btn solid new-btn" @click="openNew">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          <span>New note</span>
        </button>
      </div>
    </header>

    <main>
      <div v-if="loading" class="grid" aria-busy="true">
        <div v-for="i in 3" :key="i" class="card skeleton" />
      </div>

      <div v-else-if="loadError" class="state">
        <p>{{ loadError }}</p>
        <button type="button" class="btn ghost" @click="(loading = true), loadNotes()">Try again</button>
      </div>

      <div v-else-if="notes.length === 0" class="state">
        <p class="state-title">No notes yet</p>
        <p>Capture your first thought.</p>
        <button type="button" class="btn solid" @click="openNew">Write a note</button>
      </div>

      <div v-else-if="filteredNotes.length === 0" class="state">
        <p>No notes match “{{ query }}”.</p>
      </div>

      <section v-else class="grid">
        <NoteCard
          v-for="note in filteredNotes"
          :key="note.id"
          :note="note"
          @open="openEdit"
          @delete="askDelete"
        />
      </section>
    </main>

    <!-- Floating add button on phones, where the header button is hidden. -->
    <button type="button" class="fab" aria-label="New note" @click="openNew">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
    </button>

    <NoteEditor
      :open="editorOpen"
      :note="editing"
      :saving="saving"
      :error="saveError"
      @save="handleSave"
      @close="closeEditor"
      @delete="askDelete"
    />

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Delete this note?"
      :message="pendingDelete ? `“${pendingDelete.title}” will be permanently deleted.` : ''"
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />

    <Transition name="toast">
      <div v-if="toast" class="toast" role="status">{{ toast }}</div>
    </Transition>
  </div>
</template>
