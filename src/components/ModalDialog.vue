<script setup>
import {ref,onMounted} from 'vue';
defineProps({labelledby:String});const emit=defineEmits(['close']);const dialog=ref(null);
onMounted(()=>dialog.value.showModal());
</script>
<template><Teleport to="body"><dialog ref="dialog" class="settings-modal vue-dialog" :aria-labelledby="labelledby" @cancel.prevent="emit('close')" @close="emit('close')" @click="e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)emit('close');}}"><slot/></dialog></Teleport></template>
<style>.vue-dialog{position:fixed;margin:auto;color:#edf3f3}.vue-dialog::backdrop{background:#081014b8;backdrop-filter:blur(5px)}</style>
