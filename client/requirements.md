## Packages
(none needed - base stack already contains required packages like framer-motion, date-fns, lucide-react)

## Notes
- Relies on Replit Auth for user session (if added later)
- Assumes `date` field from PostgreSQL `date()` comes as a string formatted `YYYY-MM-DD`
- Assumes `/api/orders/sync` takes a few seconds and returns a message + syncedCount
