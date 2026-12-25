# SQL database

The application uses SQLite with SQL DDL and DML. The schema is stored in [`schema.sql`](./schema.sql) and loaded by [`database.js`](./database.js) during startup.

Database file location is controlled by `DB_PATH` in `.env`:

```env
DB_PATH=./data/dmsimlabs.db
```

The `data/` folder is ignored by Git. `npm.cmd run seed -- --force` resets and repopulates the demo database.
