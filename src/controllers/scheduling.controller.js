const schedulingService = require("../services/scheduling.service");

const VALID_STATUSES = ["pending", "confirmed", "cancelled", "completed"];

const createScheduling = async (req, res) => {
  try {
    const body = req.body || {};
    const { customerId, planId, addressId, scheduledDate, scheduledTime } = body;

    if (!customerId) {
      return res.status(400).json({ message: "customerId é obrigatório" });
    }
    if (!planId) {
      return res.status(400).json({ message: "planId é obrigatório" });
    }
    if (!addressId) {
      return res.status(400).json({ message: "addressId é obrigatório" });
    }
    if (!scheduledDate || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate)) {
      return res.status(400).json({ message: "scheduledDate inválido. Use o formato YYYY-MM-DD" });
    }
    if (!scheduledTime || !/^\d{2}:\d{2}$/.test(scheduledTime)) {
      return res.status(400).json({ message: "scheduledTime inválido. Use o formato HH:MM" });
    }

    const takenSlots = await schedulingService.getSlotsByDate(scheduledDate);
    if (takenSlots.includes(scheduledTime)) {
      return res.status(409).json({ message: "Horário já ocupado nesta data. Escolha outro horário." });
    }

    const schedulingId = await schedulingService.createScheduling({
      customerId,
      planId,
      addressId,
      scheduledDate,
      scheduledTime
    });

    return res.status(201).json({ message: "Agendamento criado com sucesso", schedulingId });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao criar agendamento", error: error.message });
  }
};

const listSchedulings = async (req, res) => {
  try {
    const schedulings = await schedulingService.getAllSchedulings();
    return res.status(200).json({ message: "Agendamentos listados com sucesso", schedulings });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao listar agendamentos", error: error.message });
  }
};

const getScheduling = async (req, res) => {
  try {
    const { id } = req.params;
    const scheduling = await schedulingService.getSchedulingById(Number(id));

    if (!scheduling) {
      return res.status(404).json({ message: "Agendamento não encontrado" });
    }

    return res.status(200).json({ message: "Agendamento encontrado", scheduling });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao buscar agendamento", error: error.message });
  }
};

const getAvailableSlots = async (req, res) => {
  try {
    const { date } = req.params;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "Data inválida. Use o formato YYYY-MM-DD" });
    }

    const allSlots = [
      "08:00", "09:00", "10:00", "11:00",
      "13:00", "14:00", "15:00", "16:00", "17:00"
    ];

    const takenSlots = await schedulingService.getSlotsByDate(date);
    const available = allSlots.filter(slot => !takenSlots.includes(slot));

    return res.status(200).json({ date, available, taken: takenSlots });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao buscar slots disponíveis", error: error.message });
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

    const changes = await schedulingService.updateSchedulingStatus(Number(id), status);

    if (!changes) {
      return res.status(404).json({ message: "Agendamento não encontrado" });
    }

    return res.status(200).json({ message: "Status atualizado com sucesso" });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao atualizar status", error: error.message });
  }
};

module.exports = {
  createScheduling,
  listSchedulings,
  getScheduling,
  getAvailableSlots,
  updateStatus
};
