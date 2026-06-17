const leadService = require("../services/lead.service");

const VALID_STATUSES = ["pending", "contacted", "converted", "discarded"];

const createLead = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      name, phone, email,
      cep, street, number, neighborhood, city, state,
      lat, lng, distanceToPolygon
    } = body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Nome é obrigatório" });
    }

    if (!phone && !email) {
      return res.status(400).json({ message: "Informe ao menos telefone ou e-mail para contato" });
    }

    if (!cep && !street) {
      return res.status(400).json({ message: "Informe o CEP ou a rua do lead" });
    }

    const leadId = await leadService.createLead({
      name: String(name).trim(),
      phone: phone || null,
      email: email || null,
      cep: cep || "",
      street: street || null,
      number: number || null,
      neighborhood: neighborhood || null,
      city: city || null,
      state: state || null,
      lat: lat || null,
      lng: lng || null,
      distanceToPolygon: distanceToPolygon || null
    });

    return res.status(201).json({ message: "Lead registrado com sucesso", leadId });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao registrar lead", error: error.message });
  }
};

const listLeads = async (req, res) => {
  try {
    const leads = await leadService.getAllLeads();
    return res.status(200).json({ message: "Leads listados com sucesso", leads });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao listar leads", error: error.message });
  }
};

const getLead = async (req, res) => {
  try {
    const { id } = req.params;
    const lead = await leadService.getLeadById(Number(id));

    if (!lead) {
      return res.status(404).json({ message: "Lead não encontrado" });
    }

    return res.status(200).json({ message: "Lead encontrado", lead });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao buscar lead", error: error.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Status inválido. Use: ${VALID_STATUSES.join(", ")}`
      });
    }

    const changes = await leadService.updateLeadStatus(Number(id), status);

    if (!changes) {
      return res.status(404).json({ message: "Lead não encontrado" });
    }

    return res.status(200).json({ message: "Status do lead atualizado com sucesso" });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao atualizar status do lead", error: error.message });
  }
};

module.exports = {
  createLead,
  listLeads,
  getLead,
  updateStatus
};
