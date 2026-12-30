# Apargon

**Create UI for everything.**<br>
**Stupidly easy.**

Got a 6-line script? Slap a UI on it. Got 600 screenshots to sort? Build a whole desktop app just to smash delete faster, then trash the app ten minutes later. Paying 15 bucks a month for a `<textarea>` behind a login screen? Stop.

1. Ask any AI for a `.papp` (Personal App).
2. Double-click it.
3. Click yes on the popup.
4. Done. Desktop app on macOS, Windows, and Linux.

One HTML file on your disk. No build step, no `node_modules` black hole, no accounts, no cloud. Want a button bigger and neon green? Edit the file, save, window reloads.

Apargon is a reverse browser: your app gets your local files and **zero internet** unless you allow a site. Crank out a finance app over your bank CSVs, buttons for `ffmpeg` or `git`, a notes app over a folder you own, a menu bar timer, a floating hotkey window, or an email client locked to your mail server. Nothing leaves your machine unless you say yes.

## Install

macOS and Ubuntu 24.04:

```sh
curl -fsSL https://apargon.com/install.sh | sh
```

Homebrew (macOS):

```sh
brew trust --cask orcaryn/tap/apargon
brew install --cask orcaryn/tap/apargon
```

Installers for macOS (`.dmg`), Ubuntu 24.04 (`.deb`), and Windows (`.exe`) are on the [latest release](https://github.com/Orcaryn/Apargon/releases/latest).

Double-click a `.papp` file to open it, or run `open notes.papp` (macOS) or `apargon notes.papp` (Linux).

## Teach your AI

Apargon offers to install the agent skill ([`skills/papp/SKILL.md`](skills/papp/SKILL.md)) on first run. Or install it yourself:

```sh
for dir in ~/.claude/skills/papp ~/.agents/skills/papp; do
  mkdir -p "$dir"
  curl -fsSL https://apargon.com/.well-known/agent-skills/papp/SKILL.md -o "$dir/SKILL.md"
done
```

## Yes, this is a whole app

```html
<!doctype html>
<meta charset="utf-8">
<meta name="papp-id" content="4f2c9a1e-7b3d-4c58-9e21-0a6d8f3b5c77">
<title>Notes</title>
<textarea id="text"></textarea>
<button id="save">Save</button>
<script type="module">
  const text = document.getElementById('text');
  const save = document.getElementById('save');
  const file = `${papp.folder}/notes.txt`;
  text.value = (await papp.exists(file)) ? await papp.readFile(file) : '';
  save.onclick = () => papp.writeFile(file, text.value);
</script>
```

## What it can do

With no permission tags, a `.papp` file opens right away. It reads your local disks, writes its own folder, opens file pickers, stores OS-sealed secrets, sets a custom icon, native menus, and tray icon, prints, and live-reloads on save. Still no network.

`<meta>` tags in `<head>` unlock more, one at a time. Allowing `git` or one folder doesn't hand over the rest of your disk or the internet.

- **Window & desktop:** frameless, transparent, always-on-top, click-through, and screen-share-private windows, notifications, sound, global shortcuts, background mode, and start at login.
- **Files, tools & devices:** write access to specific folders, CLI tools (`git`, `ffmpeg`, scripts) in the same sandbox and network fence, Unix sockets, clipboard, camera, mic, screen capture, location, cloud folders, USB, serial, HID, MIDI, and Bluetooth.
- **Network:** an exact `host:port` allowlist enforced by Apargon's proxy, plus a local or LAN HTTP server.
- **No limits:** `papp-system` runs the `.papp` file as an unrestricted Node script in a window.

```html
<meta name="papp-id"              content="4f2c9a1e-7b3d-4c58-9e21-0a6d8f3b5c77"> <!-- who it is, always -->
<meta name="papp-write"           content="~/notes/">                 <!-- change files in one folder; all instead of content for any -->
<meta name="papp-run"             content="git">                      <!-- one program, with the same limits; add unfenced for none -->
<meta name="papp-net"             content="api.example.com">          <!-- one site, port 443 unless you add :port; its links open too -->
<meta name="papp-listen">                                             <!-- answer this computer; add network for your network too -->
<meta name="papp-socket"          content="/var/run/example.sock">    <!-- one other program -->
<meta name="papp-use"             content="notifications">            <!-- one device or extra per tag -->
<meta name="papp-window"          size="900x600" title-bar="no">      <!-- the window's size and look -->
<meta name="papp-env"             content="AWS_PROFILE">              <!-- one variable for its programs -->
<meta name="papp-global-shortcut" content="CommandOrControl+Shift+N"> <!-- a key that works in every app -->
<meta name="papp-system">                                             <!-- everything: Node and the internet -->
```

Anything that sends data off your computer, edits files outside its own folder, watches you, or runs with its window closed asks in a plain-English popup first. It only asks again if what it asks for changes, and you can revoke any yes at any time.

## Docs

- [`skills/papp/SKILL.md`](skills/papp/SKILL.md): full `<meta>` tag and `window.papp` API reference.
- [`SECURITY.md`](SECURITY.md): what Apargon enforces, threat boundaries, and platform notes (macOS, Linux, Windows).
