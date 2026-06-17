const db = require("../database/db");

const createAddress = ({
  customerId,
  cep,
  street,
  number,
  neighborhood,
  city,
  state,
  lat,
  lng
}) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO addresses (
        customer_id, cep, street, number, neighborhood, city, state, lat, lng
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      sql,
      [customerId, cep, street, number, neighborhood, city, state, lat, lng],
      function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      }
    );
  });
};

const getAllAddresses = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        a.id,
        a.customer_id,
        c.name AS customer_name,
        a.cep,
        a.street,
        a.number,
        a.neighborhood,
        a.city,
        a.state,
        a.lat,
        a.lng,
        a.created_at
      FROM addresses a
      INNER JOIN customers c ON c.id = a.customer_id
      ORDER BY a.id DESC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
};

module.exports = {
  createAddress,
  getAllAddresses
};