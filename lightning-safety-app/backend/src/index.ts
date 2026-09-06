import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import { config, assertProductionSecrets } from "./config/env";
import { logger } from "./utils/logger";
import "./db/index";
import "./db/riskSnapshot";

import { authRouter } from "./routes/auth";
import { riskRouter } from "./routes/risk";
import { warningsRouter } from "./routes/warnings";
import { alertsRouter } from "./routes/alerts";
import { settingsRouter } from "./routes/settings";
import { pushRouter } from "./routes/push";
import { placesRouter } from "./routes/places";
import { familyRouter } from "./routes/family";
import { adminRouter } from "./routes/admin";
import { healthRouter } from "./routes/health";
import { assistantRouter } from "./routes/assistant";
import { apiRateLimiter } from "./middleware/rateLimit";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler";

assertProductionSecrets();

const app = express();

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigin.split(",").map((o) => o.trim()),
    credentials: true,
  }),
);
app.use(compression());
app.use(express.json({ limit: "100kb" }));
app.use(apiRateLimiter);

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/risk", riskRouter);
app.use("/api/warnings", warningsRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/push", pushRouter);
app.use("/api/places", placesRouter);
app.use("/api/family", familyRouter);
app.use("/api/admin", adminRouter);
app.use("/api/assistant", assistantRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  logger.info(`Meghdoot backend listening on port ${config.port}`, {
    dataProvider: config.dataProvider,
    nodeEnv: config.nodeEnv,
  });
});
