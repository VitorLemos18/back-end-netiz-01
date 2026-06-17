const addressService = require("../services/address.service");

const createAddress = async (req, res) => {
  try {
    const body = req.body || {};
    const { customerId, cep, street, number, neighborhood, city, state, lat, lng } = body;

    if (!customerId) {
      return res.status(400).json({ message: "customerId é obrigatório" });
    }

    const addressId = await addressService.createAddress({
      customerId,
      cep: cep || null,
      street: street || null,
      number: number || null,
      neighborhood: neighborhood || null,
      city: city || null,
      state: state || null,
      lat: lat || null,
      lng: lng || null
    });

    return res.status(201).json({
      message: "Endereço criado com sucesso",
      addressId
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erro ao criar endereço",
      error: error.message
    });
  }
};

const listAddresses = async (req, res) => {
  try {
    const addresses = await addressService.getAllAddresses();

    return res.status(200).json({
      message: "Endereços listados com sucesso",
      addresses
    });
  } catch (error) {
    return res.status(500).json({
      message: "Erro ao listar endereços",
      error: error.message
    });
  }
};

module.exports = {
  createAddress,
  listAddresses
};