<script setup>
import {computed,ref,watch} from 'vue';
import D from '../services/index.js';
const props=defineProps({user:{type:Object,required:true},size:String});const failed=ref(false);
const url=computed(()=>D.account.safeImage(props.user.photoURL));watch(url,()=>failed.value=false);
</script>
<template><span class="account-avatar" :class="size"><img v-if="url&&!failed" :src="url" :alt="user.nickname+' 프로필'" @error="failed=true"><template v-else>{{(user.nickname||'?').slice(0,1)}}</template></span></template>
