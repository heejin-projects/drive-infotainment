import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
import {readFile} from 'node:fs/promises';
// Keep the exact same parser in Node and the browser in dev and build.
const sharedParser={name:'shared-log-parser',enforce:'pre',async load(id){
 if(id.replaceAll('\\','/').endsWith('/shared/log-parser.cjs'))return `const module={exports:{}};\n${await readFile(id,'utf8')}\nexport default module.exports;`;
}};
export default defineConfig({plugins:[sharedParser,vue()]});
