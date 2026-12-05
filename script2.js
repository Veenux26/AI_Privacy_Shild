/* ==========================================
   PRIVACYSHIELD AI
   DOCUMENT DETECTION, MASKING & AES-256 VAULT
========================================== */

/* ==========================================
   1. GET HTML ELEMENTS
========================================== */

const tabMask = document.getElementById("tabMask");
const tabUnmask = document.getElementById("tabUnmask");
const maskPanel = document.getElementById("maskPanel");
const unmaskPanel = document.getElementById("unmaskPanel");

const fileInput = document.getElementById("fileInput");
const chooseFileBtn = document.getElementById("chooseFileBtn");
const fileInfo = document.getElementById("fileInfo");
const encryptPassword = document.getElementById("encryptPassword");
const scanBtn = document.getElementById("scanBtn");

const shieldInput = document.getElementById("shieldInput");
const chooseShieldBtn = document.getElementById("chooseShieldBtn");
const shieldFileInfo = document.getElementById("shieldFileInfo");
const decryptPassword = document.getElementById("decryptPassword");
const unmaskBtn = document.getElementById("unmaskBtn");
const unmaskError = document.getElementById("unmaskError");

const results = document.getElementById("results");
const resultsTagline = document.getElementById("resultsTagline");
const resultsTitle = document.getElementById("resultsTitle");
const scanSummary = document.getElementById("scanSummary");
const reportContainer = document.getElementById("reportContainer");
const categoryReport = document.getElementById("categoryReport");
const outputHeading = document.getElementById("outputHeading");
const maskedOutput = document.getElementById("maskedOutput");
const copyBtn = document.getElementById("copyBtn");
const downloadMaskedBtn = document.getElementById("downloadMaskedBtn");
const downloadShieldBtn = document.getElementById("downloadShieldBtn");


/* ==========================================
   2. STATE VARIABLES & CONSTANTS
========================================== */

let selectedFile = null;
let selectedShieldFile = null;
let maskedText = "";
let originalText = "";
let encryptedVaultPayload = null;
let isUnmaskedView = false;

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

const allowedExtensions = [
    "txt", "pdf", "docx", "xlsx", "xls",
    "csv", "jpg", "jpeg", "png", "webp"
];


/* ==========================================
   3. PDF.JS WORKER CONFIGURATION
========================================== */

if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cloudflare.com";
}


/* ==========================================
   4. WORKSPACE TABS & PASSWORD TOGGLES
========================================== */

tabMask.addEventListener("click", () => {
    tabMask.classList.add("active");
    tabUnmask.classList.remove("active");
    maskPanel.hidden = false;
    unmaskPanel.hidden = true;
    results.hidden = true;
});

tabUnmask.addEventListener("click", () => {
    tabUnmask.classList.add("active");
    tabMask.classList.remove("active");
    unmaskPanel.hidden = false;
    maskPanel.hidden = true;
    results.hidden = true;
    unmaskError.hidden = true;
});

document.querySelectorAll(".toggle-pass-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        const targetInput = document.getElementById(btn.dataset.target);
        if (!targetInput) return;

        if (targetInput.type === "password") {
            targetInput.type = "text";
            btn.textContent = "Hide";
        } else {
            targetInput.type = "password";
            btn.textContent = "Show";
        }
    });
});


/* ==========================================
   5. SELECT DOCUMENT (MASKING) & DRAG-DROP
========================================== */

chooseFileBtn.addEventListener("click", () => {
    fileInput.click();
});

fileInput.addEventListener("change", () => {
    handleDocumentSelection(fileInput.files[0]);
});

maskPanel.addEventListener("dragover", event => {
    event.preventDefault();
    maskPanel.style.borderColor = "var(--blue)";
});

maskPanel.addEventListener("dragleave", () => {
    maskPanel.style.borderColor = "";
});

maskPanel.addEventListener("drop", event => {
    event.preventDefault();
    maskPanel.style.borderColor = "";
    if (event.dataTransfer.files.length > 0) {
        handleDocumentSelection(event.dataTransfer.files[0]);
    }
});

function handleDocumentSelection(file) {
    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!allowedExtensions.includes(extension)) {
        alert("This file format is not supported.");
        resetFile();
        return;
    }

    if (file.size > MAX_FILE_SIZE) {
        alert("File is too large. Maximum size is 20 MB.");
        resetFile();
        return;
    }

    selectedFile = file;
    encryptedVaultPayload = null;

    fileInfo.textContent =
        "Selected: " + file.name + " (" + (file.size / (1024 * 1024)).toFixed(2) + " MB)";

    scanBtn.disabled = false;
    results.hidden = true;
    scanSummary.textContent = "";
    categoryReport.replaceChildren();
    maskedOutput.value = "";
}

function resetFile() {
    selectedFile = null;
    encryptedVaultPayload = null;
    fileInput.value = "";
    fileInfo.textContent = "No document selected";
    scanBtn.disabled = true;
}


/* ==========================================
   6. SELECT VAULT FILE (.SHIELD FOR UNMASKING)
========================================== */

chooseShieldBtn.addEventListener("click", () => {
    shieldInput.click();
});

shieldInput.addEventListener("change", () => {
    const file = shieldInput.files[0];
    if (!file) return;

    selectedShieldFile = file;
    shieldFileInfo.textContent = "Vault Loaded: " + file.name;
    unmaskBtn.disabled = false;
    unmaskError.hidden = true;
    results.hidden = true;
});


/* ==========================================
   7. EXTRACT TEXT FROM DOCUMENT
========================================== */

async function extractText(file) {
    const extension = file.name.split(".").pop().toLowerCase();

    if (extension === "txt") {
        return await file.text();
    }

    if (["csv", "xlsx", "xls"].includes(extension)) {
        if (!window.XLSX) {
            throw new Error("Excel/CSV reader library is not loaded.");
        }
        const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
        return workbookToText(workbook);
    }

    if (extension === "docx") {
        if (!window.mammoth) {
            throw new Error("Word reader library is not loaded.");
        }
        const result = await mammoth.extractRawText({
            arrayBuffer: await file.arrayBuffer()
        });
        return result.value;
    }

    if (extension === "pdf") {
        return await extractPDF(file);
    }

    if (["jpg", "jpeg", "png", "webp"].includes(extension)) {
        return await extractImageText(file);
    }

    throw new Error("Unsupported document format.");
}

function workbookToText(workbook) {
    let completeText = "";
    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const sheetText = XLSX.utils.sheet_to_csv(sheet);
        completeText += "\nSHEET: " + sheetName + "\n" + sheetText + "\n";
    });
    return completeText;
}

async function extractPDF(file) {
    if (!window.pdfjsLib) {
        throw new Error("PDF reader library is not loaded.");
    }

    const pdfData = new Uint8Array(await file.arrayBuffer());
    const pdf = await pdfjsLib.getDocument({ data: pdfData }).promise;
    let completeText = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        scanSummary.textContent =
            "Reading PDF page " + pageNumber + " of " + pdf.numPages + "...";

        const page = await pdf.getPage(pageNumber);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(" ");

        if (pageText.trim().length < 30 && window.Tesseract) {
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);

            const context = canvas.getContext("2d");
            await page.render({ canvasContext: context, viewport: viewport }).promise;

            const imageBlob = await new Promise(resolve => {
                canvas.toBlob(resolve, "image/png");
            });

            if (imageBlob) {
                const ocrResult = await Tesseract.recognize(imageBlob, "eng");
                completeText += "\nPAGE " + pageNumber + " (OCR):\n" + ocrResult.data.text;
            }

            canvas.width = 0;
            canvas.height = 0;
        } else {
            completeText += "\nPAGE " + pageNumber + ":\n" + pageText;
        }
    }

    return completeText;
}

async function extractImageText(file) {
    if (!window.Tesseract) {
        throw new Error("OCR library is not loaded.");
    }

    scanSummary.textContent = "Reading text from image. Please wait...";

    const result = await Tesseract.recognize(file, "eng", {
        logger: message => {
            if (message.status === "recognizing text") {
                const percentage = Math.round(message.progress * 100);
                scanSummary.textContent = "Reading image: " + percentage + "%";
            }
        }
    });

    return result.data.text;
}


/* ==========================================
   8. SENSITIVE INFORMATION DETECTION & MASKING
========================================== */

function detectAndMaskData(text) {
    const patterns = [
        {
            type: "Email Address",
            regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
            prefix: "EMAIL"
        },
        {
            type: "Indian Phone Number",
            regex: /(?<!\d)(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)/g,
            prefix: "PHONE"
        },
        {
            type: "Aadhaar Number",
            regex: /\b(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})\b/g,
            prefix: "AADHAAR"
        },
        {
            type: "PAN Card",
            regex: /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/g,
            prefix: "PAN"
        },
        {
            type: "Credit / Debit Card",
            regex: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
            prefix: "CARD"
        },
        {
            type: "UPI ID",
            regex: /\b[a-zA-Z0-9.\-_]{2,256}@(?:okaxis|okhdfcbank|okicici|oksbi|ybl|paytm|upi|ibl|axl)\b/gi,
            prefix: "UPI"
        },
        {
            type: "IPv4 Address",
            regex: /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b/g,
            prefix: "IP"
        }
    ];

    let processedText = text;
    const categoryCounts = {};
    let totalMatches = 0;

    patterns.forEach(({ type, regex, prefix }) => {
        let count = 0;
        const valueToToken = new Map();

        processedText = processedText.replace(regex, match => {
            const normalized = match.trim();
            if (!valueToToken.has(normalized)) {
                count++;
                totalMatches++;
                valueToToken.set(normalized, "[" + prefix + "_" + count + "]");
            }
            return valueToToken.get(normalized);
        });

        if (count > 0) {
            categoryCounts[type] = count;
        }
    });

    return { processedText, categoryCounts, totalMatches };
}


/* ==========================================
   9. AES-256-GCM ENCRYPTION & DECRYPTION ENGINE
========================================== */

function bufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function base64ToBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

async function deriveEncryptionKey(password, salt) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt,
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
    );
}

async function encryptDocument(plainText, maskedContent, password, fileName) {
    const encoder = new TextEncoder();
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveEncryptionKey(password, salt);

    const ciphertext = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        encoder.encode(plainText)
    );

    const vaultObject = {
        app: "PrivacyShield AI",
        version: "1.0",
        algorithm: "AES-256-GCM + PBKDF2-SHA256",
        originalFileName: fileName,
        createdAt: new Date().toISOString(),
        salt: bufferToBase64(salt),
        iv: bufferToBase64(iv),
        maskedPreview: maskedContent,
        ciphertext: bufferToBase64(ciphertext)
    };

    return JSON.stringify(vaultObject, null, 2);
}

async function decryptDocument(vaultJsonString, password) {
    const vault = JSON.parse(vaultJsonString);

    if (!vault.salt || !vault.iv || !vault.ciphertext) {
        throw new Error("Invalid .shield vault file structure.");
    }

    const salt = base64ToBuffer(vault.salt);
    const iv = base64ToBuffer(vault.iv);
    const ciphertext = base64ToBuffer(vault.ciphertext);
    const key = await deriveEncryptionKey(password, salt);

    const decryptedBuffer = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv },
        key,
        ciphertext
    );

    const decoder = new TextDecoder();
    return {
        restoredText: decoder.decode(decryptedBuffer),
        originalFileName: vault.originalFileName || "restored_document.txt"
    };
}


/* ==========================================
   10. SCAN, MASK & ENCRYPT BUTTON HANDLER
========================================== */

scanBtn.addEventListener("click", async () => {
    if (!selectedFile) return;

    const password = encryptPassword.value.trim();
    if (!password) {
        alert("Please set a Vault Password so you can unmask your document later!");
        encryptPassword.focus();
        return;
    }

    scanBtn.disabled = true;
    scanBtn.textContent = "Scanning & Encrypting...";
    results.hidden = false;
    reportContainer.hidden = false;
    isUnmaskedView = false;
    categoryReport.replaceChildren();
    maskedOutput.value = "";
    results.scrollIntoView({ behavior: "smooth" });

    try {
        originalText = await extractText(selectedFile);

        if (!originalText || !originalText.trim()) {
            throw new Error("No readable text found in this document.");
        }

        const { processedText, categoryCounts, totalMatches } = detectAndMaskData(originalText);
        maskedText = processedText;

        encryptedVaultPayload = await encryptDocument(
            originalText,
            maskedText,
            password,
            selectedFile.name
        );

        const entries = Object.entries(categoryCounts);
        if (entries.length === 0) {
            const emptyCard = document.createElement("div");
            emptyCard.className = "category-card";
            emptyCard.innerHTML = "<h4>Status</h4><p>0 PII Found</p>";
            categoryReport.appendChild(emptyCard);
        } else {
            entries.forEach(([label, count]) => {
                const card = document.createElement("div");
                card.className = "category-card";
                card.innerHTML = "<h4>" + label + "</h4><p>" + count + "</p>";
                categoryReport.appendChild(card);
            });
        }

        resultsTagline.textContent = "SCAN & ENCRYPTION COMPLETE";
        resultsTitle.textContent = "Your Privacy Report";
        scanSummary.textContent =
            "Detected and masked " + totalMatches + " sensitive item(s). Original data locked with AES-256.";
        outputHeading.textContent = "Masked Document (Safe to Share)";
        maskedOutput.value = maskedText;

        downloadMaskedBtn.textContent = "Download Protected Document (.txt)";
        downloadShieldBtn.hidden = false;

    } catch (error) {
        scanSummary.textContent = "Error: " + error.message;
        downloadShieldBtn.hidden = true;
    } finally {
        scanBtn.disabled = false;
        scanBtn.textContent = "Scan, Mask & Encrypt";
    }
});


/* ==========================================
   11. UNMASK / DECRYPT BUTTON HANDLER
========================================== */

unmaskBtn.addEventListener("click", async () => {
    if (!selectedShieldFile) return;

    const password = decryptPassword.value.trim();
    if (!password) {

unmaskError.textContent = "Please enter the vault password to decrypt.";
unmaskError.hidden = false;
decryptPassword.focus();
return;
}
unmaskBtn.disabled = true;
unmaskBtn.textContent = "Decrypting...";
unmaskError.hidden = true;
try {
const vaultContent = await selectedShieldFile.text();
const { restoredText, originalFileName } = await decryptDocument(vaultContent, password);
isUnmaskedView = true;
originalText = restoredText;
results.hidden = false;
reportContainer.hidden = true;
downloadShieldBtn.hidden = true;
resultsTagline.textContent = "DECRYPTION SUCCESSFUL";
resultsTitle.textContent = "Unmasked Original Document";
scanSummary.textContent = 'Successfully restored "' + originalFileName + '".';
outputHeading.textContent = "Original Unmasked Content";
maskedOutput.value = restoredText;
downloadMaskedBtn.textContent = "Download Unmasked Document (.txt)";
results.scrollIntoView({ behavior: "smooth" });
} catch (error) {
unmaskError.textContent =
"Decryption failed: Incorrect password or corrupted .shield file.";
unmaskError.hidden = false;
} finally {
unmaskBtn.disabled = false;
unmaskBtn.textContent = "Decrypt & Unmask Document";
}
});
/* ==========================================
12. COPY & DOWNLOAD HANDLERS
========================================== */
copyBtn.addEventListener("click", async () => {
if (!maskedOutput.value) return;
await navigator.clipboard.writeText(maskedOutput.value);
const prevText = copyBtn.textContent;
copyBtn.textContent = "Copied!";
setTimeout(() => {
copyBtn.textContent = prevText;
}, 2000);
});
downloadMaskedBtn.addEventListener("click", () => {
const content = maskedOutput.value;
if (!content) return;
const baseName = selectedFile
? selectedFile.name.replace(/.[^/.]+$/, "")
: "document";
const suffix = isUnmaskedView ? "_unmasked.txt" : "_masked.txt";
triggerDownload(content, baseName + suffix, "text/plain;charset=utf-8");
});
downloadShieldBtn.addEventListener("click", () => {
if (!encryptedVaultPayload || !selectedFile) return;
const baseName = selectedFile.name.replace(/.[^/.]+$/, "");
triggerDownload(encryptedVaultPayload, baseName + ".shield", "application/json");
});
function triggerDownload(content, filename, mimeType) {
const blob = new Blob([content], { type: mimeType });
const url = URL.createObjectURL(blob);
const link = document.createElement("a");
link.href = url;
link.download = filename;
document.body.appendChild(link);
link.click();
link.remove();
URL.revokeObjectURL(url);
}
