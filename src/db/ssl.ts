export interface SqlSslConfig {
  rejectUnauthorized: true;
  ca?: string;
}

export function getSqlSslConfig(env: { SQL_SSL?: string; SQL_SSL_CA?: string }): SqlSslConfig | undefined {
  if (env.SQL_SSL !== 'true') return undefined;
  const ca = env.SQL_SSL_CA?.trim().replace(/\\n/g, '\n');
  return {
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  };
}
