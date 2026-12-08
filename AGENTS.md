# AGENTS.md

Apargon runs a `.papp` file, one HTML file, as a desktop app. A reverse browser:

- A browser: all of the internet, none of your computer.
- Apargon: your files, none of the internet.

## The premise

**No network unless the user allows it.**

Judge everything by one question: **can data leave the computer without the user saying yes?**

- No: out of scope. Don't fix it, and don't raise it.
- Yes: block it, or put it behind a tag the user approves.

## Words

A papp is a personal app. The one word covers three things:

- The `.papp` file: the HTML file the user opens.
- The papp: that file running as an app.
- The papp process (`src/papp/`): the sandboxed process that runs it, one for each open `.papp` file.

The trampoline (`src/trampoline/`) starts first, has network, and serves every papp. It is not a papp.

"Page" means only a web page, or a name Electron gives. Never call any of the three a page.

## Rules

- `SECURITY.md` claims exactly what the code does. A change to what is enforced changes it too.
- Popup text: a few plain words, what it can do, with real names. The user approves every line.

## Building rules

- Block by default: network, mounts, devices, links, and services for programs.
- The limits are set once, at start.
- Programs stop when the `.papp` file closes.
- Refuse old and unsafe systems.

## Release rules

- Tested and passed: supported.
- Not tested yet: refused. This is for features and desktops, not OS versions.
- Can't be tested: we don't say it works.
- **A test finds a leak: it's critical.** Stop and tell the user. That feature or setup doesn't ship until the leak has a proper fix.

## Code review

- Critical: data can leave the computer without the user saying yes.

## Tests and releases

- `pnpm test` must stay green.
