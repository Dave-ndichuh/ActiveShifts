const mysql = require('mysql2/promise');


  const pool = mysql.createPool({
    host: "localhost",
    user: 'actikacg_operator',
    password: 'D3y_tumpxUMdpdr',
    database: 'actikacg_main',
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: 200,
    queueLimit: 1000,
  });

 

module.exports =pool;

