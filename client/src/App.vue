<script setup>
import { ref, onMounted } from 'vue';
import NoteForm from './components/NoteForm.vue';
import NoteCard from './components/NoteCard.vue';
import { getNotes, createNote, updateNote, deleteNote } from './api.js';

const notes = ref([]);
const editing = ref(null);
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const form = ref(null);

async function loadNotes() {
  loading.value = true;
  error.value = '';
  try {
    notes.value = await getNotes();
  } catch (err) {
    error.value = err.message;
  } finally {
    loading.value = false;
  }
}

async function handleSave(data) {
  saving.value = true;
  error.value = '';
  try {
    if (editing.value) {
      await updateNote(editing.value.id, data);
      editing.value = null;
    } else {
      await createNote(data);
      // Only clear the form after the API confirms the note was saved.
      form.value.reset();
    }
    await loadNotes();
  } catch (err) {
    error.value = err.message;
  } finally {
    saving.value = false;
  }
}

async function handleDelete(note) {
  if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) return;
  error.value = '';
  try {
    await deleteNote(note.id);
    if (editing.value?.id === note.id) editing.value = null;
    await loadNotes();
  } catch (err) {
    error.value = err.message;
  }
}

function startEdit(note) {
  editing.value = note;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

onMounted(loadNotes);
</script>

<template>
  <main class="container">
    <header class="page-header">
      <h1>Notes</h1>
      <span v-if="!loading" class="count">{{ notes.length }} {{ notes.length === 1 ? 'note' : 'notes' }}</span>
    </header>

    <NoteForm ref="form" :note="editing" :saving="saving" @save="handleSave" @cancel="editing = null" />

    <p v-if="error" class="error banner">{{ error }}</p>

    <p v-if="loading" class="muted">Loading notes...</p>
    <p v-else-if="notes.length === 0" class="muted">No notes yet. Add your first one above.</p>

    <section v-else class="notes-grid">
      <NoteCard
        v-for="note in notes"
        :key="note.id"
        :note="note"
        @edit="startEdit"
        @delete="handleDelete"
      />
    </section>
  </main>
</template>
