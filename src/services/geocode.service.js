const https = require("https");

const requestJson = (url, headers = {}) =>
  new Promise((resolve, reject) => {
    const request = https.get(url, { headers }, (response) => {
      let data = "";

      response.on("data", (chunk) => {
        data += chunk;
      });

      response.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          reject(new Error("Erro ao processar resposta da geocodificação"));
        }
      });
    });

    request.setTimeout(8000, () => {
      request.destroy(new Error("Timeout na geocodificação"));
    });

    request.on("error", reject);
  });

const joinQuery = (parts) =>
  parts
    .filter(Boolean)
    .map((part) => String(part).trim())
    .filter(Boolean)
    .join(", ");

const buildQueries = ({ street, number, neighborhood, city, state, cep }) => [
  joinQuery([street, number, neighborhood, city, state, cep, "Brasil"]),
  joinQuery([street, neighborhood, city, state, "Brasil"]),
  joinQuery([cep, city, state, "Brasil"]),
  joinQuery([neighborhood, city, state, "Brasil"]),
  joinQuery([city, state, "Brasil"])
];

const search = async (query) => {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(query)}`;

  return requestJson(url, {
    "User-Agent": "NetizMapa/1.0 (coverage-check)"
  });
};

const geocodeAddress = async (address) => {
  const queries = [...new Set(buildQueries(address).filter(Boolean))];

  if (!queries.length) {
    throw new Error("Endereço insuficiente para geocodificação");
  }

  for (const query of queries) {
    const results = await search(query);

    if (Array.isArray(results) && results.length) {
      return {
        lat: Number(results[0].lat),
        lng: Number(results[0].lon),
        displayName: results[0].display_name,
        query
      };
    }
  }

  throw new Error("Não foi possível localizar esse endereço no mapa");
};

module.exports = {
  geocodeAddress
};
