<script setup>
import { ref, watch, nextTick } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  // The note being edited, or null when creating a new one.
  note: { type: Object, default: null },
  saving: { type: Boolean, default: false },
  // Error from the last save attempt, shown inside the editor so the user keeps their text.
  error: { type: String, default: '' },
});
const emit = defineEmits(['save', 'close', 'delete']);

const dialog = ref(null);
const titleInput = ref(null);
const title = ref('');
const content = ref('');
const localError = ref('');

// Open/close the native <dialog>. It gives us Esc-to-close, focus trapping and a backdrop for free.
watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      // Fill the fields only when opening, so a failed save never wipes what was typed.
      title.value = props.note?.title ?? '';
      content.value = props.note?.content ?? '';
      localError.value = '';
      dialog.value?.showModal();
      await nextTick();
      titleInput.value?.focus();
    } else {
      dialog.value?.close();
    }
  }
);

function submit() {
  if (!title.value.trim()) {
    localError.value = 'Give your note a title.';
    titleInput.value?.focus();
    return;
  }
  localError.value = '';
  emit('save', { title: title.value.trim(), content: content.value });
}

// Cmd/Ctrl + Enter saves from anywhere in the editor.
function onKeydown(e) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    submit();
  }
}

// Clicking the dimmed backdrop (outside the panel) closes the editor.
function onDialogClick(e) {
  if (e.target === dialog.value) emit('close');
}
</script>

<template>
  <dialog
    ref="dialog"
    class="editor"
    aria-labelledby="editor-heading"
    @cancel.prevent="emit('close')"
    @click="onDialogClick"
    @keydown="onKeydown"
  >
    <form class="editor-panel" @submit.prevent="submit">
      <header class="editor-header">
        <h2 id="editor-heading" class="eyebrow">{{ note ? 'Edit note' : 'New note' }}</h2>
        <button type="button" class="icon-btn" aria-label="Close" @click="emit('close')">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </header>

      <label class="sr-only" for="note-title">Title</label>
      <input
        id="note-title"
        ref="titleInput"
        v-model="title"
        class="title-input"
        type="text"
        placeholder="Title"
        maxlength="200"
        autocomplete="off"
      />

      <label class="sr-only" for="note-content">Content</label>
      <textarea
        id="note-content"
        v-model="content"
        class="content-input"
        placeholder="Start writing…"
      />

      <p v-if="localError || error" class="form-error" role="alert">{{ localError || error }}</p>

      <footer class="editor-footer">
        <button v-if="note" type="button" class="text-btn danger" @click="emit('delete', note)">
          Delete
        </button>
        <span class="hint">⌘/Ctrl + Enter to save</span>
        <button type="button" class="btn ghost" @click="emit('close')">Cancel</button>
        <button type="submit" class="btn solid" :disabled="saving">
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>
