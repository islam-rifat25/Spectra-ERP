"use strict";

/* SPECTRA PORTABLE PRE-IMPORT STORAGE - PHASE 1
 * Packaged: data remains on the drive where Spectra.exe is installed.
 * Current workstation: explicit marker binds to the original _ERP_DATA.
 * Development: app source _ERP_DATA, never default C userData.
 * Do not load application modules until both Electron paths are set.
 */
const fs = require("node:fs");
const path = require("node:path");
const { app } = require("electron");

if (process.platform !== "win32") {
    throw new Error("SPECTRA desktop runtime requires Windows");
}
if (process.env.SPECTRA_ISOLATED_RUNTIME_TEST_ID) {
    throw new Error("Unrecognized legacy test override blocked");
}

const win = path.win32;
const fold = (p) => win.normalize(p).toLowerCase();

function ensureRealDir(folder, create) {
    if (!fs.existsSync(folder)) {
        if (!create) {
            throw new Error("Required SPECTRA directory missing: " + folder);
        }
        fs.mkdirSync(folder);
    }
    const st = fs.lstatSync(folder);
    if (!st.isDirectory() || st.isSymbolicLink()) {
        throw new Error("SPECTRA unsafe directory: " + folder);
    }
    if (fold(fs.realpathSync.native(folder)) !== fold(folder)) {
        throw new Error("SPECTRA redirected directory: " + folder);
    }
}

function checkDbFile(file) {
    if (!fs.existsSync(file)) return false;
    const st = fs.lstatSync(file);
    if (!st.isFile() || st.isSymbolicLink() ||
        fold(fs.realpathSync.native(file)) !== fold(file)) {
        throw new Error("SPECTRA unsafe DB file: " + file);
    }
    return true;
}

let dataRoot;
let storageMode;
let marker;

if (!app.isPackaged) {
    const project = win.resolve(app.getAppPath());
    dataRoot = win.join(project, "_ERP_DATA");
    storageMode = "development-project";
    ensureRealDir(project, false);
    ensureRealDir(dataRoot, false);
} else {
    const executable = win.resolve(app.getPath("exe"));
    const installDir = win.dirname(executable);
    const installParent = win.dirname(installDir);
    ensureRealDir(installParent, false);
    ensureRealDir(installDir, false);

    marker = win.join(installParent, "spectra-storage.json");
    if (fs.existsSync(marker)) {
        const stat = fs.lstatSync(marker);
        if (!stat.isFile() || stat.isSymbolicLink()) {
            throw new Error("Unsafe SPECTRA storage binding marker");
        }
        const config = JSON.parse(fs.readFileSync(marker, "utf8"));
        // Deliberately allow ONLY the exact existing-workstation layout.
        // Never interpret arbitrary filesystem paths from configuration.
        if (config.schemaVersion !== 1 ||
            config.mode !== "legacy-project" ||
            config.dataRootRelative !== "..\\_ERP_DATA") {
            throw new Error("Unsupported SPECTRA storage binding marker");
        }
        dataRoot = win.resolve(installParent, config.dataRootRelative);
        storageMode = "existing-project";
        if (fold(win.parse(dataRoot).root) !==
            fold(win.parse(executable).root)) {
            throw new Error("SPECTRA data must reside on installation drive");
        }
        ensureRealDir(dataRoot, false);
    } else {
        const candidateRoot = win.join(installParent, "Spectra ERP Data");
        if (fold(win.parse(candidateRoot).root) !==
            fold(win.parse(executable).root)) {
            throw new Error("SPECTRA data must reside on installation drive");
        }
        try {
            ensureRealDir(candidateRoot, true);
            const probeFile = win.join(
                candidateRoot,
                `.spectra-write-check-${process.pid}.tmp`
            );
            fs.writeFileSync(probeFile, "");
            fs.unlinkSync(probeFile);
            dataRoot = candidateRoot;
            storageMode = "fresh-or-existing-local";
        } catch (err) {
            const code = err && err.code;
            if (code !== "EACCES" && code !== "EPERM" && code !== "EROFS") {
                throw err;
            }
            const fallbackParent = process.env.LOCALAPPDATA
                ? win.resolve(process.env.LOCALAPPDATA)
                : app.getPath("appData");
            ensureRealDir(fallbackParent, true);
            dataRoot = win.join(fallbackParent, "Spectra ERP Data");
            ensureRealDir(dataRoot, true);
            storageMode = "local-appdata-fallback";
        }
    }
}

const userData = win.join(dataRoot, "userData");
const sessionData = win.join(dataRoot, "sessionData");
ensureRealDir(userData, storageMode !== "existing-project");
ensureRealDir(win.join(userData, "database"),
    storageMode !== "existing-project");
ensureRealDir(win.join(userData, "companies"),
    storageMode !== "existing-project");
ensureRealDir(sessionData, true);

const mainDb = win.join(userData, "database", "spectra.db");
const registryDb = win.join(userData, "companies", "company-registry.db");
const mainExists = checkDbFile(mainDb);
const registryExists = checkDbFile(registryDb);

if (storageMode === "existing-project") {
    if (!mainExists || !registryExists) {
        throw new Error("Existing G Drive database or registry missing; no auto-init");
    }
} else if (mainExists !== registryExists) {
    // Never silently replace a missing half of an existing DB pair.
    throw new Error("Partial SPECTRA database state: review required");
}

app.setPath("userData", userData);
app.setPath("sessionData", sessionData);
if (fold(app.getPath("userData")) !== fold(userData) ||
    fold(app.getPath("sessionData")) !== fold(sessionData)) {
    throw new Error("SPECTRA Electron storage verification failed");
}
process.env.SPECTRA_STORAGE_USERDATA = userData;
process.env.SPECTRA_STORAGE_SESSIONDATA = sessionData;
console.log("[SPECTRA STORAGE] PREIMPORT_STORAGE_READY");
console.log("[SPECTRA STORAGE] MODE:", storageMode);
console.log("[SPECTRA STORAGE] USER_DATA:", userData);

require("../dist-electron/main.js");
