const coverageService = require("../services/coverage.service");
const cepService = require("../services/cep.service");
const geocodeService = require("../services/geocode.service");

const statusMap = {
  true: { covered: true, status: "covered", message: "Cobertura disponível" },
  false: { covered: false, status: "no_coverage", message: "Sem cobertura neste endereço" },
  gray: {
    covered: null,
    status: "pending",
    message: "Endereço na zona limite. Verificação técnica necessária."
  }
};

const importCoverage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Envie um arquivo .kml ou .kmz" });
    }

    const { coverageData } = coverageService.processCoverageFile(req.file);
    const saved = await coverageService.saveCoverage(coverageData);

    return res.status(201).json({
      message: "Cobertura importada com sucesso",
      coverage: {
        id: saved.id,
        name: coverageData.name,
        polygonsCount: coverageData.polygons.length
      }
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const checkCoverage = async (req, res) => {
  try {
    const { lat, lng, coverageId } = req.body;

    if (lat == null || lng == null) {
      return res.status(400).json({ message: "lat e lng são obrigatórios" });
    }

    const coverage = await coverageService.getCoverageById(coverageId);
    if (!coverage) {
      return res.status(404).json({ message: "Cobertura não encontrada" });
    }

    const result = coverageService.checkCoveragePoint(Number(lat), Number(lng), coverage);
    const response = statusMap[String(result)];

    return res.status(200).json({
      ...response,
      hasCoverage: response.covered === true,
      coverageId: coverage.id,
      coverageName: coverage.name
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const checkAddressCoverage = async (req, res) => {
  try {
    const { cep, street, number, neighborhood, city, state, coverageId } = req.body || {};

    if (!cep && !street) {
      return res.status(400).json({
        message: "Informe o CEP ou a rua para verificar a cobertura."
      });
    }

    let address = {
      cep: cep || null,
      street: street || null,
      number: number || null,
      neighborhood: neighborhood || null,
      city: city || null,
      state: state || null
    };

    if (cep) {
      try {
        const cepAddress = await cepService.fetchCep(cep);
        address = {
          ...address,
          cep: cepAddress.cep || address.cep,
          street: address.street || cepAddress.street,
          neighborhood: address.neighborhood || cepAddress.neighborhood,
          city: address.city || cepAddress.city,
          state: address.state || cepAddress.state
        };
      } catch {
        // Continua com os dados digitados caso o ViaCEP não encontre o CEP.
      }
    }

    const point = await geocodeService.geocodeAddress(address);
    const coverages = coverageId
      ? [await coverageService.getCoverageById(coverageId)]
      : await coverageService.getAllCoverages();
    const validCoverages = coverages.filter(Boolean);

    if (!validCoverages.length) {
      return res.status(404).json({
        message: "Nenhuma cobertura cadastrada para validação."
      });
    }

    let selectedCoverage = null;
    let selectedResult = false;

    for (const coverage of validCoverages) {
      const result = coverageService.checkCoveragePoint(point.lat, point.lng, coverage);

      if (result === true) {
        selectedCoverage = coverage;
        selectedResult = true;
        break;
      }

      if (result === "gray") {
        selectedCoverage = coverage;
        selectedResult = "gray";
      }
    }

    const response = statusMap[String(selectedResult)];

    return res.status(200).json({
      ...response,
      hasCoverage: response.covered === true,
      address,
      point,
      coverageId: selectedCoverage?.id || null,
      coverageName: selectedCoverage?.name || null
    });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

const listCoverages = async (_req, res) => {
  try {
    const coverages = await coverageService.listCoverage();
    return res.status(200).json(coverages);
  } catch {
    return res.status(500).json({ message: "Erro ao listar coberturas" });
  }
};

module.exports = {
  importCoverage,
  checkCoverage,
  checkAddressCoverage,
  listCoverages
};
