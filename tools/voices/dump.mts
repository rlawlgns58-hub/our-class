import { LINES } from '/home/user/our-class/src/voice/lines.ts';
import { writeFileSync } from 'fs';
const seen = new Map<string,string>(); const out=[];
for (const l of Object.values(LINES)) for (const s of l.say) { const k=l.mood+'|'+s; if(!seen.has(k)){seen.set(k,'');out.push({mood:l.mood,text:s});} }
writeFileSync('/tmp/tts/texts.json',JSON.stringify(out)); console.log(out.length, out.reduce((a,b)=>a+b.text.length,0));
