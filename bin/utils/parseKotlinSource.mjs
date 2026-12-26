/**
 * @file parseKotlinSource.mjs
 * @description Parses a static subset of Kotlin/Compose UI trees into the FletBox IR.
 * Never executes Kotlin and never guesses an API: validated via toIr(..., "kotlin").
 * Handlers/unsupported expressions become named TODO notes.
 */
import { toIr } from "./transcodeMap.mjs";

const EVENTS = new Set(["onClick","onValueChange","onCheckedChange","onDismissRequest","onLongClick"]);
const fail = (m) => { throw new Error(m); };
const skipSpace = (s,i)=>{ while(i<s.length && /\s/.test(s[i])) i++; return i; };
const readString = (s,i)=>{ const q=s[i]; if(q!=="\"") return null; let out=""; i++; while(i<s.length && s[i]!=="\""){ if(s[i]==="\\"&&i+1<s.length){ const n=s[i+1]; out+=n==="n"?"\n":n==="t"?"\t":n==="r"?"\r":n; i+=2; continue;} out+=s[i]; i++; } if(s[i]!=="\"") fail("unterminated string in Kotlin source"); return {value:out,end:i+1}; };
const readExpr = (s,i)=>{ let p=0,b=0,br=0,out=""; while(i<s.length){ const ch=s[i]; if(ch==="\""){ const st=readString(s,i); out+=s.slice(i,st.end); i=st.end; continue;} if(ch==="("){p++; out+=ch; i++; continue;} if(ch==="["){b++; out+=ch; i++; continue;} if(ch==="{"){br++; out+=ch; i++; continue;} if(ch===")"){ if(p===0&&b===0&&br===0) break; p--; out+=ch; i++; continue;} if(ch==="]"){b--; out+=ch; i++; continue;} if(ch==="}"){ if(br===0) break; br--; out+=ch; i++; continue;} if(ch===","&&p===0&&b===0&&br===0) break; out+=ch; i++; } return {raw:out.trim(), end:i}; };
const literalValue = (raw)=>{ const t=raw.trim(); const st=readString(t,0); if(st && st.end===t.length) return {ok:true,value:st.value}; if(/^-?\d+(?:\.\d+)?$/.test(t)) return {ok:true,value:Number(t)}; if(t==="true") return {ok:true,value:true}; if(t==="false") return {ok:true,value:false}; if(t==="null") return {ok:true,value:null}; return {ok:false,value:t}; };
const splitTop = (s)=>{ const parts=[]; let p=0,b=0,br=0,start=0; for(let i=0;i<s.length;i++){ const ch=s[i]; if(ch==="\""){const st=readString(s,i); i=st.end-1; continue;} if(ch==="(")p++; else if(ch===")")p--; else if(ch==="[")b++; else if(ch==="]")b--; else if(ch==="{")br++; else if(ch==="}")br--; else if(ch===","&&p===0&&b===0&&br===0){ parts.push(s.slice(start,i).trim()); start=i+1; } } const tail=s.slice(start).trim(); if(tail) parts.push(tail); return parts; };

const parseWidget = (s,i,notes)=>{
  i=skipSpace(s,i);
  const m=/^[A-Z][A-Za-z0-9_]*/.exec(s.slice(i)); if(!m) return null;
  const name=m[0]; let j=skipSpace(s,i+m[0].length);
  let args=""; let block=null;
  if(s[j]==="("){ j++; const start=j; let p=1,b=0,br=0; while(j<s.length&&p>0){ const ch=s[j]; if(ch==="\""){const st=readString(s,j); j=st.end; continue;} if(ch==="(")p++; else if(ch===")")p--; else if(ch==="[")b++; else if(ch==="]")b--; else if(ch==="{")br++; if(p===0) break; j++; } args=s.slice(start,j).trim(); j++; }
  j=skipSpace(s,j);
  if(s[j]==="{"){ j++; const start=j; let br=1,p=0,b=0; while(j<s.length&&br>0){ const ch=s[j]; if(ch==="\""){const st=readString(s,j); j=st.end; continue;} if(ch==="(")p++; else if(ch===")")p--; else if(ch==="[")b++; else if(ch==="]")b--; else if(ch==="{")br++; else if(ch==="}")br--; if(br===0) break; j++; } block=s.slice(start,j); j++; }
  if(!args && block===null) return null;
  const node={type:name,props:{},children:[]};
  const addChildExpr=(expr)=>{ const v=parseValue(expr,notes,name); if(!v){ notes.push("TODO: unsupported Kotlin child for "+name+": "+expr.replace(/\s+/g," ").slice(0,60)); return;} if(v.__node) node.children.push(v.__node); else if(v.__list) v.__list.forEach(it=>{ if(it&&it.__node) node.children.push(it.__node); }); else if(typeof v.__lit==="string"||typeof v.__lit==="number") node.children.push({type:"Text",props:{text:String(v.__lit)}}); };
  let firstPos = true;
  for(const part of (args?splitTop(args):[])){
    const named=/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([\s\S]*)$/.exec(part);
    if(!named){
      const lit = literalValue(part);
      if(firstPos && lit.ok && (typeof lit.value === "string" || typeof lit.value === "number") && name === "Text") node.props.text = String(lit.value);
      else addChildExpr(part);
      firstPos = false;
      continue;
    }
    const key=named[1]; const raw=named[2].trim();
    if(EVENTS.has(key) || key.startsWith("on")){ notes.push("TODO: translate Kotlin handler "+raw.replace(/\s+/g," ")+" ("+name+"."+key+")"); node.props[key]=null; continue; }
    const lit=literalValue(raw);
    if(lit.ok){ node.props[key]=lit.value; continue; }
    // value=variableName in TextField is common; keep as note but do not fail structure
    if(/^[A-Za-z_][A-Za-z0-9_.]*$/.test(raw) && (key === "value" || key === "text")){
      notes.push("TODO: bind Kotlin variable "+raw+" ("+name+"."+key+")");
      continue;
    }
    const val=parseValue(raw,notes,name);
    if(val && (val.__node||val.__list)){ /* widget-valued non-child prop ignored */ continue; }
    notes.push("TODO: unsupported Kotlin expression for "+name+"."+key+": "+raw.replace(/\s+/g," ").slice(0,80));
  }
  if(block){
    let k = 0;
    while(k < block.length){
      k = skipSpace(block,k);
      if(k >= block.length) break;
      if(/[A-Z]/.test(block[k])){
        const w=parseWidget(block,k,notes);
        if(w){ node.children.push(w.node); k = w.end; continue; }
      }
      // skip unknown token/expression line
      const next = block.indexOf("\n", k);
      k = next < 0 ? block.length : next + 1;
    }
  }
  if(!node.children.length) delete node.children;
  return {node,end:j};
};

const parseValue = (raw,notes,parent)=>{
  const t=raw.trim(); if(!t) return null;
  const lit=literalValue(t); if(lit.ok) return {__lit:lit.value};
  const wm=/^[A-Z][A-Za-z0-9_]*\s*[({]/.exec(t);
  if(wm){ const w=parseWidget(t,0,notes); if(w) return {__node:w.node}; }
  if(t.startsWith("listOf(")||t.startsWith("arrayOf(")){ const a0=t.indexOf("("), a1=t.lastIndexOf(")"); if(a0>=0&&a1>a0){ const items=splitTop(t.slice(a0+1,a1)); return {__list: items.map(it=>parseValue(it,notes,parent)).filter(Boolean)}; } }
  return null;
};

const dedupe = (notes) => [...new Set(notes)];
export const parseKotlinSource = (source)=>{
  if(typeof source!=="string") fail("Kotlin source must be a string");
  let best = null;
  for(let i=0;i<source.length;i++){
    if(!/[A-Z]/.test(source[i])) continue;
    const m=/^[A-Z][A-Za-z0-9_]*\s*[\(\{]/.exec(source.slice(i));
    if(!m) continue;
    const notes=[];
    try {
      const r=parseWidget(source,i,notes);
      if(r&&r.node){
        const score = (r.end - i) + ((r.node.children||[]).length * 10);
        if(!best || score > best.score) best = {notes, score, ir: toIr({root: r.node}, "kotlin")};
      }
    } catch {}
  }
  if(best) return {ir: best.ir, notes: dedupe(best.notes)};
  fail("no Kotlin widget calls found in source");
};
export default parseKotlinSource;
