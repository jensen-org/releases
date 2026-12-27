---
title: The map we didn't know we were missing
published: false
description: How a pile of imports became a code map an AI assistant can ask questions of, and the rewrites it took to get there.
tags: [rust, ai, architecture, devtools]
series: "How Jensen was built: Cartograph"
ai_disclosure_level: some_ai
---

If you work with AI coding agents every day, you probably ship a lot more than you used to. It's rewarding, but something a bit sad is happening to almost all of us: we're losing track of our own codebase. A senior used to know where a bug came from. Now we ask the AI, and the AI is actually not so reliable, because it's guessing too.

That's the real reason I started building Jensen. The first thing I asked the agents to build for it was a code map (Cartograph, early on), one that agents and humans read the same way and that flags the parts it isn't sure about. This article shows how it works today and what we threw away to get there, so by the end you should be able to explain how source files become a graph an assistant can query. Search by meaning comes in the next article.

## Where did that feature live again?

For us, losing track of the codebase was worst on a microservice app. One feature was spread over more than one service, so working on it meant remembering what lived where, who owned it and how the pieces talked. Claude Code and Codex were writing that code faster than we could keep the picture in our heads.

That showed up as regressions, because an agent would edit one service with no picture of what depended on it. It also showed up as loops: an implementation written, undone and written again. Both came from the same place, the agents were guessing, so the first fix was a language server plugged into the harness (the program wrapping the model). It gave them real context, but we humans were still reviewing through a file tree, which shows what's inside a folder and nothing about what a feature is.

## A first version, then a competitor

That left the humans behind, so I wanted one tool that helped both sides: a context generator for the agents and a picture the humans could read. I started in July 2026 with some common graph algorithms, and the first thing I asked the agents for was a visualiser that matched imports and regions across a codebase. A few weeks later it worked. But it supported only a handful of languages, couldn't search by meaning, and handed the agent the whole graph as one JSON file.

![A flow from source files through parsing and graph algorithms to a single JSON file for the agent, and to a drawn graph for the human](./diagrams/first-pipeline.png)

*The first pipeline: the agent gets the whole graph in one piece, the human gets a drawing.*

Then Graphify shipped and solved the same problem, so why keep going? I had two reasons, going by what I could see at the time. First, it's a Python tool I couldn't call programmatically, and in my first IDE that meant supporting Python next to Rust. Second, it bundled its languages by hand, while I wanted a map that worked with whatever you already had installed.

## What a map has to answer

Three questions drove the design: what imports what, what breaks if I change this, and where is the thing I'm looking for. This article covers the first two.

An import graph answers both. Each file is a node, and an import is an arrow from a file to the file it uses. Say checkout imports payments, which imports a ledger. Edit the ledger and payments can break first and checkout second, even if you didn't open either. Walk the arrows backwards from the file you changed and you find every file it can break, so that set is the blast radius of the change.

Why not just grep? Grep finds strings, but it can't follow the chain from the ledger up to checkout. That takes a graph, and a graph needs a source of truth for each arrow. Imports are written in the file, so the map reads them directly. An earlier version answered about symbols and calls instead, and that code is gone.

## The whole thing on one page

Now, how is it built? Jensen is an editor with a Rust backend (yes, fully Rust). An editor already runs tree-sitter, a parser that turns source code into syntax trees, so much of what a graph needs was already being computed.

![A flowchart: source files feed a watcher and an indexer, which uses an outliner and writes to the project database. A link resolver builds an in memory graph, which serves the graph pane, the CLI, assistant tools and overview checks.](./diagrams/architecture.png)

*Grey boxes are libraries (tree-sitter, SQLite, petgraph). Blue boxes are ours, and they hold every decision in this article.*

## What happens when a file changes

The watcher waits for 150 ms of quiet, so a burst of saves reaches the indexer as one list of changed paths. The indexer skips files whose size and mtime haven't moved, because nothing in them changed. It also skips binary files, since there's no source to parse, and leaves anything over 8 MiB out instead of loading it whole. The rest gets hashed and handed to tree-sitter for definitions, references and imports.

Parsing runs in parallel, so the indexer works in batches (128 files today) and writes each batch in one transaction. Every transaction bumps an index revision. That matters because the in memory graph and every cached answer belong to one revision, so each answer comes from a known state of the index.

![A sequence diagram: the watcher sends changed paths to the indexer, which skips unchanged files, asks the outliner to parse, and either removes the file with a reason or writes a batch and bumps the revision. A self test runs, the daemon is told, and an embed worker fills in vectors.](./diagrams/indexing.png)

*A file that fails to parse is removed with its reason and leaves no stale data behind.*

The stored shapes are small (illustrative, written for this article):

```text
file  { path, grammar?, hash, bytes, lines, imports, defines, uses, mtime }
chunk { file, first_line, last_line, byte_range, hash, vector? }
edge  { from_file, to_file, kind: import | workspace | mock }
index { revision, health }
```

The index is derived data, so we rebuild it instead of migrating it. Chunks keep byte offsets and no text. We read the text from disk when an answer needs it, so you get your code as it is now. A self test after each sync checks that the rows hang together, but it checks structure only, and that limit matters later.

## Grammars are data, not code

No tree-sitter grammar is compiled into Jensen. Each one is a WebAssembly file from a registry. We check its sha256 and run it in wasmtime, and it brings its own queries for definitions, imports, mocks and injections.

![A sequence diagram: setup or the daemon asks the registry catalog which grammars the project needs, the wasm and queries are downloaded, and if the hash matches a receipt is written and the grammar is loaded into a parser pool. If the download or hash check fails, files of that language are skipped with the reason.](./diagrams/grammar-supply.png)

*A grammar is data with a hash. A missing one means its files are skipped with a reason.*

Injections are how Vue and Svelte work: the HTML grammar parses the file and hands script blocks to the embedded grammar. That has a cost: a file is skipped, and not searchable at all, when its grammar is missing, its parse runs past 10 seconds or its query fails. And we fingerprint the query files, so editing one forces a full re-read.

We chose data over code for the Graphify reason: a language list compiled in by hand is one we'd have to maintain forever, and a catalog entry isn't.

## Turning an import string into a file

This part has had the most rewrites. An import is just a string, and the graph needs the file it means.

![A flowchart: an import string goes to the C include search if it keeps its delimiters, to the oxc resolver if its grammar is node style, and otherwise to the path rule. Each result is an edge if found inside the project, external if in node_modules or outside, or a gap if not found.](./diagrams/import-resolution.png)

*Whatever can't be resolved becomes a gap, and the index health reports it.*

| Resolver | Used when | Handles | Can't do |
|---|---|---|---|
| C include search | Specifier keeps its delimiters | Own folder, then folders from `compile_commands.json` | C files missing from the compile database |
| oxc resolver | Grammar marker includes `package.json` | tsconfig paths, workspace aliases, `.js` to `.ts` | `node_modules` (external), non literal specifiers |
| Path rule | Every other grammar | Relative paths, Rust `crate`/`self`/`super`, manifest anchors, ancestor folders | Type aware resolution, Cargo features |

oxc is a maintained Rust library and we use it as is. The path rule is ours, anchored on `cargo metadata`, npm workspaces and Go modules. We bounded `cargo metadata` with a 60 s timeout and a 64 MiB output cap, though only late.

Every edge is an `import`, a `mock` or a `workspace` edge, and all three are exact. A fourth kind, `inferred_name`, is a name match inside one language family. We don't store it as an edge, and every report lists it apart, because it’s only a guess.

For a while every language had its own resolver, thirteen in all. On 2026-10-29 we deleted them and replaced them with grammar queries plus the one path rule.

## From a graph to an answer

On a query, the edges load into a petgraph directed graph, built once per revision and cached. Cycles are the strongly connected components of more than one file, and the library's Kosaraju finds them (it replaced our hand written version).

The blast radius is a breadth first search over incoming exact edges. It returns direct, transitive and test files as separate lists, then adds one hop of inferred name matches.

![A sequence diagram: an assistant asks the map tool for the blast radius of the ledger module, the tool checks index health, searches the cached graph, and returns direct, transitive, test and inferred files with the health block.](./diagrams/blast-radius.png)

*Inferred files arrive in their own list, so the assistant can tell a guess from a fact.*

Humans get a different cut of the same graph. The Graph pane shows areas. We expand the folder tree from the largest folder until one more split would pass a budget of 700 units, and a line's weight is its file edge count.

With the graph, I stopped spending my prompts on warnings like don't touch this file, don't break that one. The agent now traces the blast radius itself.

## Making the map admit when it doesn't know

Say an assistant gets an empty answer. Does nothing depend on this file, or hasn't the index seen the project yet? Those two facts call for opposite behavior, so every reply carries the index health.

![A state diagram of index health: not indexed, then unverified after the first sync, then complete if the self test passes and there are no gaps, partial if there are gaps or unresolved includes, or failed if the self test fails. A format change makes the index stale until the next sync.](./diagrams/index-health.png)

*Only complete is reliable. Not indexed and stale answer empty, and every other state answers with its reason attached.*

We count a gap for every language with no installed grammar and for every include we couldn't place.

## What we threw away

Jensen's git history was rewritten early on, so these dates come from the history that survived.

![A timeline of 2026: graph core on 2026-07-03, native engine on 07-16, import graph on 10-04, wasm grammars on 10-17, thirteen resolvers deleted on 10-29, the code index on 11-13, exact edges on 11-24, petgraph on 11-25.](./diagrams/rewrites.png)

*Look for the deletions on 10-29 and 11-13.*

The commits don't say why, so the costs below are my reading of the fixes around them.

| Option | What it cost | Why it didn't fit |
|---|---|---|
| Language server call hierarchy as the source | Silence read as "no calls", refused requests, priming cost | An answer that looks complete and isn't |
| One resolver per language | Thirteen code paths | One rule plus grammar data covered the same ground |
| Grammars compiled in | A language list we maintain by hand | Wasm data any catalog can ship |
| Graph tables beside the code index | A second store to keep in step | One index serves relations and search (about 19,000 lines went out on 2026-11-13) |
| Hand written graph code | Code for a solved problem | petgraph, cargo_metadata and oxc (2026-11-24 and 11-25) |

Look at the dates. One rule replaced thirteen on 10-29, and labelled edges, health and the self test all landed on 11-24. My guess is that a single rule can't hide an unhandled case behind a language special case, so the gaps had to be counted. The commits can't prove that.

## What it doesn't do

- It's file level, so no "which function calls which".
- It sees what an imports query sees: no dynamic imports, no Cargo features or `cfg`.
- A language with no grammar is plain text, searchable but without imports, and it makes health `partial`.
- A file that fails to parse is missing from both graph and search.
- The self test checks rows are consistent, not that an edge is right.
- The answer cache holds one project root.


## What's next

The agent gets answers now, not a whole JSON file. But when all it has is words, like "where do we retry a failed payment", the graph can't help until it already knows a starting file. Finding that file by meaning, without a vector database, is the next article.
