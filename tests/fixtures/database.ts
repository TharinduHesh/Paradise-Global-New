import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

type Value = string | number | null;

class Statement {
  constructor(private db: DatabaseSync, private sql: string, private values: Value[] = []) {}

  bind(...values: Value[]) {
    return new Statement(this.db, this.sql, values);
  }

  private compile() {
    if (!/\?\d+/.test(this.sql)) return { statement: this.db.prepare(this.sql), values: this.values };
    const values: Value[] = [];
    const sql = this.sql.replace(/\?(\d+)/g, (_, index: string) => {
      values.push(this.values[Number(index) - 1]);
      return '?';
    });
    return { statement: this.db.prepare(sql), values };
  }

  async first<T>() {
    const { statement, values } = this.compile();
    return (statement.get(...values) as T | undefined) ?? null;
  }

  async all<T>() {
    const { statement, values } = this.compile();
    return { results: statement.all(...values) as T[] };
  }

  runSync() {
    const { statement, values } = this.compile();
    return { success: true, meta: { changes: Number(statement.run(...values).changes) } };
  }

  async run() { return this.runSync(); }
}

export const migrations = readdirSync('migrations').filter((file) => file.endsWith('.sql')).sort();
export const applyMigration = (db: DatabaseSync, file: string) => db.exec(readFileSync('migrations/' + file, 'utf8'));

export function createDatabase() {
  const db = new DatabaseSync(':memory:');
  for (const file of migrations) applyMigration(db, file);
  return {
    db,
    binding: {
      prepare: (sql: string) => new Statement(db, sql),
      async batch(statements: Statement[]) {
        db.exec('BEGIN');
        try {
          const results = statements.map((statement) => statement.runSync());
          db.exec('COMMIT');
          return results;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      },
    },
  };
}
