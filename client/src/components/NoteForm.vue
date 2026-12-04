<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  // The note being edited, or null when creating a new one.
  note: { type: Object, default: null },
  saving: { type: Boolean, default: false },
});
const emit = defineEmits(['save', 'cancel']);

const title = ref('');
const content = ref('');
const error = ref('');

// Fill the form when a note is selected for editing, clear it otherwise.
watch(
  () => props.note,
  (note) => {
    title.value = note?.title ?? '';
    content.value = note?.content ?? '';
    error.value = '';
  },
  { immediate: true }
);

function submit() {
  if (!title.value.trim()) {
    error.value = 'Please add a title.';
    return;
  }
  // Don't clear the fields here: the save might fail. The parent calls reset() once it succeeds.
  emit('save', { title: title.value.trim(), content: content.value });
}

function reset() {
  title.value = '';
  content.value = '';
  error.value = '';
}

defineExpose({ reset });
</script>

<template>
  <form class="note-form" @submit.prevent="submit">
    <h2>{{ note ? 'Edit note' : 'New note' }}</h2>

    <label for="title">Title</label>
    <input id="title" v-model="title" type="text" placeholder="Note title" maxlength="200" />

    <label for="content">Content</label>
    <textarea id="content" v-model="content" rows="6" placeholder="Write something..." />

    <p v-if="error" class="error">{{ error }}</p>

    <div class="actions">
      <button type="submit" class="primary" :disabled="saving">
        {{ saving ? 'Saving...' : note ? 'Save changes' : 'Add note' }}
      </button>
      <button v-if="note" type="button" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>
