const db = require("../database/db");

const createLead = ({ name, phone, email, cep, street, number, neighborhood, city, state, lat, lng, distanceToPolygon }) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO leads (name, phone, email, cep, street, number, neighborhood, city, state, lat, lng, distance_to_polygon)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(
      sql,
      [name, phone, email, cep, street, number, neighborhood, city, state, lat, lng, distanceToPolygon || null],
      function (err) {
        if (err) return reject(err);
        resolve(this.lastID);
      }
    );
  });
};

const getAllLeads = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT id, name, phone, email, cep, street, number, neighborhood, city, state,
             lat, lng, distance_to_polygon, status, created_at
      FROM leads
      ORDER BY id DESC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
};

const getLeadById = (id) => {
  return new Promise((resolve, reject) => {
    db.get(
      `SELECT * FROM leads WHERE id = ?`,
      [id],
      (err, row) => {
        if (err) return reject(err);
        resolve(row || null);
      }
    );
  });
};

const updateLeadStatus = (id, status) => {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE leads SET status = ? WHERE id = ?`,
      [status, id],
      function (err) {
        if (err) return reject(err);
        resolve(this.changes);
      }
    );
  });
};

module.exports = {
  createLead,
  getAllLeads,
  getLeadById,
  updateLeadStatus
};
