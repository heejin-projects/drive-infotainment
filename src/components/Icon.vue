<script>
import {createStaticVNode} from 'vue';
import D from '../services/index.js';
// Only repository-owned SVG strings are accepted; no user content is rendered.
export default {
 props:{name:String,size:{type:Number,default:20}},
 setup(props){return ()=>createStaticVNode((D.icons[props.name]||D.icons.sun||'').replace(/width="[^"]*"/,'width="'+props.size+'"').replace(/height="[^"]*"/,'height="'+props.size+'"'),1);}
};
</script>
