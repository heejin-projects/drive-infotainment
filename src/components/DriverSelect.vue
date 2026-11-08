<script setup>
import {ref,computed,watch,onMounted,onBeforeUnmount,useId,nextTick} from 'vue';
const props=defineProps({modelValue:String,users:{type:Array,default:()=>[]},disabled:Boolean,labels:{type:Object,default:()=>({})}});
const emit=defineEmits(['update:modelValue']);
const root=ref(null),trigger=ref(null),opened=ref(false),active=ref(0),id=useId();
const options=computed(()=>[{value:'',label:'전체 운전자'},...props.users.map(value=>({value,label:props.labels[value]||'이메일 확인 불가'}))]);
const selectedLabel=computed(()=>options.value.find(option=>option.value===props.modelValue)?.label||'전체 운전자');
const selected=computed(()=>Math.max(0,options.value.findIndex(option=>option.value===props.modelValue)));
function reveal(){nextTick(()=>root.value?.querySelector('[data-active="true"]')?.scrollIntoView({block:'nearest'}));}
function open(){if(props.disabled)return;active.value=selected.value;opened.value=true;reveal();}
function choose(index){emit('update:modelValue',options.value[index].value);opened.value=false;trigger.value?.focus();}
function keydown(event){
 if(props.disabled)return;
 if(event.key==='Escape'){opened.value=false;event.preventDefault();return;}
 if(event.key==='Tab'){opened.value=false;return;}
 if(['Enter',' '].includes(event.key)){event.preventDefault();if(opened.value)choose(active.value);else open();return;}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
 event.preventDefault();if(!opened.value){open();return;}
 const last=options.value.length-1;
 active.value=event.key==='Home'?0:event.key==='End'?last:Math.max(0,Math.min(last,active.value+(event.key==='ArrowDown'?1:-1)));reveal();
}
function outside(event){if(!root.value?.contains(event.target))opened.value=false;}
watch(()=>props.disabled,disabled=>{if(disabled)opened.value=false;});
watch(options,()=>{active.value=selected.value;});
onMounted(()=>document.addEventListener('pointerdown',outside));
onBeforeUnmount(()=>document.removeEventListener('pointerdown',outside));
</script>
<template>
<div class="chat-driver-field">
 <span :id="`${id}-label`">분석할 운전자</span>
 <div ref="root" class="chat-driver-select" @focusout="event=>{if(!root?.contains(event.relatedTarget))opened=false;}">
  <button ref="trigger" type="button" class="chat-driver" role="combobox" aria-haspopup="listbox" :aria-labelledby="`${id}-label`" :aria-expanded="opened" :aria-controls="`${id}-list`" :aria-activedescendant="opened?`${id}-option-${active}`:undefined" :disabled="disabled" :title="selectedLabel" @click="opened?opened=false:open()" @keydown="keydown">
   <span>{{selectedLabel}}</span><span aria-hidden="true">⌄</span>
  </button>
  <ul v-if="opened" :id="`${id}-list`" class="chat-driver-options" role="listbox" :aria-labelledby="`${id}-label`">
   <li v-for="(option,index) in options" :id="`${id}-option-${index}`" :key="option.value" role="option" :aria-selected="modelValue===option.value" :data-active="active===index" @pointerdown.prevent @click="choose(index)" @pointermove="active=index">{{option.label}}</li>
  </ul>
 </div>
</div>
</template>
