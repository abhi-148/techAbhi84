import 'dotenv/config';
import fs from 'fs';
import mysql from 'mysql2/promise';

const caPath = process.env.DB_SSL_CA || '/etc/secrets/ca.pem';

if (!process.env.DB_HOST || !process.env.DB_USER ||
    !process.env.DB_PASSWORD || !process.env.DB_NAME) {
  throw new Error('Missing database configuration in environment');
}
if (!fs.existsSync(caPath)) {
  throw new Error('TiDB CA certificate file is missing');
}

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 4000),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: {
    ca: fs.readFileSync(caPath, 'utf8'),
    rejectUnauthorized: true,
  },
  waitForConnections: true,
  connectionLimit: 5,
  timezone: 'Z',
  dateStrings: ['DATE'],
});
