import multer from "multer";
import fs from "fs";

// Ordner checken und erstellen (Initialisierung)
export function ensureUploadsDirectory() {
    if (!fs.existsSync("uploads")) {
        fs.mkdirSync("uploads");
        console.log("Created local uploads directory");
    }
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        ensureUploadsDirectory();
        cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + "-" + file.originalname);
    },
});

export const uploadMiddleware = multer({ storage: storage });
