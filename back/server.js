const express = require("express");
const fs = require("fs");
const path = require("path");
const ffmpeg = require("fluent-ffmpeg");
const multer = require("multer");

const app = express();
const uploadDir = path.join(__dirname, "uploads");

// Configuração do multer para armazenar os arquivos na pasta 'uploads'
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});


const upload = multer({ storage });

// Rota para upload de arquivos
app.post("/upload", upload.single("audio"), (req, res) => {
    console.log("Upload de audio feito com sucesso...");

    if (!req.file) {
        return res.status(400).json({ error: "Nenhum arquivo enviado!" });
    }

    console.log(`Arquivo recebido: ${req.file.filename}`);
    res.status(200).json({ 
        message: "Upload bem-sucedido!", 
        filename: req.file.filename 
    });
});


app.post("/merge", async (req, res) => {
    console.log("Iniciando a mesclagem dos áudios...");

    const files = fs.readdirSync(uploadDir)
        .filter(file => file.endsWith(".webm"))
        .map(file => path.join(uploadDir, file));

    if (files.length === 0) {
        return res.status(400).json({ error: "Nenhum arquivo para mesclar!" });
    }

    const convertedFiles = [];

    // Converter cada arquivo WebM para MP3
    for (const file of files) {
        const mp3File = file.replace(".webm", ".mp3");
        await new Promise((resolve, reject) => {
            ffmpeg(file)
                .output(mp3File)
                .on("end", () => {
                    convertedFiles.push(mp3File);
                    resolve();
                })
                .on("error", (err) => reject(err))
                .run();
        });
    }

    const outputFile = path.join(uploadDir, "final_output.mp3");

    // Criar um arquivo de lista para FFmpeg mesclar os áudios
    const listFilePath = path.join(uploadDir, "file-list.txt");
    const listContent = convertedFiles.map(file => `file '${file}'`).join("\n");
    fs.writeFileSync(listFilePath, listContent);

    // Mesclar os arquivos MP3
    ffmpeg()
        .input(listFilePath)
        .inputOptions(["-f concat", "-safe 0"])
        .output(outputFile)
        .on("end", () => {
            console.log("Áudio final criado com sucesso!");
            // Apagar os arquivos temporários
            [...files, ...convertedFiles, listFilePath].forEach(file => fs.unlinkSync(file));
            res.download(outputFile, "final_audio.mp3", () => fs.unlinkSync(outputFile));
        })
        .on("error", (err) => res.status(500).json({ error: err.message }))
        .run();
});

// Iniciar o servidor
app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000");
});
