<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';
import { useEditor, EditorContent } from '@tiptap/vue-3';
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { toHtml } from '../noteContent.js';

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
const localError = ref('');

// Cmd/Ctrl + Enter saves. StarterKit uses that shortcut for a line break,
// so this extension runs first (higher priority) and takes it over.
const SaveShortcut = Extension.create({
  name: 'saveShortcut',
  priority: 1000,
  addKeyboardShortcuts() {
    return {
      'Mod-Enter': () => {
        submit();
        return true;
      },
    };
  },
});

const editor = useEditor({
  extensions: [
    // Only the features we offer in the toolbar; headings, code blocks etc. are turned off.
    StarterKit.configure({
      heading: false,
      codeBlock: false,
      code: false,
      blockquote: false,
      horizontalRule: false,
      strike: false,
      link: false,
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Placeholder.configure({ placeholder: 'Start writing…' }),
    SaveShortcut,
  ],
  editorProps: {
    attributes: { class: 'rich-content content-input', 'aria-label': 'Content' },
  },
});

onBeforeUnmount(() => editor.value?.destroy());

// Open/close the native <dialog>. It gives us Esc-to-close, focus trapping and a backdrop for free.
watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      // Fill the fields only when opening, so a failed save never wipes what was typed.
      title.value = props.note?.title ?? '';
      editor.value?.commands.setContent(toHtml(props.note?.content ?? ''));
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
  // An empty editor still returns "<p></p>", so store an empty string instead.
  const content = editor.value.isEmpty ? '' : editor.value.getHTML();
  emit('save', { title: title.value.trim(), content });
}

// Cmd/Ctrl + Enter from the title field also saves.
function onTitleKeydown(e) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    submit();
  }
}

// Clicking the dimmed backdrop (outside the panel) closes the editor.
function onDialogClick(e) {
  if (e.target === dialog.value) emit('close');
}

// Toolbar buttons. mousedown.prevent keeps the text selection while clicking.
const tools = [
  { name: 'bold', label: 'Bold (Ctrl+B)', run: (c) => c.toggleBold() },
  { name: 'italic', label: 'Italic (Ctrl+I)', run: (c) => c.toggleItalic() },
  { name: 'underline', label: 'Underline (Ctrl+U)', run: (c) => c.toggleUnderline() },
  { name: 'taskList', label: 'Checklist', run: (c) => c.toggleTaskList() },
  { name: 'bulletList', label: 'Bullet list', run: (c) => c.toggleBulletList() },
];
const runTool = (tool) => tool.run(editor.value.chain().focus()).run();
</script>

<template>
  <dialog
    ref="dialog"
    class="editor"
    aria-labelledby="editor-heading"
    @cancel.prevent="emit('close')"
    @click="onDialogClick"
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
        @keydown="onTitleKeydown"
      />

      <div v-if="editor" class="toolbar" role="toolbar" aria-label="Formatting">
        <button
          v-for="tool in tools"
          :key="tool.name"
          type="button"
          class="tool-btn"
          :class="{ active: editor.isActive(tool.name) }"
          :aria-label="tool.label"
          :aria-pressed="editor.isActive(tool.name)"
          :title="tool.label"
          @mousedown.prevent
          @click="runTool(tool)"
        >
          <span v-if="tool.name === 'bold'" class="glyph bold">B</span>
          <span v-else-if="tool.name === 'italic'" class="glyph italic">I</span>
          <span v-else-if="tool.name === 'underline'" class="glyph underline">U</span>
          <svg v-else-if="tool.name === 'taskList'" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="6" height="6" rx="1.5" /><path d="M4.5 7l1 1 2-2M13 7h8M3 15.5h6v6H3zM13 18.5h8" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6h12M9 12h12M9 18h12" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" />
          </svg>
        </button>
      </div>

      <EditorContent :editor="editor" class="editor-body" />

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
