import os from 'node:os';
import path from 'node:path';

export function inspirerHome(): string {
  return process.env.INSPIRER_HOME ?? path.join(os.homedir(), '.inspirer');
}

export function configPath(): string {
  return path.join(inspirerHome(), 'config.toml');
}

export function dbPath(): string {
  return path.join(inspirerHome(), 'inspirer.db');
}
