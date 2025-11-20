const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const fs = require("fs");
const path = require("path");

console.log('resourcesPath =', process.resourcesPath);

// ** المسار الموحد الموثوق به بعد التجميع **: (resourcesPath/fonts/AL-Battar.ttf)
const alBattarCheckPath = path.join(process.resourcesPath, 'fonts', 'AL-Battar.ttf');
console.log('exists AL-Battar (Final Unified Path):', fs.existsSync(alBattarCheckPath));

// ----- إنشاء نافذة التطبيق ----
function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        icon: path.join(__dirname, "assets", "elnesr.png"),
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    // --- حقن CSS لتعريف الخطوط بمسارها المطلق بعد التجميع ---
    win.webContents.on("did-finish-load", () => {
        // تحديد المسار المطلق لكلا الخطين (كلاهما الآن في مجلد "fonts/" ضمن الموارد)
        const alBattarPath = path.join(process.resourcesPath, 'fonts', 'AL-Battar.ttf').replace(/\\/g, '/');
        const cairoPath = path.join(process.resourcesPath, 'fonts', 'Cairo.ttf').replace(/\\/g, '/');

        // حقن تعريفات CSS
        win.webContents.insertCSS(`
        /* تعريف خط Cairo */
        @font-face {
            font-family: 'Cairo';
            src: url('file://${cairoPath}') format('truetype');
            font-weight: normal;
            font-style: normal;
        }
        
        /* تعريف خط AL-Battar */
        @font-face {
            font-family: 'AL-Battar';
            src: url('file://${alBattarPath}') format('truetype');
            font-weight: normal;
            font-style: normal;
        }
        
        /* تطبيق Cairo */
        .footer-director {
            font-family: 'Cairo', sans-serif !important;
        }
        /* تطبيق AL-Battar */
        .font-reem {
            font-family: 'AL-Battar', sans-serif !important;
        }
    `);
    });
    // -----------------------------------------------

    win.loadFile("certificate_a4_print.html");

    return win;
}

// -----------------------------------------------------------
// ---  IPC لحفظ ملف PDF  ---
// -----------------------------------------------------------
ipcMain.handle('save-pdf', async(event, ownerName) => {
    const senderWin = BrowserWindow.fromWebContents(event.sender);

    let defaultFileName = ownerName ? `${ownerName}_شهادة.pdf` : "شهادة.pdf";

    const { canceled, filePath } = await dialog.showSaveDialog(senderWin, {
        defaultPath: path.join(app.getPath("desktop"), defaultFileName),
        filters: [{ name: "PDF", extensions: ["pdf"] }]
    });

    if (canceled || !filePath) return { canceled: true };

    try {
        const data = await senderWin.webContents.printToPDF({
            printBackground: true,
            landscape: false,
            marginsType: 1
        });
        fs.writeFileSync(filePath, data);
        return { canceled: false, filePath };
    } catch (err) {
        console.error("printToPDF error:", err);
        return { canceled: true, error: err.message };
    }
});

// -----------------------------------------------------------
// ----- تشغيل التطبيق ----
// -----------------------------------------------------------
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

// إغلاق التطبيق عند غلق كل النوافذ (عدا macOS)
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});