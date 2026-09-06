import winston from "winston";
import { config } from "../config/env";

export const logger = winston.createLogger({
  level: config.nodeEnv === "production" ? "info" : "debug",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  defaultMeta: { service: "meghdoot-backend" },
  transports: [new winston.transports.Console()],
});
