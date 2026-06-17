const cepService = require("../services/cep.service");

const lookupCep = async (req, res) => {
  try {
    const { cep } = req.params;

    const address = await cepService.fetchCep(cep);

    return res.status(200).json({ message: "CEP encontrado", address });
  } catch (error) {
    const status = error.message.includes("não encontrado") ? 404 : 400;
    return res.status(status).json({ message: error.message });
  }
};

module.exports = { lookupCep };
