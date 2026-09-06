import { randomUUID } from "node:crypto";
import { db } from "./index";
import { AlertEvent, AlertUserSettings } from "../services/alertEngine";

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  role: "user" | "admin";
  created_at: string;
  deleted_at: string | null;
}

export const usersRepo = {
  findByEmail(email: string): UserRow | undefined {
    return db.prepare("SELECT * FROM users WHERE email = ? AND deleted_at IS NULL").get(email) as
      | UserRow
      | undefined;
  },
  findById(id: string): UserRow | undefined {
    return db.prepare("SELECT * FROM users WHERE id = ? AND deleted_at IS NULL").get(id) as
      | UserRow
      | undefined;
  },
  create(email: string, passwordHash: string, role: "user" | "admin" = "user"): UserRow {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(
      "INSERT INTO users (id, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(id, email, passwordHash, role, createdAt);
    db.prepare(
      "INSERT INTO user_settings (user_id, updated_at) VALUES (?, ?)",
    ).run(id, createdAt);
    return usersRepo.findById(id)!;
  },
  /** GDPR-style deletion: removes account + all associated data. */
  deleteAccount(id: string) {
    db.prepare("DELETE FROM users WHERE id = ?").run(id);
  },
};

export const settingsRepo = {
  get(userId: string): AlertUserSettings & { language: string; units: string } {
    const row = db.prepare("SELECT * FROM user_settings WHERE user_id = ?").get(userId) as any;
    if (!row) {
      return {
        language: "en",
        units: "metric",
        alertsEnabled: true,
        nonCriticalAlertsEnabled: true,
        alertDistancePreference: "moderate",
        soundEnabled: true,
        vibrationEnabled: true,
      };
    }
    return {
      language: row.language,
      units: row.units,
      alertsEnabled: !!row.alerts_enabled,
      nonCriticalAlertsEnabled: !!row.non_critical_alerts_enabled,
      alertDistancePreference: row.alert_distance_preference,
      soundEnabled: !!row.sound_enabled,
      vibrationEnabled: !!row.vibration_enabled,
    };
  },
  update(userId: string, patch: Partial<Record<string, unknown>>) {
    const current = settingsRepo.get(userId);
    const merged = { ...current, ...patch };
    db.prepare(
      `INSERT INTO user_settings (user_id, language, units, alerts_enabled, non_critical_alerts_enabled, alert_distance_preference, sound_enabled, vibration_enabled, updated_at)
       VALUES (@userId, @language, @units, @alertsEnabled, @nonCriticalAlertsEnabled, @alertDistancePreference, @soundEnabled, @vibrationEnabled, @updatedAt)
       ON CONFLICT(user_id) DO UPDATE SET
         language=excluded.language, units=excluded.units, alerts_enabled=excluded.alerts_enabled,
         non_critical_alerts_enabled=excluded.non_critical_alerts_enabled,
         alert_distance_preference=excluded.alert_distance_preference,
         sound_enabled=excluded.sound_enabled, vibration_enabled=excluded.vibration_enabled,
         updated_at=excluded.updated_at`,
    ).run({
      userId,
      language: merged.language,
      units: merged.units,
      alertsEnabled: merged.alertsEnabled ? 1 : 0,
      nonCriticalAlertsEnabled: merged.nonCriticalAlertsEnabled ? 1 : 0,
      alertDistancePreference: merged.alertDistancePreference,
      soundEnabled: merged.soundEnabled ? 1 : 0,
      vibrationEnabled: merged.vibrationEnabled ? 1 : 0,
      updatedAt: new Date().toISOString(),
    });
    return settingsRepo.get(userId);
  },
};

export const locationRepo = {
  upsert(userId: string, lat: number, lon: number, accuracyM: number | null) {
    db.prepare(
      `INSERT INTO user_locations (user_id, lat, lon, accuracy_m, received_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET lat=excluded.lat, lon=excluded.lon, accuracy_m=excluded.accuracy_m, received_at=excluded.received_at`,
    ).run(userId, lat, lon, accuracyM, new Date().toISOString());
  },
  get(userId: string) {
    return db.prepare("SELECT * FROM user_locations WHERE user_id = ?").get(userId) as
      | { user_id: string; lat: number; lon: number; accuracy_m: number | null; received_at: string }
      | undefined;
  },
  delete(userId: string) {
    db.prepare("DELETE FROM user_locations WHERE user_id = ?").run(userId);
  },
};

export const alertsLogRepo = {
  insert(userId: string | null, event: AlertEvent) {
    db.prepare(
      `INSERT INTO alerts_log (id, user_id, kind, severity, is_critical, is_test, title, body, source, issued_at, valid_until, created_at)
       VALUES (@id, @userId, @kind, @severity, @isCritical, @isTest, @title, @body, @source, @issuedAt, @validUntil, @createdAt)`,
    ).run({
      id: event.id,
      userId,
      kind: event.kind,
      severity: event.severity,
      isCritical: event.isCritical ? 1 : 0,
      isTest: event.isTest ? 1 : 0,
      title: event.title,
      body: event.body,
      source: event.source,
      issuedAt: event.issuedAt,
      validUntil: event.validUntil,
      createdAt: event.createdAt,
    });
  },
  recent(userId: string | null, limit = 50) {
    if (userId) {
      return db
        .prepare("SELECT * FROM alerts_log WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
        .all(userId, limit);
    }
    return db.prepare("SELECT * FROM alerts_log ORDER BY created_at DESC LIMIT ?").all(limit);
  },
  count() {
    return (db.prepare("SELECT COUNT(*) as c FROM alerts_log").get() as { c: number }).c;
  },
};

export const auditLogRepo = {
  insert(actorUserId: string | null, action: string, detail?: unknown) {
    db.prepare(
      "INSERT INTO audit_log (id, actor_user_id, action, detail, created_at) VALUES (?, ?, ?, ?, ?)",
    ).run(randomUUID(), actorUserId, action, detail ? JSON.stringify(detail) : null, new Date().toISOString());
  },
  recent(limit = 100) {
    return db.prepare("SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?").all(limit);
  },
};

export const providerHealthRepo = {
  recordSuccess() {
    db.prepare(
      `UPDATE provider_health SET last_success_at = ?, consecutive_failures = 0, total_requests = total_requests + 1 WHERE id = 1`,
    ).run(new Date().toISOString());
  },
  recordFailure(reason: string) {
    db.prepare(
      `UPDATE provider_health SET last_failure_at = ?, last_failure_reason = ?, consecutive_failures = consecutive_failures + 1, total_requests = total_requests + 1, total_failures = total_failures + 1 WHERE id = 1`,
    ).run(new Date().toISOString(), reason);
  },
  get() {
    return db.prepare("SELECT * FROM provider_health WHERE id = 1").get() as {
      last_success_at: string | null;
      last_failure_at: string | null;
      last_failure_reason: string | null;
      consecutive_failures: number;
      total_requests: number;
      total_failures: number;
    };
  },
};

export const pushRepo = {
  add(userId: string, endpoint: string, p256dh: string, auth: string) {
    db.prepare(
      `INSERT INTO push_subscriptions (id, user_id, endpoint, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth`,
    ).run(randomUUID(), userId, endpoint, p256dh, auth, new Date().toISOString());
  },
  remove(endpoint: string) {
    db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").run(endpoint);
  },
  forUser(userId: string) {
    return db.prepare("SELECT * FROM push_subscriptions WHERE user_id = ?").all(userId) as Array<{
      endpoint: string;
      p256dh: string;
      auth: string;
    }>;
  },
};

export const familyRepo = {
  add(ownerUserId: string, displayName: string, inviteEmail: string | null) {
    const id = randomUUID();
    db.prepare(
      "INSERT INTO family_members (id, owner_user_id, display_name, invite_email, consent_status, created_at) VALUES (?, ?, ?, ?, 'pending', ?)",
    ).run(id, ownerUserId, displayName, inviteEmail, new Date().toISOString());
    return id;
  },
  listForOwner(ownerUserId: string) {
    return db.prepare("SELECT * FROM family_members WHERE owner_user_id = ?").all(ownerUserId);
  },
  setConsent(id: string, status: "accepted" | "declined") {
    db.prepare("UPDATE family_members SET consent_status = ? WHERE id = ?").run(status, id);
  },
  remove(id: string, ownerUserId: string) {
    db.prepare("DELETE FROM family_members WHERE id = ? AND owner_user_id = ?").run(id, ownerUserId);
  },
};
