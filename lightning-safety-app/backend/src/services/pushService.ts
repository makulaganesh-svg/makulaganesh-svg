import webpush from "web-push";
import { config } from "../config/env";
import { pushRepo } from "../db/repo";
import { AlertEvent } from "./alertEngine";
import { logger } from "../utils/logger";

let configured = false;
if (config.vapid.publicKey && config.vapid.privateKey) {
  webpush.setVapidDetails(config.vapid.subject, config.vapid.publicKey, config.vapid.privateKey);
  configured = true;
} else {
  logger.warn("VAPID keys not configured - push notifications are disabled (in-app alerts still work).");
}

export function isPushConfigured() {
  return configured;
}

export async function sendPushToUser(userId: string, event: AlertEvent) {
  if (!configured) return;
  const subs = pushRepo.forUser(userId);
  const payload = JSON.stringify({
    title: event.title,
    body: event.body,
    severity: event.severity,
    isCritical: event.isCritical,
    isTest: event.isTest,
  });

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
        );
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          pushRepo.remove(sub.endpoint);
        } else {
          logger.error("Push send failed", { error: err?.message });
        }
      }
    }),
  );
}
