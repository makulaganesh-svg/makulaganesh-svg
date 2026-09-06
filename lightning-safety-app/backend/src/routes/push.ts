import { Router } from "express";
import { z } from "zod";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { pushRepo } from "../db/repo";
import { config } from "../config/env";
import { isPushConfigured } from "../services/pushService";

export const pushRouter = Router();

pushRouter.get("/vapid-public-key", (_req, res) => {
  res.json({ publicKey: config.vapid.publicKey || null, configured: isPushConfigured() });
});

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string(), auth: z.string() }),
});

pushRouter.post("/subscribe", requireAuth, validateBody(subscribeSchema), (req: AuthedRequest, res) => {
  const { endpoint, keys } = req.body;
  pushRepo.add(req.user!.id, endpoint, keys.p256dh, keys.auth);
  res.status(201).json({ ok: true });
});

const unsubscribeSchema = z.object({ endpoint: z.string().url() });

pushRouter.post("/unsubscribe", requireAuth, validateBody(unsubscribeSchema), (req, res) => {
  pushRepo.remove(req.body.endpoint);
  res.status(204).send();
});
