<script setup>
defineProps({
  note: { type: Object, required: true },
});
const emit = defineEmits(['edit', 'delete']);

// Timestamps from the API are ISO 8601 UTC; toLocaleString shows them in the user's time zone.
const formatDate = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<template>
  <article class="note-card">
    <h3>{{ note.title }}</h3>
    <p class="content">{{ note.content }}</p>
    <footer>
      <small>Updated {{ formatDate(note.updated_at) }}</small>
      <div class="actions">
        <button @click="emit('edit', note)">Edit</button>
        <button class="danger" @click="emit('delete', note)">Delete</button>
      </div>
    </footer>
  </article>
</template>
