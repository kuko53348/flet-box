#!/usr/bin/env node
/**
 * @file check-swift-source-contract.mjs
 * @description Contract for SwiftUI static source adapter. Red first.
 */
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
import { parseSwiftSource } from "../bin/utils/parseSwiftSource.mjs";
import { transpileUi } from "../bin/utils/transpileFletBox.mjs";
import { checkApi } from "../bin/commands/checkApi.js";
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0; const check=(l,c,d="")=>{ if(c) console.log("✅ "+l); else { failures++; console.log("❌ "+l+(d?" — "+d:"")); } };
const sample = `
struct ContentView: View {
  var body: some View {
    VStack(spacing: 8) {
      Text("Hola")
      Button("Guardar", action: save)
      TextField("Nombre", text: $name)
    }
  }
}
`;
let code, notes;
try { const p=parseSwiftSource(sample); code=transpileUi(p.ir); notes=p.notes||[]; }
catch(e){ console.log("❌ parse/transpile threw: "+e.message); process.exit(1); }
const expected = 'import { Column, Text, Button, Input } from "flet-box";\nColumn({ gap: 8, children: [ Text({ text: "Hola" }), Button({ text: "Guardar", onPress: null }), Input({ placeholder: "Nombre" }) ] });';
check("SwiftUI maps to FletBox calls", code === expected, code);
check("Swift handlers/bindings are reported, not invented", notes.some(n=>n.includes("save")||n.includes("name")), JSON.stringify(notes));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(),"fletbox-swift-"));
fs.mkdirSync(path.join(tmp,"src"),{recursive:true}); fs.mkdirSync(path.join(tmp,"node_modules"),{recursive:true});
fs.writeFileSync(path.join(tmp,"src","app.js"), code+"\n");
fs.symlinkSync(repoRoot, path.join(tmp,"node_modules","flet-box"), "dir");
const api = await checkApi(["--root", tmp], { print: () => {} });
check("emitted code passes flet-box check-api", api.exitCode===0, JSON.stringify(api.findings));
fs.rmSync(tmp,{recursive:true,force:true});
try { parseSwiftSource("NotAWidget()"); check("unknown Swift widget rejected", false, "no throw"); }
catch(e){ check("unknown Swift widget rejected", /unknown swift widget|no SwiftUI widget/i.test(e.message), e.message); }
const cliFixture = path.join(os.tmpdir(),"fletbox-swift.swift");
fs.writeFileSync(cliFixture, sample);
let cliRun; try { cliRun={code:0, stdout: execFileSync(process.execPath,[path.join(repoRoot,"bin","cli.js"),"transpile",cliFixture,"--from","swiftui"],{encoding:"utf8",cwd:repoRoot})}; }
catch(e){ cliRun={code:e.status, stdout:e.stdout||"", stderr:e.stderr||""}; }
check("CLI --from swiftui transpiles a .swift file", cliRun.code===0 && cliRun.stdout.includes('Column({ gap: 8, children: [ Text({ text: "Hola" }),'), cliRun.stdout+cliRun.stderr);
if (failures){ console.error("\n❌ "+failures+" Swift source contract check(s) failed"); process.exit(1); }
console.log("\n✅ SwiftUI source adapter holds");
