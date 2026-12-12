# Project Notes

- Password changes for any user go through the `update-user-password` edge function only (server-side super_admin role check via `user_roles`; admin API is never called from the browser). A super admin changing their own password must verify their current password and additionally pass the `SUPER_ADMIN_PASSWORD_KEY` secret, all checked server-side; do not add client-side password-strength restrictions.
- Theme background choices are stored as separate light/dark colors in `site_settings` and applied through semantic global background tokens, so both standard pages and the broadcast hub follow the selected mode.
- Shared dialogs, alerts, sheets, and drawers centralize dynamic viewport limits, focus trapping, Escape dismissal, and opener-focus restoration; interactive dialog triggers must be keyboard-operable.
- CSV formula neutralization and Cloudinary upload validation use tested helpers so exported data is safe and edge checks deploy with their function.
- Sensitive player and auction data is protected with role-scoped row-level policies; bid reads stay limited to the bidder's team and administrators.
