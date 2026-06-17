const https = require("https");

const fetchCep = (cep) => {
  return new Promise((resolve, reject) => {
    const cleanCep = String(cep).replace(/\D/g, "");

    if (cleanCep.length !== 8) {
      return reject(new Error("CEP deve conter 8 dígitos"));
    }

    const url = `https://viacep.com.br/ws/${cleanCep}/json/`;
    const timeout = setTimeout(() => reject(new Error("Timeout na consulta do CEP (>5s)")), 5000);

    https.get(url, (res) => {
      let data = "";

      res.on("data", (chunk) => { data += chunk; });

      res.on("end", () => {
        clearTimeout(timeout);
        try {
          const parsed = JSON.parse(data);

          if (parsed.erro) {
            return reject(new Error("CEP não encontrado"));
          }

          resolve({
            cep: parsed.cep,
            street: parsed.logradouro || null,
            neighborhood: parsed.bairro || null,
            city: parsed.localidade || null,
            state: parsed.uf || null
          });
        } catch {
          reject(new Error("Erro ao processar resposta do ViaCEP"));
        }
      });
    }).on("error", (err) => {
      clearTimeout(timeout);
      reject(new Error("Falha na conexão com ViaCEP: " + err.message));
    });
  });
};

module.exports = { fetchCep };
