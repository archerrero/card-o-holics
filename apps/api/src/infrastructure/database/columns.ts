import { sql, type SQL } from 'drizzle-orm';
import { datetime, varchar } from 'drizzle-orm/mysql-core';

export const id = (name: string) => varchar(name, { length: 36 });

export const label = (name: string) => varchar(name, { length: 191 });

export const token = (name: string) => varchar(name, { length: 255 });

export const at = (name: string) => datetime(name, { mode: 'date', fsp: 3 });

export function lowerColumn(column: string): SQL {
  return sql`(lower(${sql.raw(`\`${column}\``)}))`;
}
