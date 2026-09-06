import { Router } from "express";
import { z } from "zod";
import { requireAuth, AuthedRequest } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { familyRepo, auditLogRepo } from "../db/repo";

export const familyRouter = Router();

familyRouter.get("/", requireAuth, (req: AuthedRequest, res) => {
  res.json({ members: familyRepo.listForOwner(req.user!.id) });
});

const addSchema = z.object({
  displayName: z.string().min(1).max(120),
  inviteEmail: z.string().email().optional(),
});

/** Adds a family member as PENDING - location sharing/alerts only activate
 * once that person explicitly accepts (see PATCH .../consent). Never tracks
 * anyone without their consent. */
familyRouter.post("/", requireAuth, validateBody(addSchema), (req: AuthedRequest, res) => {
  const id = familyRepo.add(req.user!.id, req.body.displayName, req.body.inviteEmail ?? null);
  auditLogRepo.insert(req.user!.id, "FAMILY_MEMBER_INVITED", { id });
  res.status(201).json({ id });
});

const consentSchema = z.object({ status: z.enum(["accepted", "declined"]) });

familyRouter.patch(
  "/:id/consent",
  requireAuth,
  validateBody(consentSchema),
  (req: AuthedRequest, res) => {
    familyRepo.setConsent(req.params.id, req.body.status);
    auditLogRepo.insert(req.user!.id, "FAMILY_CONSENT_UPDATED", { id: req.params.id, status: req.body.status });
    res.status(204).send();
  },
);

familyRouter.delete("/:id", requireAuth, (req: AuthedRequest, res) => {
  familyRepo.remove(req.params.id, req.user!.id);
  auditLogRepo.insert(req.user!.id, "FAMILY_MEMBER_REMOVED", { id: req.params.id });
  res.status(204).send();
});
