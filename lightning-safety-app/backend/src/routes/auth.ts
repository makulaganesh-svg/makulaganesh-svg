import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { usersRepo } from "../db/repo";
import { signToken, requireAuth, AuthedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { authRateLimiter } from "../middleware/rateLimit";
import { auditLogRepo } from "../db/repo";
import { locationRepo } from "../db/repo";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});

authRouter.post("/register", authRateLimiter, validateBody(credentialsSchema), (req, res) => {
  const { email, password } = req.body;
  if (usersRepo.findByEmail(email)) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }
  const hash = bcrypt.hashSync(password, 12);
  const user = usersRepo.create(email, hash, "user");
  auditLogRepo.insert(user.id, "USER_REGISTERED", { email });
  const token = signToken(user);
  res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

authRouter.post("/login", authRateLimiter, validateBody(credentialsSchema), (req, res) => {
  const { email, password } = req.body;
  const user = usersRepo.findByEmail(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  auditLogRepo.insert(user.id, "USER_LOGIN");
  const token = signToken(user);
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

authRouter.get("/me", requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: req.user });
});

/** Privacy: delete my account + all associated data (location, settings, alerts, family links). */
authRouter.delete("/me", requireAuth, (req: AuthedRequest, res) => {
  auditLogRepo.insert(req.user!.id, "USER_DELETED_ACCOUNT");
  usersRepo.deleteAccount(req.user!.id);
  res.status(204).send();
});

/** Privacy: delete just my stored precise location, keep the account. */
authRouter.delete("/me/location", requireAuth, (req: AuthedRequest, res) => {
  locationRepo.delete(req.user!.id);
  auditLogRepo.insert(req.user!.id, "USER_DELETED_LOCATION");
  res.status(204).send();
});
