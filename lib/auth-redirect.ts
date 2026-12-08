const destinations = new Set([
  "/dashboard",
  "/diagnostic/practice",
  "/exam",
  "/diagnostic/results",
  "/onboarding",
]);

export function authDestination(next: string | null): string {
  if (!next) return "/dashboard";
  const pathname = next.split("?")[0];
  return destinations.has(pathname) ? next : "/dashboard";
}
