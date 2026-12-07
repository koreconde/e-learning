/** Do not log recipients or provider errors: either can contain personal data. */
export function logAdminNotificationFailure(kind: "lead" | "result"): void {
  console.error(kind === "lead" ? "Admin lead notification failed" : "Admin result notification failed");
}