#!/usr/bin/env node
/**
 * @file check-kotlin-source-contract.mjs
 * @description Contract for Kotlin/Compose static source adapter.
 * Red first: module does not exist yet.
 */
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
import { parseKotlinSource } from "../bin/utils/parseKotlinSource.mjs";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";
import { checkApi } from "../bin/commands/checkApi.js";
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0; const check = (l,c,d="")=>{ if(c) console.log("✅ "+l); else { failures++; console.log("❌ "+l+(d?" — "+d:"")); } };
const sample = `
@Composable
fun Screen() {
  Column {
    Text("Hola")
    Button(onClick = { save() }) { Text("Guardar") }
    TextField(value = name, onValueChange = { name = it })
  }
}
`;
let code, notes;
try { const p = parseKotlinSource(sample); code = transpileUi(p.ir); notes = p.notes||[]; }
catch(e){ console.log("❌ parse/transpile threw: "+e.message); process.exit(1); }
const expected = 'import { Column, Text, Button, Input } from "flet-box";\nColumn({ children: [ Text({ text: "Hola" }), Button({ onPress: null, children: [ Text({ text: "Guardar" }) ] }), Input({ onChange: null }) ] });';
check("Kotlin Compose maps to FletBox calls", code === expected, code);
check("Kotlin handlers are reported, not invented", notes.some(n=>n.includes("onClick")||n.includes("onValueChange")), JSON.stringify(notes));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"fletbox-kotlin-"));
fs.mkdirSync(path.join(tmp,"src"),{recursive:true}); fs.mkdirSync(path.join(tmp,"node_modules"),{recursive:true});
fs.writeFileSync(path.join(tmp,"src","app.js"), code+"\n");
fs.symlinkSync(repoRoot, path.join(tmp,"node_modules","flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode===0, JSON.stringify(api.findings));
fs.rmSync(tmp,{recursive:true,force:true});
try { parseKotlinSource("NotAWidget()"); check("unknown Kotlin widget rejected", false, "no throw"); }
catch(e){ check("unknown Kotlin widget rejected", /unknown kotlin widget|no Kotlin widget/i.test(e.message), e.message); }
const cliFixture = path.join(os.tmpdir(),"fletbox-kotlin.kt");
fs.writeFileSync(cliFixture, sample);
let cliRun; try { cliRun={code:0, stdout: execFileSync(process.execPath,[path.join(repoRoot,"bin","cli.js"),"transpile",cliFixture,"--from","kotlin-compose"],{encoding:"utf8",cwd:repoRoot})}; }
catch(e){ cliRun={code:e.status, stdout:e.stdout||"", stderr:e.stderr||""}; }
check("CLI --from kotlin-compose transpiles a .kt file", cliRun.code===0 && cliRun.stdout.includes('Column({ children: [ Text({ text: "Hola" }),'), cliRun.stdout+cliRun.stderr);
if (failures){ console.error("\n❌ "+failures+" Kotlin source contract check(s) failed"); process.exit(1); }
console.log("\n✅ Kotlin/Compose source adapter holds");
