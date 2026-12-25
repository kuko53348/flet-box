# Plan: transpile a declarative UI definition to FletBox API

Status: **planned** (follow-up to the production-scale batches).

## Goal

Take a simple, declarative UI description (for example a JSON object) and
transcode it into FletBox API calls, so an existing app written in a simple
declarative format can be ported to FletBox without rewriting the screen by
hand.

## Scope of this plan

- Input: a JSON document with a `root` widget and `children` arrays.
- Mapping: a fixed table of supported widget types and props. Anything
  unknown is reported, not guessed.
- Output: FletBox widget calls, import line and props verbatim.
- Limits: this first version does not read source code in arbitrary
  languages; it transpiles the declarative JSON subset only. A
  language-agnostic transpiler is a separate, much larger project.

## Milestones

1. Parse the JSON and validate the widget tree (red first: an unknown
   widget or prop must fail with a named finding).
2. Emit FletBox calls for the supported widget set.
3. Add a checker that proves the emitted calls pass the anti-hallucination
   gate (`flet-box check-api`).
4. Add a snippet and regenerate the snippet JSON.

## Evidence so far

- The multi-instance inspector capability is built and tested: more than
  five inspector panels can be open at the same time.
- This plan is the roadmap for the transpiler; no code has been merged for
  it yet.