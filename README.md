# FocusVault

**A calm, local-first daily focus system built around the Rule of 3, gentle capacity awareness, and guilt-free daily closure.**

[![Live PWA](https://img.shields.io/badge/Web_%26_Mobile_PWA-Live_on_Vercel-1ed760?style=for-the-badge&logo=vercel&logoColor=white)](https://focus-vault-ten.vercel.app)
[![Latest Release](https://img.shields.io/badge/Desktop_App-Download_v1.0.1-121212?style=for-the-badge&logo=github&logoColor=white)](https://github.com/Madhuka-Fernando/focus-vault/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

---

## Install & Use

### 1. Desktop App (macOS & Windows)

Download the native desktop installer (includes the **Always-On-Top Floating Mini-Bar**) from the [Latest GitHub Release](https://github.com/Madhuka-Fernando/focus-vault/releases/latest):

- **macOS (Apple Silicon):** Download `FocusVault_1.0.1_aarch64.dmg`, open it, and drag **FocusVault** into **Applications**.
  > **First-launch note:** Since this open-source build is unsigned, if macOS displays an unidentified developer prompt, right-click **FocusVault** in Applications and choose **Open**.
- **Windows (x64):** Download `FocusVault_1.0.1_x64-setup.exe` (or `.msi`) and run the installer.
  > **First-launch note:** If Windows SmartScreen appears, click **More info → Run anyway**.

### 2. Web & Mobile PWA (iOS / Android / Browser)

Open **[focus-vault-ten.vercel.app](https://focus-vault-ten.vercel.app)** in your browser:

- **iPhone (Safari / Chrome):** Tap **Share → Add to Home Screen**.
- **Android / Desktop Chrome:** Tap **Install App** from the browser address bar or menu.

---

## Screenshots

<table>
  <tr>
    <td colspan="2" align="center">
      <strong>Desktop View</strong><br /><br />
      <img src="public/screenshots/desktop.png" alt="Desktop View" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <strong>Floating Mini-Bar</strong><br /><br />
      <img src="public/screenshots/minibar.png" alt="Floating Mini-Bar" width="320" />
    </td>
    <td width="50%" align="center" valign="top">
      <strong>Mobile PWA</strong><br /><br />
      <img src="public/screenshots/mobile.png" alt="Mobile PWA" width="220" />
    </td>
  </tr>
</table>

---

## Core Features

- **Rule of 3 & Soft Capacity:** Plan up to **3 main priorities** per day with a visual capacity bar (`4.5h` soft cap) to prevent over-committing and burnout.
- **Idea Vault:** Capture distracting thoughts and future tasks in a zero-pressure backlog without derailing today's focus.
- **Always-On-Top Floating Mini-Bar (Desktop):** Shrink the Tauri window into a compact pinned bar that floats above your IDE, browser, or notes while you work.
- **30-Second Daily Check-In & Stats:** End the day with a quick reflection and track completion patterns without streak-anxiety.
- **100% Local-First & Private:** All data lives locally in your browser/app (`IndexedDB`), works completely offline, and supports **JSON Export / Import** for cross-device backups.

---

## Tech Stack

| Layer               | Technologies                                                                              |
| :------------------ | :---------------------------------------------------------------------------------------- |
| **Frontend & PWA**  | Next.js, TypeScript, Tailwind CSS, Service Worker (`manifest.json`)                       |
| **Desktop Wrapper** | Tauri (Rust) with native window resizing & always-on-top controls                         |
| **Local Storage**   | IndexedDB (`FocusVaultDB`) with JSON Export/Import portability                            |
| **CI/CD & Hosting** | Vercel (Web/PWA) & GitHub Actions (automated macOS `.dmg` & Windows `.exe`/`.msi` builds) |

---

## Local Development

```bash
# 1. Clone the repository
git clone [https://github.com/Madhuka-Fernando/focus-vault.git](https://github.com/Madhuka-Fernando/focus-vault.git)
cd focus-vault

# 2. Install dependencies
npm install

# 3. Run the web app in development mode
npm run dev

# 4. Run the Tauri desktop app in development mode
npm run tauri dev
```

---

## License

Released under the [MIT License](LICENSE) © 2026 **Madhuka Fernando**.
