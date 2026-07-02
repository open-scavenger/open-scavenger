import type { DatabaseSync } from "node:sqlite";

type BindValue = string | number | null | bigint | ArrayBuffer;

export interface ColumnMap {
  [tsKey: string]: string;
}

export class Repository<T extends { id: string }> {
  constructor(
    protected db: DatabaseSync,
    protected table: string,
    protected columns: ColumnMap,
  ) {}

  protected toRow(entity: Partial<T>): Record<string, BindValue> {
    const row: Record<string, BindValue> = {};
    for (const [tsKey, dbCol] of Object.entries(this.columns)) {
      if (tsKey in entity) {
        const val = (entity as Record<string, unknown>)[tsKey];
        row[dbCol] = Array.isArray(val) || (typeof val === "object" && val !== null)
          ? JSON.stringify(val)
          : val as BindValue ?? null;
      }
    }
    return row;
  }

  protected toEntity(row: Record<string, unknown>): T {
    const entity: Record<string, unknown> = {};
    for (const [tsKey, dbCol] of Object.entries(this.columns)) {
      entity[tsKey] = row[dbCol];
    }
    return entity as T;
  }

  create(entity: T): T {
    const row = this.toRow(entity);
    const cols = Object.keys(row);
    const placeholders = cols.map(() => "?").join(", ");
    this.db.prepare(
      `INSERT INTO ${this.table} (${cols.join(", ")}) VALUES (${placeholders})`,
    ).run(...Object.values(row));
    return entity;
  }

  get(id: string): T | null {
    const row = this.db.prepare(
      `SELECT * FROM ${this.table} WHERE id = ?`,
    ).get(id) as Record<string, unknown> | undefined;
    return row ? this.toEntity(row) : null;
  }

  list(): T[] {
    const rows = this.db.prepare(
      `SELECT * FROM ${this.table} ORDER BY rowid DESC`,
    ).all() as Record<string, unknown>[];
    return rows.map((r) => this.toEntity(r));
  }

  update(id: string, updates: Partial<T>): T | null {
    const existing = this.get(id);
    if (!existing) return null;
    const row = this.toRow(updates);
    const sets = Object.keys(row).map((col) => `${col} = ?`).join(", ");
    if (sets) {
      this.db.prepare(
        `UPDATE ${this.table} SET ${sets} WHERE id = ?`,
      ).run(...Object.values(row), id);
    }
    return this.get(id);
  }

  delete(id: string): boolean {
    const result = this.db.prepare(
      `DELETE FROM ${this.table} WHERE id = ?`,
    ).run(id);
    return result.changes > 0;
  }
}
