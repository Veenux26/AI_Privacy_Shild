

# 🛡️ PrivacyShield AI

**Your Data. Your Control.**

**PrivacyShield AI** is a zero-trust, 100% client-side document redaction and reversible encryption tool. It scans documents and images directly inside your browser to detect and mask sensitive Personally Identifiable Information (PII) before you share them with AI chatbots or LLMs—while locking your original document in an **AES-256-GCM** encrypted `.shield` vault so only you can unmask it later.

🌐 **Live Demo:**[https://veenux26.github.io/AI_Privacy_Shild/]

---

## ✨ Key Features

* **100% Client-Side Processing:** Files are parsed, masked, and encrypted locally in browser memory. Zero data is ever uploaded to any external server.
* **Multi-Format Document & OCR Support:**
  * **Text & Spreadsheets:** `.txt`, `.csv`, `.xlsx`, `.xls` (powered by SheetJS)
  * **Word Documents:** `.docx` (powered by Mammoth.js)
  * **PDF Documents & Scanned Pages:** `.pdf` with automatic OCR fallback (powered by PDF.js + Tesseract.js)
  * **Images:** `.jpg`, `.jpeg`, `.png`, `.webp` (powered by Tesseract.js OCR)
* **Smart PII Detection & Consistent Tokenization:** Automatically detects and replaces sensitive identifiers with context-preserving placeholders (e.g., `[EMAIL_1]`, `[PHONE_1]`, `[AADHAAR_1]`):
  * Email Addresses
  * Indian Phone Numbers (`+91` / 10-digit mobile)
  * Aadhaar Numbers
  * PAN Card Numbers
  * Credit / Debit Card Numbers
  * UPI IDs
  * IPv4 Addresses
* **Reversible AES-256-GCM Encryption Vault (`.shield`):**
  * Derives a 256-bit cryptographic key from your secret passphrase using **PBKDF2-SHA256** (`100,000` iterations + random 16-byte salt & 12-byte IV) via the native **Web Crypto API**.
  * Exports a portable `.shield` vault file alongside your redacted `.txt` file.
  * Built-in **Unmask (.shield Vault)** tab lets you decrypt and restore your original content anytime with your password.

---

## 🗂️ Project Structure

```text
AI_Privacy_Shild/
├── index.html      # Main UI (Hero, Mask & Unmask Workspace, Privacy Report)
├── style2.css      # Responsive light-mode styling
├── script2.js      # File parsers, PII regex engine, and Web Crypto AES-256 vault
└── README.md       # Project documentation
```

---

## 🔄 How It Works

1. **Upload:** Select or drag-and-drop a document or scanned image into the **Mask & Encrypt** tab.
2. **Set Vault Password:** Enter a secret passphrase used to derive your encryption key.
3. **Scan, Mask & Encrypt:**
   * Extracts text (running OCR automatically if a PDF or image has no selectable text).
   * Replaces detected PII with consistent tokens (`[AADHAAR_1]`, `[PAN_1]`, etc.) and generates a summary report.
   * Encrypts the original text using **AES-256-GCM** into a `.shield` JSON vault.
4. **Share or Unmask:**
   * Share the downloaded `_masked.txt` safely with AI tools.
   * Whenever you need the original text back, switch to the **Unmask (.shield Vault)** tab, upload your `.shield` file, and enter your password.

---

## 🛠️ Tech Stack

* **Frontend:** HTML5, CSS3 (Responsive Grid & Flexbox), Vanilla JavaScript (ES6+)
* **Cryptography:** Native Browser Web Crypto API (`PBKDF2` + `AES-GCM 256-bit`)
* **Document & OCR Libraries:**
  * [PDF.js](https://github.io)
  * [Mammoth.js](https://github.com)
  * [SheetJS (xlsx)](https://sheetjs.com)
  * [Tesseract.js](https://projectnaptha.com)

---

## ⚠️ Disclaimer

This tool is built as a client-side privacy prototype. Always review the masked output before sharing highly confidential documents, and store your `.shield` vault password safely—because encryption is zero-knowledge, lost passwords cannot be recovered.

---

## 👨‍💻 Author & Ownership

Built and designed from scratch by **Satyam Kumar** ([@Veenux26](https://github.com)).  
© 2026 PrivacyShield AI. All rights reserved.
