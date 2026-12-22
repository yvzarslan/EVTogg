import { scrapeEVData } from "@/lib/scraper";
import { getVehicleDetails } from "@/lib/vehicleDetails";
import { saveAssistantQuestion } from "@/lib/assistantQuestionSamples";

const MAX_MESSAGE_LENGTH = 500;
const GENERIC_MODEL_WORDS = new Set([
  "model",
  "electric",
  "ev",
  "car",
  "long",
  "range",
  "standard",
  "extended",
  "performance",
  "plus",
  "kwh",
  "awd",
  "rwd",
  "fwd",
  "dual",
  "motor",
  "single",
]);
const MODEL_VARIANT_WORDS = new Set([
  "amg",
  "awd",
  "dual",
  "extended",
  "fwd",
  "long",
  "motor",
  "performance",
  "plus",
  "quattro",
  "range",
  "rwd",
  "single",
  "standard",
  "4matic",
  "4motion",
]);
const NUMBERED_MODEL_PREFIXES = new Set(["e", "id", "ioniq", "model"]);
const UNSUPPORTED_TOPICS = [
  "fiyat",
  "price",
  "ucuz",
  "pahali",
  "garanti",
  "bakim",
  "servis",
  "vergi",
  "stok",
  "teslimat",
  "kampanya",
  "azami hiz",
  "maksimum hiz",
  "guvenlik puani",
];

const SPECIFICATIONS = [
  { key: "range", label: "Gerçek menzil", keywords: ["menzil", "range"] },
  { key: "battery", label: "Kullanılabilir batarya", keywords: ["batarya", "battery", "kapasite"] },
  { key: "efficiency", label: "Verimlilik", keywords: ["verimlilik", "tuketim", "efficiency"] },
  { key: "accel", label: "0-100 km/sa hızlanma", keywords: ["hizlanma", "ivmelenme", "acceleration"] },
  { key: "fastcharge", label: "Hızlı şarj", keywords: ["hizli sarj", "fastcharge", "sarj gucu"] },
  { key: "power", label: "Beygir gücü", keywords: ["beygir", "bg", "hp", "horsepower", "motor gucu", "toplam guc"] },
  { key: "cargo", label: "Bagaj hacmi", keywords: ["bagaj", "cargo"] },
];

function normalize(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getTokens(value) {
  return normalize(value).split(/\s+/).filter(Boolean);
}

function getVehicleModelTokens(car) {
  const brandTokens = getTokens(car.brand);
  const modelTokens = getTokens(car.model);
  const startsWithBrand = brandTokens.length > 0
    && brandTokens.every((token, index) => modelTokens[index] === token);

  return startsWithBrand ? modelTokens.slice(brandTokens.length) : modelTokens;
}

function findBrandInMessage(message, cars) {
  const normalizedMessage = ` ${normalize(message)} `;
  return [...new Set(cars.map((car) => car.brand))]
    .filter((brand) => normalizedMessage.includes(` ${normalize(brand)} `))
    .sort((a, b) => normalize(b).length - normalize(a).length)[0] || "";
}

function getModelFamilyKey(car) {
  const modelTokens = getVehicleModelTokens(car);

  while (modelTokens.length > 1) {
    const lastToken = modelTokens[modelTokens.length - 1];
    if (
      MODEL_VARIANT_WORDS.has(lastToken)
      || /^(?:xdrive|edrive|m)\d{2,3}[a-z]*$/.test(lastToken)
    ) {
      modelTokens.pop();
      continue;
    }

    if (/^\d{2,4}$/.test(lastToken)) {
      const isNumberedModel = modelTokens.length === 2
        && NUMBERED_MODEL_PREFIXES.has(modelTokens[0])
        && Number(lastToken) < 10;
      if (!isNumberedModel) {
        modelTokens.pop();
        continue;
      }
    }

    break;
  }

  return `${normalize(car.brand)}|${modelTokens.join(" ") || normalize(car.model)}`;
}

function findVehicleGroups(message, cars) {
  const queryTokens = new Set(getTokens(message));
  const groups = new Map();

  for (const car of cars) {
    const brandTokens = getTokens(car.brand);
    const modelTokens = getVehicleModelTokens(car);
    const matchedModelTokens = modelTokens.filter((token) => queryTokens.has(token));
    const modelIdentifiers = matchedModelTokens.filter((token) => !GENERIC_MODEL_WORDS.has(token));
    const matchedBrandCount = brandTokens.filter((token) => queryTokens.has(token)).length;
    const hasSpecificIdentifier = modelIdentifiers.some(
      (token) => token.length >= 3 || /\d/.test(token)
    );

    if (!modelIdentifiers.length || (!matchedBrandCount && !hasSpecificIdentifier)) continue;

    const signature = `${normalize(car.brand)}|${modelIdentifiers.join(" ")}`;
    const score = matchedBrandCount * 10 + modelIdentifiers.length * 4;
    const group = groups.get(signature) || { score, cars: [] };
    group.score = Math.max(group.score, score);
    group.cars.push(car);
    groups.set(signature, group);
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      cars: group.cars.sort((a, b) => getVehicleName(a).localeCompare(getVehicleName(b), "tr")),
    }))
    .sort((a, b) => b.score - a.score);
}

function getVehicleName(car) {
  const brand = String(car.brand || "").trim();
  const model = String(car.model || "").trim();
  const normalizedBrand = normalize(brand);
  const normalizedModel = normalize(model);

  if (normalizedModel === normalizedBrand || normalizedModel.startsWith(`${normalizedBrand} `)) {
    return model;
  }

  return `${brand} ${model}`.replace(/\s+/g, " ").trim();
}

function includesAny(text, keywords) {
  return keywords.some((keyword) => text.includes(normalize(keyword)));
}

function getRequestedSpecifications(message) {
  const text = normalize(message);
  const requested = SPECIFICATIONS.filter(({ keywords }) => includesAny(text, keywords));
  if (!requested.length && includesAny(text, UNSUPPORTED_TOPICS)) return [];
  return requested.length
    ? requested
    : SPECIFICATIONS.filter(({ key }) => key !== "power");
}

function getRankingSpecification(message) {
  const text = normalize(message);
  const specification = SPECIFICATIONS.find(({ key, keywords }) =>
    key !== "power" && includesAny(text, keywords)
  );
  if (!specification) return null;

  return {
    ...specification,
    descending: specification.key !== "accel" && specification.key !== "efficiency",
  };
}

function getNumericValue(value) {
  const match = String(value || "").match(/-?[\d,]+(?:\.\d+)?/);
  if (!match) return null;

  const parsed = Number(match[0].replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function answerBrandRangeRanking(brand, cars) {
  const bestByModel = new Map();

  for (const car of cars.filter((vehicle) => normalize(vehicle.brand) === normalize(brand))) {
    const range = getNumericValue(car.range);
    if (range === null) continue;

    const familyKey = getModelFamilyKey(car);
    const current = bestByModel.get(familyKey);
    if (!current || range > current.range) {
      bestByModel.set(familyKey, { car, range });
    }
  }

  const ranked = [...bestByModel.values()]
    .sort((a, b) => b.range - a.range)
    .slice(0, 10);

  if (!ranked.length) {
    return {
      answer: `${brand} için sıralanabilir menzil bilgisi bulamadım.`,
    };
  }

  const models = ranked
    .map(({ car }, index) => `${index + 1}. ${getVehicleName(car)} — ${car.range}`)
    .join("\n");

  return {
    answer: `${brand} markasının menzili en yüksek ${ranked.length} farklı modeli:\n${models}`,
  };
}

function formatHorsepower(power) {
  const value = String(power || "");
  const horsepower = value.match(/([\d.,]+)\s*(?:PS|hp|bhp)\b/i);
  if (!horsepower) return "";

  const kilowatts = value.match(/([\d.,]+)\s*kW\b/i);
  return `${horsepower[1]} bg${kilowatts ? ` (${kilowatts[1]} kW)` : ""}`;
}

async function formatSpecifications(car, specifications) {
  const powerDetails = specifications.some(({ key }) => key === "power")
    ? await getVehicleDetails(car)
    : null;
  const lines = specifications.map(({ key, label }) => {
    if (key === "power") {
      const value = formatHorsepower(powerDetails?.power);
      if (value) return `${label}: ${value}`;
      return powerDetails?.sourceAvailable
        ? `${label}: araç kaydında belirtilmemiş`
        : `${label}: şu anda alınamadı`;
    }

    const value = car[key];
    return value ? `${label}: ${value}` : `${label}: araç kaydında belirtilmemiş`;
  });

  return `${getVehicleName(car)} için araç kaydı:\n${lines.map((line) => `• ${line}`).join("\n")}`;
}

function answerRanking(message, cars) {
  const specification = getRankingSpecification(message);
  if (!specification) {
    if (includesAny(message, ["beygir", "horsepower", "en guclu"])) {
      return {
        answer: "Beygir gücü için marka ve model belirtirsen o aracın bilgisini bulabilirim.",
      };
    }

    if (includesAny(message, UNSUPPORTED_TOPICS)) {
      return {
        answer: "Bu sıralama için gereken değer mevcut araç verilerinde bulunmuyor; doğrulanmış bir sıralama yapamam.",
      };
    }

    return {
      answer: "Hangi özelliğe göre sıralamamı istersin? Örneğin menzil, verimlilik veya hızlı şarj.",
    };
  }

  const rankedCars = cars
    .map((car) => ({ car, value: getNumericValue(car[specification.key]) }))
    .filter(({ value }) => value !== null)
    .sort((a, b) => specification.descending ? b.value - a.value : a.value - b.value)
    .slice(0, 5);

  if (!rankedCars.length) {
    return {
      answer: "Bu özellik için araç verilerinde sıralanabilir bir değer bulamadım.",
    };
  }

  const answer = rankedCars
    .map(({ car }, index) => `${index + 1}. ${getVehicleName(car)} — ${car[specification.key]}`)
    .join("\n");

  return {
    answer: `Mevcut araç verilerine göre ${specification.label.toLocaleLowerCase("tr")} sıralaması:\n${answer}`,
  };
}

async function answerComparison(groups) {
  if (groups.length < 2) {
    return {
      answer: "Karşılaştırma yapabilmem için iki aracın marka ve modelini yaz. Örneğin: “Togg T10X ile Tesla Model Y’yi karşılaştır.”",
    };
  }

  const selectedCars = groups.slice(0, 2).map((group) => group.cars[0]);
  const comparisonSpecifications = SPECIFICATIONS.filter(({ key }) =>
    ["range", "battery", "efficiency", "accel", "fastcharge", "power"].includes(key)
  );
  const sections = await Promise.all(
    selectedCars.map((car) => formatSpecifications(car, comparisonSpecifications))
  );

  return {
    answer: sections.join("\n\n"),
  };
}

async function answerVehicleQuestion(message, groups) {
  if (!groups.length) {
    return {
      answer: "Soruda belirli bir araç modeli bulamadım. Marka ve modeli yazar mısın? Örneğin: “Togg T10X menzili”. Yalnızca doğrulanmış araç bilgilerini paylaşabilirim.",
    };
  }

  const text = normalize(message);
  const isComparison = includesAny(text, ["karsilastir", "kiyasla", "kiyas", "versus", "vs", "farklari"])
    || (text.split(" ").includes("ile") && groups.length > 1);
  if (isComparison) return answerComparison(groups);

  const group = groups[0];
  const specifications = getRequestedSpecifications(message);
  const unsupportedTopicAsked = includesAny(text, UNSUPPORTED_TOPICS);
  if (!specifications.length) {
    return {
      answer: "Bu bilgi mevcut araç özellikleri arasında bulunmuyor; doğrulanmış bir değer paylaşamam.",
    };
  }
  const cars = group.cars.slice(0, 3);
  const answers = await Promise.all(
    cars.map((car) => formatSpecifications(car, specifications))
  );
  const answer = answers.join("\n\n");

  return {
    answer: unsupportedTopicAsked
      ? `${answer}\n\nNot: Sorudaki diğer bilgi mevcut araç kaydında bulunmuyor.`
      : answer,
  };
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Geçerli bir JSON isteği gönder." }, { status: 400 });
  }

  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    return Response.json(
      { error: `Mesaj boş olamaz ve ${MAX_MESSAGE_LENGTH} karakteri aşamaz.` },
      { status: 400 }
    );
  }

  let questionSaved = false;
  try {
    await saveAssistantQuestion(message);
    questionSaved = true;
  } catch (error) {
    console.error("Assistant question sample could not be saved.", error);
  }

  const cars = await scrapeEVData({});
  if (!cars.length) {
    return Response.json(
      {
        error: "Araç verilerine şu anda ulaşılamıyor. Lütfen biraz sonra yeniden dene.",
        questionSaved,
      },
      { status: 503 }
    );
  }

  const normalizedMessage = normalize(message);
  const brand = findBrandInMessage(message, cars);
  const vehicleGroups = findVehicleGroups(message, cars);
  const isRankingQuestion = includesAny(normalizedMessage, [
    "en uzun",
    "en yuksek",
    "en guclu",
    "en hizli",
    "en verimli",
    "en ucuz",
    "en pahali",
    "fiyat sirala",
    "sirala",
    "siralama",
    "hangi arac",
  ]);
  const result = brand && !vehicleGroups.length
    ? answerBrandRangeRanking(brand, cars)
    : isRankingQuestion
      ? answerRanking(normalizedMessage, cars)
      : await answerVehicleQuestion(message, vehicleGroups);

  return Response.json({ ...result, questionSaved });
}