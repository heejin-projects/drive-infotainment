<script setup>
import {ref,computed,watch,onBeforeUnmount} from 'vue';import D from '../services/index.js';import {state,go,member} from '../stores/drive.js';import Avatar from '../components/Avatar.vue';
const pane=ref('profile'),nickname=ref(state.account.nickname),dirty=ref(false),oldPassword=ref(''),newPassword=ref(''),confirm=ref(''),busy=ref(false),feedback=ref(''),progress=ref(null),members=ref([]),pendingRole=ref(null),dialog=ref(null);
const tabs=computed(()=>[['profile','닉네임'],['avatar','프로필 사진'],...(state.account.canChangePassword?[['password','비밀번호']]:[]),['background','배경화면'],['colors','색상 설정'],...(['admin','superadmin'].includes(state.account.role)?[['admin','회원 관리']]:[])]);
const backgrounds=[['night','미드나이트'],['forest','포레스트'],['dawn','선셋'],['navy','딥 네이비'],['charcoal','차콜 그레이'],['purple','다크 퍼플']];
const colors=[['auto','분위기에 맞춤'],['#8bddd0','민트'],['#a6b7ff','라벤더'],['#f1c779','골드'],['#a9c6a0','세이지'],['#efb4b8','로즈'],['#a6c9ef','스카이']];
let alive=true,stop,version=0;
watch(()=>state.account.nickname,value=>{if(!dirty.value)nickname.value=value;});
watch(tabs,value=>{if(!value.some(([id])=>id===pane.value))pane.value='profile';});
watch(pane,async value=>{
 const id=++version;stop?.();stop=null;feedback.value='';progress.value=null;
 if(value!=='admin')return;
 try{const unsub=await D.account.members(result=>{if(!alive||id!==version)return;if(result.error){feedback.value=result.error;return;}members.value=result.rows.sort((a,b)=>a.nickname.localeCompare(b.nickname,'ko'));feedback.value=`전체 회원 ${result.rows.length}명`;});if(alive&&id===version)stop=unsub;else unsub();}catch(e){if(alive&&id===version)feedback.value=D.account.errorText(e);}
});
onBeforeUnmount(()=>{alive=false;version++;stop?.();});
async function perform(fn,success){if(busy.value||!member.value)return;busy.value=true;feedback.value='저장 중…';try{await fn();if(alive){feedback.value=success;dirty.value=false;}}catch(e){if(alive)feedback.value=D.account.errorText(e);}finally{if(alive)busy.value=false;}}
function password(){if(newPassword.value!==confirm.value){feedback.value='새 비밀번호가 일치하지 않습니다.';return;}perform(async()=>{await D.account.changePassword(oldPassword.value,newPassword.value);oldPassword.value=newPassword.value=confirm.value='';},'비밀번호를 변경했습니다.');}
function upload(event){const file=event.target.files[0];if(!file)return;progress.value=0;const kind=pane.value==='avatar'?'avatar':'background';perform(()=>D.account.upload(file,kind,value=>{if(alive)progress.value=value;}),'사진을 저장했습니다.');event.target.value='';}
function role(person){pendingRole.value=person;dialog.value.showModal();}
function applyRole(){const person=pendingRole.value;dialog.value.close();perform(()=>D.account.setRole(person.uid,person.role==='user'?'admin':'user'),'회원 권한을 변경했습니다.');}
</script>
<template><section class="account-page"><header class="account-heading"><div><span class="eyebrow">YOUR PROFILE, YOUR DRIVE</span><h1>설정</h1></div><button class="account-button subtle" @click="go('home')">홈으로</button></header><div class="account-settings-layout"><aside class="account-settings-nav"><div class="settings-identity"><Avatar :user="state.account" size="large"/><strong>{{state.account.nickname}}</strong><small>{{state.account.role==='default'?'SSAFY 기본 계정':state.account.email}}</small></div><button v-for="[id,label] in tabs" :key="id" class="settings-tab" :class="{active:pane===id}" :data-pane="id" :disabled="busy" @click="pane=id">{{label}}</button><button class="account-button subtle" @click="go('users')">사용자 전환</button></aside><div class="account-settings-detail"><p v-if="state.account.error" class="account-warning">{{state.account.error}}</p><p v-if="!member" class="account-warning">기본 계정은 개인 설정을 변경할 수 없습니다. 회원으로 로그인해 주세요.</p>
<template v-if="pane==='profile'"><h2>닉네임</h2><form class="account-form" @submit.prevent="perform(()=>D.account.update({nickname}),'닉네임을 저장했습니다.')"><label class="account-field"><input aria-label="닉네임" v-model="nickname" name="nickname" maxlength="20" required :disabled="!member||busy" @input="dirty=true"></label><button class="account-button primary" :disabled="!member||busy">닉네임 저장</button></form></template>
<template v-else-if="pane==='avatar'">
<h2>프로필 사진</h2>
<div class="profile-photo-settings">
<div class="profile-photo-preview"><Avatar :user="state.account" size="photo-preview"/></div>
<div class="profile-photo-controls">
<label class="account-upload profile-photo-upload"><span>사진 선택</span><input type="file" accept="image/jpeg,image/png,image/webp" aria-describedby="profile-photo-format" :disabled="!member||busy" @change="upload"></label>
<p id="profile-photo-format" class="profile-photo-format">JPG, PNG, WebP · 최대 5MB</p>
<button type="button" class="account-button subtle profile-photo-reset" :disabled="!member||busy||!state.account.photoURL" @click="perform(async()=>{progress=null;await D.account.update({photoURL:''});},'기본 프로필 이미지로 변경했습니다.')">기본 이미지로 변경</button>
<progress v-if="busy&&progress!==null" :value="progress" max="100" aria-label="이미지 업로드 진행률"></progress>
<p class="account-feedback" role="status">{{feedback}}</p>
</div>
</div>
</template>
<template v-else-if="pane==='password'"><h2>비밀번호 변경</h2><form class="account-form" @submit.prevent="password"><label class="account-field">현재 비밀번호<input v-model="oldPassword" name="oldPassword" type="password" autocomplete="current-password" required :disabled="!member||busy"></label><label class="account-field">새 비밀번호<input v-model="newPassword" name="newPassword" type="password" minlength="6" autocomplete="new-password" required :disabled="!member||busy"></label><label class="account-field">새 비밀번호 확인<input v-model="confirm" name="confirm" type="password" autocomplete="new-password" required :disabled="!member||busy"></label><button class="account-button primary" :disabled="!member||busy">비밀번호 변경</button></form></template>
<template v-else-if="pane==='background'">
<h2>배경화면</h2>
<div class="background-settings">
<section class="background-section" aria-labelledby="background-colors-title">
<h3 id="background-colors-title">기본 배경</h3>
<div class="background-choices"><button v-for="[id,label] in backgrounds" :key="id" class="background-choice" :class="id" :aria-pressed="state.account.background===id" :disabled="!member||busy" @click="perform(()=>D.account.update({background:id}),'배경화면을 저장했습니다.')"><span>{{label}}</span><span v-if="state.account.background===id" class="background-selected" aria-hidden="true">✓</span></button></div>
</section>
<section class="background-section" aria-labelledby="background-photo-title">
<div class="background-section-heading"><h3 id="background-photo-title">내 사진</h3><button v-if="state.account.backgroundURL" class="account-button subtle" :disabled="!member||busy" @click="perform(()=>D.account.update({backgroundURL:''}),'배경 사진을 제거했습니다.')">사진 제거</button></div>
<div class="background-photo-editor">
<img v-if="state.account.backgroundURL" class="background-photo-preview" :src="state.account.backgroundURL" alt="현재 배경 사진">
<div class="background-photo-controls"><label class="account-upload background-photo-upload"><span>사진 선택</span><input type="file" accept="image/jpeg,image/png,image/webp" :disabled="!member||busy" @change="upload"></label>
<progress v-if="busy&&progress!==null" :value="progress" max="100" aria-label="이미지 업로드 진행률"></progress>
<p class="account-feedback" role="status">{{feedback}}</p>
</div></div>
</section>
</div>
</template>
<template v-else-if="pane==='colors'"><h2>색상</h2><div class="ui-color-choices"><button v-for="[value,label] in colors" :key="value" class="ui-color-choice" :data-color="value" :aria-pressed="(state.account.uiAccent||'auto')===value" :disabled="!member||busy" @click="perform(()=>D.account.update({uiAccent:value}),'화면 색상을 저장했습니다.')"><i aria-hidden="true" :style="value!=='auto'?{'--swatch':value}:{}"></i><span>{{label}}</span></button></div></template>
<template v-else-if="pane==='admin'"><h2>회원 관리</h2><p class="account-hint">{{state.account.role==='superadmin'?'가입 회원을 확인하고 관리자 권한을 지정하거나 해제할 수 있습니다.':'가입 회원을 조회할 수 있습니다. 권한 변경은 최고관리자가 담당합니다.'}}</p><div class="members-list"><div v-for="person in members" :key="person.uid" class="member-row"><Avatar :user="person"/><div class="member-info"><strong>{{person.nickname}}</strong><span>{{person.email}}</span><small>{{person.role==='superadmin'?'최고관리자':person.role==='admin'?'관리자':'일반 회원'}}</small></div><button v-if="state.account.role==='superadmin'&&person.uid!==state.account.uid&&['user','admin'].includes(person.role)" class="account-button" :disabled="busy" @click="role(person)">{{person.role==='user'?'관리자 부여':'관리자 해제'}}</button></div></div></template>
<p v-if="!['avatar','background'].includes(pane)" class="account-feedback" role="status">{{feedback}}</p>
</div></div><dialog ref="dialog" class="account-dialog" aria-label="회원 권한 변경"><h2>회원 권한 변경</h2><p>{{pendingRole?.nickname}}님의 관리자 권한을 {{pendingRole?.role==='user'?'부여':'해제'}}합니다.</p><div class="account-actions"><button class="account-button" @click="dialog.close()">닫기</button><button class="account-button primary" @click="applyRole">권한 변경</button></div></dialog></section></template>
