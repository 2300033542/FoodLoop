import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({ actor = null, actorRole = 'system', action, entityType, entityId = null, metadata = {} }) {
  try {
    await ActivityLog.create({
      actor,
      actorRole,
      action,
      entityType,
      entityId,
      metadata,
    });
  } catch {
    // Activity logging should not crash primary user workflows
  }
}
