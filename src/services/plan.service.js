const db = require("../database/db");

const createPlan = ({ name, speed_mbps, price, benefits, type }) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO plans (name, speed_mbps, price, benefits, type)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.run(sql, [name, speed_mbps, price, JSON.stringify(benefits || []), type || "residential"], function (err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
  });
};

const getAllPlans = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT id, name, speed_mbps, price, benefits, type, active, created_at
      FROM plans
      WHERE active = 1
      ORDER BY price ASC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      resolve(rows.map(row => ({ ...row, benefits: JSON.parse(row.benefits || "[]") })));
    });
  });
};

const getPlanById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = `SELECT id, name, speed_mbps, price, benefits, type, active, created_at FROM plans WHERE id = ?`;

    db.get(sql, [id], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      resolve({ ...row, benefits: JSON.parse(row.benefits || "[]") });
    });
  });
};

const updatePlan = (id, { name, speed_mbps, price, benefits, type, active }) => {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE plans
      SET name = ?, speed_mbps = ?, price = ?, benefits = ?, type = ?, active = ?
      WHERE id = ?
    `;

    db.run(sql, [name, speed_mbps, price, JSON.stringify(benefits || []), type, active, id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
};

const deletePlan = (id) => {
  return new Promise((resolve, reject) => {
    db.run(`UPDATE plans SET active = 0 WHERE id = ?`, [id], function (err) {
      if (err) return reject(err);
      resolve(this.changes);
    });
  });
};

module.exports = {
  createPlan,
  getAllPlans,
  getPlanById,
  updatePlan,
  deletePlan
};
