export type Role = "admin" | "doctor" | "technician";
export type Perm =
  | "patient:add"
  | "history:add"
  | "screening:upload"
  | "screening:analyse"
  | "heatmap"
  | "review"
  | "queue"
  | "analytics"
  | "reports";

const ALL: Perm[] = [
  "patient:add", "history:add", "screening:upload", "screening:analyse",
  "heatmap", "review", "queue", "analytics", "reports",
];

const PERMS: Record<Role, Perm[]> = {
  admin: ALL,
  // Doctor: clinical work - reviews, explainability, analytics, reports
  doctor: ["history:add", "heatmap", "review", "queue", "analytics", "reports"],
  // Technician: field work - register patients, collect history, capture + upload images
  technician: ["patient:add", "history:add", "screening:upload", "screening:analyse"],
};

export const normRole = (r?: string): Role => {
  const x = (r || "").toLowerCase();
  return x === "admin" || x === "doctor" || x === "technician" ? x : "technician";
};

export const can = (role: string | undefined, perm: Perm) => PERMS[normRole(role)].includes(perm);

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Admin",
  doctor: "Doctor",
  technician: "Technician",
};

export const ROLE_INFO: Record<Role, string> = {
  admin: "Full access to every module",
  doctor: "Review cases, view heatmaps, analytics and reports",
  technician: "Register patients and upload retina images",
};

// pages that need a permission (everything else is open to all logged-in users)
export const ROUTE_PERMS: { prefix: string; perm: Perm }[] = [
  { prefix: "/screenings/upload", perm: "screening:upload" },
  { prefix: "/analytics", perm: "analytics" },
  { prefix: "/reports", perm: "reports" },
  { prefix: "/reviews", perm: "queue" },
];
