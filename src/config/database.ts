import type { DataSourceOptions } from 'typeorm';

export function opcionesBD(env = process.env): DataSourceOptions {
  const produccion = env.NODE_ENV === 'production';

  return {
    type: 'postgres',
    ...(env.DATABASE_URL
      ? { url: env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
      : {
          host: env.DB_HOST,
          port: Number(env.DB_PORT ?? 5432),
          username: env.DB_USER,
          password: env.DB_PASSWORD,
          database: env.DB_NAME,
        }),
    entities: [new URL('../**/*.entity.js', import.meta.url).pathname],
    migrations: [new URL('../migrations/*.js', import.meta.url).pathname],
    synchronize: !produccion, 
    migrationsRun: produccion, 
  };
}