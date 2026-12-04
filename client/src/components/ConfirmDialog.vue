<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: 'Are you sure?' },
  message: { type: String, default: '' },
  confirmLabel: { type: String, default: 'Delete' },
});
const emit = defineEmits(['confirm', 'cancel']);

const dialog = ref(null);
const cancelBtn = ref(null);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      dialog.value?.showModal();
      // Focus Cancel by default so pressing Enter by accident doesn't delete anything.
      cancelBtn.value?.focus();
    } else {
      dialog.value?.close();
    }
  }
);
</script>

<template>
  <dialog
    ref="dialog"
    class="confirm"
    role="alertdialog"
    aria-labelledby="confirm-title"
    aria-describedby="confirm-message"
    @cancel.prevent="emit('cancel')"
  >
    <h2 id="confirm-title">{{ title }}</h2>
    <p id="confirm-message">{{ message }}</p>
    <div class="confirm-actions">
      <button ref="cancelBtn" type="button" class="btn ghost" @click="emit('cancel')">Cancel</button>
      <button type="button" class="btn solid danger" @click="emit('confirm')">{{ confirmLabel }}</button>
    </div>
  </dialog>
</template>
