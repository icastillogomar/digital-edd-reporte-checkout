import express from "express";
import cors from "cors";
import multer from "multer";
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parseCheckoutLogs } from "./parser.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 4000;

// Configuración de middlewares
app.use(cors());
// Incrementar límite de tamaño para JSON payloads just in case
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Configurar multer para almacenar en memoria temporalmente
const storage = multer.memoryStorage();
const upload = multer({ 
    storage,
    limits: { fileSize: 100 * 1024 * 1024 } // límite de 100MB
});

// Ruta 1: Obtener métricas por defecto
app.get("/api/default-metrics", async (req, res) => {
    try {
        const defaultFilePath = path.join(__dirname, "default_metrics.json");
        const defaultData = await fs.readFile(defaultFilePath, "utf-8");
        const parsedData = JSON.parse(defaultData);
        res.json(parsedData);
    } catch (error) {
        console.error("Error al leer default_metrics.json:", error);
        res.status(500).json({ 
            error: "Error interno del servidor", 
            message: "No se pudieron cargar las métricas predeterminadas." 
        });
    }
});

// Ruta 2: Cargar un nuevo log de checkout y analizarlo dinámicamente
app.post("/api/upload", upload.single("file"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "Petición incorrecta", message: "Debe subir un archivo." });
        }

        console.log(`[Checkout Service] Procesando archivo cargado: ${req.file.originalname} (${(req.file.size / 1024 / 1024).toFixed(2)} MB)`);
        
        // Decodificar el buffer a string
        const fileContent = req.file.buffer.toString("utf-8");
        
        // Parsear a objeto JSON
        let logsArray;
        try {
            logsArray = JSON.parse(fileContent);
        } catch (jsonError) {
            console.error("Error al parsear el JSON subido:", jsonError);
            return res.status(400).json({ 
                error: "Formato de archivo inválido", 
                message: "El archivo subido no contiene un formato JSON válido." 
            });
        }

        // Ejecutar el motor de análisis en tiempo real
        const analyzedResults = parseCheckoutLogs(logsArray);
        
        console.log(`[Checkout Service] Procesado exitoso para ${analyzedResults.summary.total_logs} registros!`);
        res.json(analyzedResults);

    } catch (error) {
        console.error("Error crítico durante el análisis de logs:", error);
        res.status(500).json({ 
            error: "Falla interna de analítica", 
            message: error.message || "Ocurrió un error inesperado al procesar los logs." 
        });
    }
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`🚀 SERVIDOR DE ANALÍTICA CORRIENDO EN PUERTO: ${PORT}`);
    console.log(`🔗 API de Métricas de Checkout lista en http://localhost:${PORT}`);
    console.log(`=======================================================`);
});
