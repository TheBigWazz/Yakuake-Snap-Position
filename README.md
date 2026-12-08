# Yakuake Snap Position

A lightweight KWin script for KDE Plasma 6 (Wayland & X11) that forces Yakuake's top Y-coordinate to a configurable pixel offset every time it expands.

![Ugly Gap](images/image.png "Gap between floating panel and Yakuake.")  ![No gap](images/image2.png "Script activated, no more gap!")

## Why This Exists

When using a **Floating** top panel in KDE Plasma 6, Plasma reserves extra vertical strut padding around the panel's bounding box. Because Yakuake recalculates its position against the screen's available work area on every expansion, it leaves a noticeable gap between the bottom of the floating panel and the top of the terminal—and standard KWin Window Rules are overridden each time Yakuake retracts and reopens.

**Yakuake Snap Position** listens for Yakuake's window geometry events and immediately snaps its top edge flush against your panel on every expand, complete with a native settings dialog in System Settings.

---

## A Floating Panel Has Two Positions

This is the part that trips people up, and it is why version 1.2 exists.

A floating panel does not stay in one place. When **any window is maximized** (vertically maximized or fullscreen), Plasma *attaches* the panel to the screen edge: it drops its floating margin so the panel sits flush against the top of the screen. The panel's visible bottom edge moves **up** by that margin, typically 8 px.

Nothing about the panel's window geometry changes at that moment. Measured on Plasma 6.8 with a 36 px panel, 8 px floating margin:

| Panel state | Panel window geometry | Visible panel bottom | Strut (`clientArea`) |
|---|---|---|---|
| Floating (no maximized window) | `0,0 1920x52` | **44 px** | 36 px |
| Attached (a window is maximized) | `0,0 1920x52` | **36 px** | 36 px |

The geometry and the strut are byte-identical in both states—only the *painting* differs. A KWin script cannot observe that, so there is no reliable way to auto-detect the panel's visible edge. What a script *can* observe is whether a window is maximized, which is what drives Plasma's de-floating in the first place.

So the script uses **two offsets**, and switches between them based on maximize state:

- **Y offset with the panel floating** — used when no window is maximized.
- **Y offset with the panel attached** — used while a window is vertically maximized or fullscreen on the same output.

Switching happens live: maximizing or unmaximizing a window while Yakuake is open moves Yakuake immediately, no need to retract and reopen it.

---

## Features

* **Persistent Snapping:** Re-applies your target Y-offset automatically every time Yakuake opens or expands.
* **Two Offsets:** A separate Y position for the floating panel and the attached (maximized-window) panel, switched automatically.
* **Live Switching:** Moving between states shifts an already-open Yakuake instead of waiting for the next expand.
* **Wayland & X11 Compatible:** Works around Wayland positioning resets without forcing Yakuake onto XWayland.
* **Native Settings UI:** Adjust both offsets in pixels directly from **System Settings → Window Management → KWin Scripts** with live preview updates.

---

## Configuration

| Setting | Default | Meaning |
|---|---|---|
| Use a separate offset while a window is maximized | on | When off, the script always uses the floating offset (this was the entire behaviour of 1.1). |
| Y offset with the panel floating (px) | 46 | Yakuake's top Y while the panel floats. |
| Y offset with the panel attached (px) | 38 | Yakuake's top Y while the panel is attached to the screen edge. |

**How to find your values.** Set the floating offset first: with Yakuake open and no maximized window, nudge it until the gap is gone. Then subtract the panel's floating margin to get the attached offset—for the default Plasma panel that is **8 px**, so `46 → 38`. If you are unsure, start with the attached value exactly 8 px smaller and adjust from there.

---

## Installation

### Option 1: Install Pre-Built `.kwinscript` (Recommended)

1. Download the latest `yakuake-snap-v*.kwinscript` file from the [Releases](https://github.com/TheBigWazz/yakuake-snap/releases) page.
2. Open **System Settings** → **Window Management** → **KWin Scripts**.
3. Click **Install from File...** at the top right and select the downloaded `.kwinscript` file.
4. Enable **Yakuake Snap Position** in the list and click **Apply**.

### Option 2: Install via Terminal (`kpackagetool6`)

```bash
kpackagetool6 --type=KWin/Script -i yakuake-snap-v1.2.kwinscript
```

### Option 3: Manual build

# Manual Compilation & Installation

If you prefer not to use a pre-compiled `.kwinscript` release or the `build.sh` helper script, you can install directly from the raw source folder or manually package the `.kwinscript` archive.

## Method 1: Install Directly from Source (No Packaging Required)

`kpackagetool6` can register and install an unpacked directory directly without creating a `.kwinscript` zip file.

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/TheBigWazz/yakuake-snap.git](https://github.com/TheBigWazz/yakuake-snap.git)
   cd yakuake-snap
   ```

2. **Install the unpacked package via `kpackagetool6`:**
   ```bash
   kpackagetool6 --type=KWin/Script -i .
   ```
   *(If the script is already installed and you are updating it after pulling new commits, run `kpackagetool6 --type=KWin/Script -u .` instead.)*

3. **Enable the script:**
   Open **System Settings** → **Window Management** → **KWin Scripts**, check **Yakuake Snap Position**, and click **Apply**.

> **Updating from 1.1?** KWin keeps the already-loaded script in memory until it is restarted. After upgrading, toggle **Yakuake Snap Position** off, click **Apply**, toggle it back on and click **Apply** again so the new version is loaded.

---

## Method 2: Manually Package a `.kwinscript` File

A `.kwinscript` package is a standard ZIP archive with `metadata.json` and the `contents/` directory placed at the **root level** of the archive (not nested inside a parent folder).

1. **Clone the repository and enter the directory:**
   ```bash
   git clone [https://github.com/TheBigWazz/yakuake-snap.git](https://github.com/TheBigWazz/yakuake-snap.git)
   cd yakuake-snap
   ```

2. **Create the `.kwinscript` ZIP archive:**
   ```bash
   zip -r yakuake-snap.kwinscript metadata.json contents/
   ```

3. **Verify the archive structure:**
   ```bash
   unzip -l yakuake-snap.kwinscript
   ```
   Confirm that `metadata.json` and `contents/code/main.js` appear at the top level without a leading folder prefix.

4. **Install the generated package:**
   * **Via GUI:** Open **System Settings** → **Window Management** → **KWin Scripts** → click **Install from File...** → select `yakuake-snap.kwinscript`, enable it, and click **Apply**.
   * **Via Terminal:**
     ```bash
     kpackagetool6 --type=KWin/Script -i yakuake-snap.kwinscript
     ```

---

## Notes & Limitations

* **What triggers the switch:** a window that is maximized *vertically* (a horizontal-only maximize does not attach the panel) or fullscreen, on the same output as Yakuake. This matches when Plasma attaches a floating panel.
* **Multi-monitor:** each Yakuake window is evaluated against windows on its own output, so a maximized window on another screen does not change its offset.
* **Panels that hide themselves:** auto-hide and "dodge windows" panels behave differently from floating panels—their strut really does change. This script targets the floating-panel case; if you use a hiding panel, set both offsets to the value that works when it is visible and expect the panel to be overlapped while hidden.
* **If the panel does not attach on maximize** on your setup, turn the separate-offset option off and the script behaves exactly like 1.1.
