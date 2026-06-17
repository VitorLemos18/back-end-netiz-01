const db = require("../database/db");

const createScheduling = ({ customerId, planId, addressId, scheduledDate, scheduledTime }) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO schedulings (customer_id, plan_id, address_id, scheduled_date, scheduled_time)
      VALUES (?, ?, ?, ?, ?)
    `;

    db.run(sql, [customerId, planId, addressId, scheduledDate, scheduledTime], function (err) {
      if (err) return reject(err);
      resolve(this.lastID);
    });
  });
};

const getAllSchedulings = () => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        s.id,
        s.status,
        s.scheduled_date,
        s.scheduled_time,
        s.created_at,
        c.id   AS customer_id,
        c.name AS customer_name,
        c.phone AS customer_phone,
        p.id   AS plan_id,
        p.name AS plan_name,
        p.speed_mbps,
        p.price,
        a.id   AS address_id,
        a.cep,
        a.street,
        a.number,
        a.neighborhood,
        a.city,
        a.state
      FROM schedulings s
      INNER JOIN customers c ON c.id = s.customer_id
      INNER JOIN plans     p ON p.id = s.plan_id
      INNER JOIN addresses a ON a.id = s.address_id
      ORDER BY s.scheduled_date ASC, s.scheduled_time ASC
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
};

const getSchedulingById = (id) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT
        s.id,
        s.status,
        s.scheduled_date,
        s.scheduled_time,
        s.created_at,
        c.id   AS customer_id,
        c.name AS customer_name,
        c.phone AS customer_phone,
        p.id   AS plan_id,
        p.name AS plan_name,
        p.speed_mbps,
        p.price,
        a.id   AS address_id,
        a.cep,
        a.street,
        a.number,
        a.neighborhood,
        a.city,
        a.state
      FROM schedulings s
      INNER JOIN customers c ON c.id = s.customer_id
      INNER JOIN plans     p ON p.id = s.plan_id
      INNER JOIN addresses a ON a.id = s.address_id
      WHERE s.id = ?
    `;

    db.get(sql, [id], (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
};

const getSlotsByDate = (date) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT scheduled_time
      FROM schedulings
      WHERE scheduled_date = ? AND status != 'cancelled'
    `;

    db.all(sql, [date], (err, rows) => {
      if (err) return reject(err);
      resolve(rows.map(r => r.scheduled_time));
    });
  });
};

const updateSchedulingStatus = (id, status) => {
  return new Promise((resolve, reject) => {
    db.run(
      `UPDATE schedulings SET status = ? WHERE id = ?`,
      [status, id],
      function (err) {
        if (err) return reject(err);
        resolve(this.changes);
      }
    );
  });
};

module.exports = {
  createScheduling,
  getAllSchedulings,
  getSchedulingById,
  getSlotsByDate,
  updateSchedulingStatus
};
