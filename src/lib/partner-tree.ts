import { prisma } from "./prisma";

/**
 * Checks if setting `candidateParentId` as the parent of `partnerId` would create a cycle.
 */
export async function wouldCreateCycle(
  partnerId: string,
  candidateParentId: string | null | undefined
): Promise<boolean> {
  if (!candidateParentId) return false;
  if (candidateParentId === partnerId) return true;

  const allPartners = await prisma.partner.findMany({
    select: { id: true, parentPartnerId: true },
  });
  const parentMap = new Map<string, string | null>();
  for (const p of allPartners) {
    parentMap.set(p.id, p.parentPartnerId);
  }

  let current: string | null | undefined = candidateParentId;
  const visited = new Set<string>();
  while (current) {
    if (current === partnerId) return true;
    if (visited.has(current)) return true;
    visited.add(current);
    current = parentMap.get(current);
  }
  return false;
}

/**
 * Calculates hierarchy level from parentPartnerId (1 = root partner).
 */
export async function computePartnerLevel(
  parentPartnerId: string | null | undefined
): Promise<number> {
  if (!parentPartnerId) return 1;
  const parent = await prisma.partner.findUnique({
    where: { id: parentPartnerId },
    select: { level: true },
  });
  return parent ? parent.level + 1 : 1;
}

/**
 * Recomputes levels for all descendants of a partner after reparenting.
 */
export async function syncDescendantLevels(rootPartnerId: string, rootLevel: number) {
  const allPartners = await prisma.partner.findMany({
    select: { id: true, parentPartnerId: true },
  });
  const childrenMap = new Map<string, string[]>();
  for (const p of allPartners) {
    if (p.parentPartnerId) {
      const list = childrenMap.get(p.parentPartnerId) ?? [];
      list.push(p.id);
      childrenMap.set(p.parentPartnerId, list);
    }
  }

  const queue: Array<{ id: string; level: number }> = [
    { id: rootPartnerId, level: rootLevel },
  ];
  const updates: Array<{ id: string; level: number }> = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const children = childrenMap.get(current.id) ?? [];
    for (const childId of children) {
      const childLevel = current.level + 1;
      updates.push({ id: childId, level: childLevel });
      queue.push({ id: childId, level: childLevel });
    }
  }

  for (const u of updates) {
    await prisma.partner.update({
      where: { id: u.id },
      data: { level: u.level },
    });
  }
}

/**
 * Returns all descendant partner IDs (sub-partners at all levels below `partnerId`).
 */
export async function getDescendantPartnerIds(partnerId: string): Promise<string[]> {
  const allPartners = await prisma.partner.findMany({
    select: { id: true, parentPartnerId: true },
  });
  const childrenMap = new Map<string, string[]>();
  for (const p of allPartners) {
    if (p.parentPartnerId) {
      const list = childrenMap.get(p.parentPartnerId) ?? [];
      list.push(p.id);
      childrenMap.set(p.parentPartnerId, list);
    }
  }

  const descendants: string[] = [];
  const visited = new Set<string>([partnerId]);
  const queue = [...(childrenMap.get(partnerId) ?? [])];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (visited.has(curr)) continue;
    visited.add(curr);
    descendants.push(curr);
    const next = childrenMap.get(curr) ?? [];
    for (const n of next) {
      if (!visited.has(n)) queue.push(n);
    }
  }

  return descendants;
}

/**
 * Returns partner IDs whose locations/projects `viewerPartnerId` is permitted to see.
 * Always includes `viewerPartnerId` itself plus explicitly granted targets in `partner_access_permissions`.
 */
export async function getAuthorizedPartnerScope(viewerPartnerId: string) {
  const permissions = await prisma.partnerAccessPermission.findMany({
    where: { viewerPartnerId },
  });

  const locationPartnerIds = new Set<string>([viewerPartnerId]);
  const projectPartnerIds = new Set<string>([viewerPartnerId]);
  const financialPartnerIds = new Set<string>([viewerPartnerId]);

  for (const perm of permissions) {
    if (perm.canViewLocations) locationPartnerIds.add(perm.targetPartnerId);
    if (perm.canViewProjects) projectPartnerIds.add(perm.targetPartnerId);
    if (perm.canViewFinancials) financialPartnerIds.add(perm.targetPartnerId);
  }

  return {
    locationPartnerIds: Array.from(locationPartnerIds),
    projectPartnerIds: Array.from(projectPartnerIds),
    financialPartnerIds: Array.from(financialPartnerIds),
  };
}
