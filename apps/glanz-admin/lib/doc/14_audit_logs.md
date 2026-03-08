# 14. Audit logs

View audit log entries (who did what, when).

## Web-admin reference

- Route: `/dashboard/audit-logs`
- API: `GET /api/audit-logs` (with filters, pagination)

## Main files to add

| File | Purpose |
|------|---------|
| `lib/features/audit_logs/screens/audit_logs_screen.dart` | List audit logs (filters, pagination) |
| `lib/features/audit_logs/services/audit_logs_service.dart` | API calls |
| `lib/features/audit_logs/models/audit_log.dart` | AuditLog model |
| `lib/features/audit_logs/widgets/audit_log_row.dart` | Single log row |

## Models / types

- AuditLog (id, userId, action, entity, entityId, timestamp, metadata)

## Status

- [ ] Audit logs list
- [ ] Filters (user, action, date)
- [ ] Audit logs service
