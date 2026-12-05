# Domain docs

Nestfolio v2 uses a single domain context. Its glossary is the root [GLOSSARY.md](../../GLOSSARY.md), which plays the role the skills call `CONTEXT.md`; decisions live in [docs/adr/](../adr/). Do not create a separate `CONTEXT.md` or `CONTEXT-MAP.md`: add or sharpen terms in `GLOSSARY.md` instead.

Before exploring a domain change, read the glossary and the ADRs relevant to the area. For user-facing or financial behaviour, also read [the product spec](../design/spec.md).

Use glossary terms in issues, code, tests, and docs, and respect its _Avoid_ notes. If a concept you need is missing, either you are inventing language the project doesn't use, or there is a real gap to add to the glossary.

If a proposal contradicts an ADR, name the ADR and explain which decision the proposal would reopen, for example: _Contradicts ADR 0003 (value verified closed sessions), but worth reopening because…_
