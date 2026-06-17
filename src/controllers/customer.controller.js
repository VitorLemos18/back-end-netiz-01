const customerService = require("../services/customer.service");

const validateCpf = (cpf) => {
  const clean = String(cpf).replace(/\D/g, "");
  if (clean.length !== 11 || /^(\d)\1{10}$/.test(clean)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(clean[i]) * (10 - i);
  let digit = (sum * 10) % 11;
  if (digit === 10 || digit === 11) digit = 0;
  if (digit !== Number(clean[9])) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(clean[i]) * (11 - i);
  digit = (sum * 10) % 11;
  if (digit === 10 || digit === 11) digit = 0;
  return digit === Number(clean[10]);
};

const createCustomer = async (req, res) => {
  try {
    const body = req.body || {};
    const { name, phone, email, cpf } = body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Nome é obrigatório" });
    }

    if (cpf && !validateCpf(cpf)) {
      return res.status(400).json({ message: "CPF inválido" });
    }

    const customerId = await customerService.createCustomer({
      name: String(name).trim(),
      phone: phone || null,
      email: email || null,
      cpf: cpf || null
    });

    return res.status(201).json({
      message: "Cliente criado com sucesso",
      customerId
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erro ao criar cliente",
      error: error.message
    });
  }
};

const listCustomers = async (req, res) => {
  try {
    const customers = await customerService.getAllCustomers();

    return res.status(200).json({
      message: "Clientes listados com sucesso",
      customers
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erro ao listar clientes",
      error: error.message
    });
  }
};

module.exports = {
  createCustomer,
  listCustomers
};