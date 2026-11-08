<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue';import D from '../services/index.js';import {state,go} from '../stores/drive.js';import Avatar from '../components/Avatar.vue';
const signup=state.screen==='signup',selection=state.selection;
const nickname=ref(''),email=ref(''),password=ref(''),confirm=ref(''),busy=ref(false),feedback=ref(''),availability=ref(''),checked=ref(''),duplicate=ref(false);
let alive=true,timer,version=0;onBeforeUnmount(()=>{alive=false;version++;clearTimeout(timer);});
async function check(){
 const mail=email.value.trim().toLowerCase(),id=++version;checked.value='';duplicate.value=false;
 if(!D.account.validEmail(mail)){availability.value=mail?'올바른 이메일 주소를 입력해 주세요.':'';return;}
 availability.value='가입 여부 확인 중…';
 try{const exists=await D.account.checkEmail(mail);if(!alive||id!==version)return;checked.value=mail;duplicate.value=exists;availability.value=exists===null?'이메일 인증 후 가입이 완료됩니다.':exists?'이미 가입된 이메일입니다.':'사용할 수 있는 이메일입니다.';}
 catch(e){if(alive&&id===version)availability.value=D.account.errorText(e);}
}
watch(email,()=>{if(!signup)return;clearTimeout(timer);version++;checked.value='';availability.value='';timer=setTimeout(check,350);});
async function run(google=false){
 if(busy.value)return;
 if(!google&&signup){if(password.value!==confirm.value){feedback.value='비밀번호 확인이 일치하지 않습니다.';return;}if(checked.value!==email.value.trim().toLowerCase()||duplicate.value){feedback.value='이메일 중복 확인을 완료해 주세요.';return;}}
 busy.value=true;feedback.value='계정을 확인하고 있어요…';
 try{
  if(google)await D.account.google(selection?.uid);
  else if(signup){if(await D.account.checkEmail(email.value))throw new Error('이미 가입된 이메일입니다.');const result=await D.account.signup(nickname.value,email.value,password.value);if(result?.confirmationRequired){feedback.value='이메일로 보낸 인증 링크를 확인한 뒤 로그인해 주세요.';return;}}
  else await D.account.login(email.value,password.value,selection?.uid);
  if(alive)go('home');
 }catch(e){if(alive)feedback.value=D.account.errorText(e);}finally{if(alive)busy.value=false;}
}
</script>
<template><section class="account-page"><header class="account-heading"><div><span class="eyebrow">YOUR PROFILE, YOUR DRIVE</span><h1>{{signup?'회원가입':'로그인'}}</h1></div><button class="account-button subtle" @click="go('users')">프로필 전환</button></header><div class="auth-card"><Avatar :user="selection||{nickname:signup?'+':'A'}" size="large"/><form class="account-form" @submit.prevent="run()"><label v-if="signup" class="account-field">닉네임<input v-model="nickname" name="nickname" maxlength="20" autocomplete="nickname" required :disabled="busy"></label><label class="account-field">이메일<input v-model="email" name="email" type="email" maxlength="254" autocomplete="username" required :disabled="busy"></label><p v-if="signup" class="email-check" role="status">{{availability}}</p><label class="account-field">비밀번호<input v-model="password" name="password" type="password" minlength="6" maxlength="128" :autocomplete="signup?'new-password':'current-password'" required :disabled="busy"></label><label v-if="signup" class="account-field">비밀번호 확인<input v-model="confirm" name="confirm" type="password" minlength="6" autocomplete="new-password" required :disabled="busy"></label><button class="account-button primary" type="submit" :disabled="busy||(signup&&(checked!==email.trim().toLowerCase()||duplicate||!checked))">{{signup?'가입하고 시작하기':'로그인'}}</button></form><p class="account-feedback" role="status">{{feedback}}</p><div class="auth-links"><button class="account-link" :disabled="busy" @click="go(signup?'login':'signup')">{{signup?'이미 계정이 있나요?':'처음이신가요?'}}</button></div><button class="account-button google-button" :disabled="busy" @click="run(true)">Google로 계속하기</button></div></section></template>
