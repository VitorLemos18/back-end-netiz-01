const planService = require("../services/plan.service");

const createPlan = async (req, res) => {
  try {
    const body = req.body || {};
    const { name, speed_mbps, price, benefits, type } = body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Nome do plano é obrigatório" });
    }
    if (!speed_mbps || isNaN(Number(speed_mbps)) || Number(speed_mbps) <= 0) {
      return res.status(400).json({ message: "Velocidade (speed_mbps) inválida" });
    }
    if (!price || isNaN(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ message: "Preço inválido" });
    }

    const planId = await planService.createPlan({
      name: String(name).trim(),
      speed_mbps: Number(speed_mbps),
      price: Number(price),
      benefits: Array.isArray(benefits) ? benefits : [],
      type: type || "residential"
    });

    return res.status(201).json({ message: "Plano criado com sucesso", planId });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao criar plano", error: error.message });
  }
};

const listPlans = async (req, res) => {
  try {
    const plans = await planService.getAllPlans();
    return res.status(200).json({ message: "Planos listados com sucesso", plans });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao listar planos", error: error.message });
  }
};

const getPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await planService.getPlanById(Number(id));

    if (!plan) {
      return res.status(404).json({ message: "Plano não encontrado" });
    }

    return res.status(200).json({ message: "Plano encontrado", plan });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao buscar plano", error: error.message });
  }
};

const updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const { name, speed_mbps, price, benefits, type, active } = body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ message: "Nome do plano é obrigatório" });
    }
    if (!speed_mbps || isNaN(Number(speed_mbps)) || Number(speed_mbps) <= 0) {
      return res.status(400).json({ message: "Velocidade (speed_mbps) inválida" });
    }
    if (!price || isNaN(Number(price)) || Number(price) <= 0) {
      return res.status(400).json({ message: "Preço inválido" });
    }

    const changes = await planService.updatePlan(Number(id), {
      name: String(name).trim(),
      speed_mbps: Number(speed_mbps),
      price: Number(price),
      benefits: Array.isArray(benefits) ? benefits : [],
      type: type || "residential",
      active: active !== undefined ? Number(active) : 1
    });

    if (!changes) {
      return res.status(404).json({ message: "Plano não encontrado" });
    }

    return res.status(200).json({ message: "Plano atualizado com sucesso" });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao atualizar plano", error: error.message });
  }
};

const deletePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const changes = await planService.deletePlan(Number(id));

    if (!changes) {
      return res.status(404).json({ message: "Plano não encontrado" });
    }

    return res.status(200).json({ message: "Plano desativado com sucesso" });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao desativar plano", error: error.message });
  }
};

module.exports = {
  createPlan,
  listPlans,
  getPlan,
  updatePlan,
  deletePlan
};
