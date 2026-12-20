if (require("fs").existsSync(".env")) process.loadEnvFile();
const mysql = require("mysql2/promise");
const env = process.env;
const db = mysql.createPool({
  host: env.DB_HOST,
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1"].includes(env.DB_HOST),
  port: Number(env.DB_PORT || 3306),
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: 8,
  connectTimeout: 5000,
});
async function initialize() {
  if (!env.DB_NAME || !env.DB_USER)
    throw Error("Configure DB_NAME and DB_USER in .env");
  await db.query(`CREATE TABLE IF NOT EXISTS students (
id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
registration VARCHAR(40) NOT NULL UNIQUE,
name VARCHAR(100) NOT NULL,
email VARCHAR(254) NOT NULL UNIQUE,
department VARCHAR(100) NOT NULL,
program VARCHAR(100) NOT NULL,
semester TINYINT UNSIGNED NOT NULL,
contact VARCHAR(25) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
}
module.exports = { db, initialize };
