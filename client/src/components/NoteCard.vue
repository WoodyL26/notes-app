<script setup>
import { computed } from 'vue';
import { safeHtml } from '../noteContent.js';

const props = defineProps({
  note: { type: Object, required: true },
});
const emit = defineEmits(['open', 'delete']);

// Sanitised HTML for the preview (bold, lists, checklists).
const html = computed(() => safeHtml(props.note.content));

// Timestamps from the API are ISO 8601 UTC; show them relative ("5 min ago") in the user's locale.
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
function timeAgo(iso) {
  const seconds = Math.round((new Date(iso) - Date.now()) / 1000);
  const steps = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [7, 'day'],
  ];
  let value = seconds;
  for (const [size, unit] of steps) {
    if (Math.abs(value) < size) return unit === 'second' ? 'just now' : rtf.format(value, unit);
    value = Math.round(value / size);
  }
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
}
</script>

<template>
  <article class="card" tabindex="0" @click="emit('open', note)" @keydown.enter="emit('open', note)">
    <h3 class="card-title">{{ note.title }}</h3>
    <div v-if="note.content" class="card-body rich-content" v-html="html" />
    <footer class="card-footer">
      <time :datetime="note.updated_at" :title="new Date(note.updated_at).toLocaleString()">
        {{ timeAgo(note.updated_at) }}
      </time>
      <button
        type="button"
        class="icon-btn card-delete"
        :aria-label="`Delete ${note.title}`"
        @click.stop="emit('delete', note)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
        </svg>
      </button>
    </footer>
  </article>
</template>
