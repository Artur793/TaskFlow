import multer from "multer";
import path from "path";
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

const avatarStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(process.cwd(), "uploads/avatars");
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, `avatar-${uniqueSuffix}${ext}`);
    },
});

export const uploadAvatar = multer({ storage: avatarStorage });
export const uploadMiddleware = multer({ storage: storage });
