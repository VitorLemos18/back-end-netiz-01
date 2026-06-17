const db = require("../database/db");

const createCustomer = ({ name, phone, email, cpf }) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO customers (name, phone, email, cpf)
      VALUES (?, ?, ?, ?)
    `;

    db.run(sql, [name, phone, email, cpf], function (err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
  });
};

const getAllCustomers = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT id, name, phone, email, cpf, created_at
      FROM customers
      ORDER BY id DESC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
};

module.exports = {
  createCustomer,
  getAllCustomers
};