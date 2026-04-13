import express from "express";
import cors from "cors";
import routes from "./routes";

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json({ limit: "15mb" }));
app.use("/api", routes);

app.listen(PORT, () => {
  console.log(`Bug Report Enhancer backend running on http://localhost:${PORT}`);
});
