import express from "express";
import cors from "cors";
import axios from "axios";

type LD = {
  id: number;
  filmName: string;
  rotationType: "CAV" | "CLV";
  region: string;
  lengthMinutes: number;
  videoFormat: "NTSC" | "PAL";
};

const validateData = (req: any, res: any, next: any) => {
  const data = req.body;

  if (typeof data !== "object" || data === null) {
    return res.status(400).json({ error: "No es JSON" });
  }

  const errors: string[] = [];
  const atributosRequeridos = ["id", "filmName", "rotationType", "region", "lengthMinutes", "videoFormat"];

  if (req.method !== "PUT") {
    atributosRequeridos.forEach((field) => {
      if (!(field in data)) {
        errors.push("Falta el campo " + field);
      }
    });
    if (errors.length > 0) {
      return res.status(400).json({ error: "Datos incompletos", details: errors });
    }
  }

  if ("id" in data && typeof data.id !== "number") errors.push("El campo 'id' debe ser un número");

  if ("filmName" in data && (typeof data.filmName !== "string" || data.filmName.trim() === ""))
    errors.push("El campo 'filmName' debe ser una cadena de texto no vacía");

  if ("region" in data && (typeof data.region !== "string" || data.region.trim() === ""))
    errors.push("El campo 'region' debe ser una cadena de texto no vacía");

  if ("lengthMinutes" in data && (typeof data.lengthMinutes !== "number" || data.lengthMinutes <= 0))
    errors.push("El campo 'lengthMinutes' debe ser un número mayor que 0");

  if ("rotationType" in data && !["CAV", "CLV"].includes(data.rotationType))
    errors.push("rotationType debe ser 'CAV' o 'CLV'");
  
  if ("videoFormat" in data && !["NTSC", "PAL"].includes(data.videoFormat))
    errors.push("videoFormat debe ser 'NTSC' o 'PAL'");

  if (errors.length > 0) {
    return res.status(400).json({ error: "Datos inválidos", details: errors });
  }

  next();
};

let discs: LD[] = [
  { id: 1, filmName: "Interstellar", rotationType: "CAV", region: "MAD", lengthMinutes: 181, videoFormat: "NTSC" },
  { id: 2, filmName: "Inception", rotationType: "CLV", region: "LON", lengthMinutes: 149, videoFormat: "PAL" },
  { id: 3, filmName: "Dark Knight", rotationType: "CLV", region: "LON", lengthMinutes: 121, videoFormat: "PAL" },
];

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

app.get("/discs", (req, res) => {
  res.json(discs);
});

app.get("/discs/:id", (req, res) => {
  const id = Number(req.params.id);
  const disc = discs.find((d) => d.id === id);
  return disc ? res.json(disc) : res.status(404).json({ error: "Disco no encontrado" });
});

app.post("/discs", validateData, (req, res) => {
  const newDisc: LD = { id: Date.now(), ...req.body };
  discs.push(newDisc);
  res.status(201).json(newDisc);
});

app.put("/discs/:id", validateData, (req, res) => {
  const id = Number(req.params.id);
  const index = discs.findIndex((d) => d.id === id);
  if (index === -1) return res.status(404).json({ error: "Disco no encontrado" });
  discs[index] = { ...discs[index], ...req.body, id };
  res.json({ message: "Disco actualizado correctamente", disc: discs[index] });
});

app.delete("/discs/:id", (req, res) => {
  const id = Number(req.params.id);
  const exists = discs.some((d) => d.id === id);
  if (!exists) return res.status(404).json({ error: "Disco no encontrado" });
  discs = discs.filter((d) => d.id !== id);
  res.json({ message: "Disco eliminado correctamente" });
});

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const testApi = async () => {
  await delay(1000);
  const baseURL = "http://localhost:" + port;
  try {
    const initial = await axios.get<LD[]>(baseURL + "/discs");
    console.log("Lista inicial:", initial.data);

    const toCreate = {
      id: Date.now(),
      filmName: "Dunkink",
      rotationType: "CLV",
      region: "BER",
      lengthMinutes: 171,
      videoFormat: "PAL",
    };
    const created = await axios.post<LD>(baseURL + "/discs", toCreate);
    console.log("Disco creado:", created.data);

    const updated = await axios.put<{ message: string; disc: LD }>(
      baseURL + "/discs/" + created.data.id,
      { filmName: "Dunkirk", lengthMinutes: 106 }
    );
    console.log("Disco actualizado:", updated.data);

    await axios.delete(baseURL + "/discs/" + created.data.id);
    console.log("Disco eliminado correctamente");
  } catch (err: any) {
    console.error("Error en test:", err.response?.data || err.message);
  }
};

app.listen(port, async () => {
  console.log("Servidor iniciado en http://localhost:" + port);
  await testApi();
});
