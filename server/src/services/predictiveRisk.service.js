import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const RULES_MODE = 'rules_based';
const PREDICTIVE_MODE = 'predictive_model';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MODEL_DIR = path.resolve(__dirname, '../../.cache');
const MODEL_FILE = path.join(MODEL_DIR, 'predictive-risk-model.json');

const FEATURE_NAMES = [
  'lowLight',
  'poleOff',
  'communicationOffline',
  'abnormalConsumption',
  'cameraObstructed',
  'helpButtonActive',
  'nightAbruptMovement',
  'possibleDangerousObject',
  'zoneRecentAlerts',
  'zoneUnmonitored',
  'affectsSafeRoute',
  'pendingMaintenance',
  'repeatedFailures',
  'smartSupportNearby',
  'goodLighting',
  'lowAlertHistoryZone',
  'highIntensityWithoutMotion'
];

const defaultModel = {
  model_version: 1,
  trained_at: null,
  sample_count: 0,
  intercept: 18,
  weights: {
    lowLight: 9,
    poleOff: 17,
    communicationOffline: 14,
    abnormalConsumption: 12,
    cameraObstructed: 16,
    helpButtonActive: 22,
    nightAbruptMovement: 20,
    possibleDangerousObject: 26,
    zoneRecentAlerts: 10,
    zoneUnmonitored: 13,
    affectsSafeRoute: 11,
    pendingMaintenance: 7,
    repeatedFailures: 8,
    smartSupportNearby: -6,
    goodLighting: -5,
    lowAlertHistoryZone: -4,
    highIntensityWithoutMotion: 5
  }
};

let loadedModel = null;

export function classifyRisk(score = 0) {
  if (score >= 80) return 'critico';
  if (score >= 60) return 'alto';
  if (score >= 30) return 'medio';
  return 'bajo';
}

export function calculateRiskScore(context = {}) {
  let score = 0;

  if (context.lowLight) score += 20;
  if (context.poleOff) score += 35;
  if (context.communicationOffline) score += 30;
  if (context.abnormalConsumption) score += 25;
  if (context.cameraObstructed) score += 40;
  if (context.helpButtonActive) score += 50;
  if (context.nightAbruptMovement) score += 45;
  if (context.possibleDangerousObject) score += 60;
  if (context.zoneRecentAlerts) score += 30;
  if (context.zoneUnmonitored) score += 40;
  if (context.affectsSafeRoute) score += 25;
  if (context.pendingMaintenance) score += 20;
  if (context.repeatedFailures) score += 15;

  if (context.smartSupportNearby) score -= 10;
  if (context.goodLighting) score -= 10;
  if (context.lowAlertHistoryZone) score -= 5;

  return Math.max(0, Math.min(100, score));
}

export function predictMaintenancePriority(context = {}) {
  if (context.helpButtonActive || context.possibleDangerousObject || context.poleOff) return 1;
  if (context.cameraObstructed || context.communicationOffline || context.repeatedFailures) return 2;
  if (context.lowLight || context.abnormalConsumption) return 3;
  if (context.pendingMaintenance) return 4;
  return 5;
}

export function calculateRoutePenalty(context = {}) {
  let penalty = 0;
  if (context.poleOff) penalty += 35;
  if (context.lowLight) penalty += 20;
  if (context.zoneRecentAlerts) penalty += 25;
  if (context.zoneUnmonitored) penalty += 40;
  if (context.cameraObstructed) penalty += 25;
  if (context.helpButtonActive) penalty += 50;
  if (context.riskLevel === 'critico') penalty += 60;
  return Math.max(0, Math.min(200, penalty));
}

export function generateEnergyRecommendation(context = {}) {
  if (context.abnormalConsumption) return 'Revisar driver LED y medición eléctrica del poste por consumo anormal.';
  if (context.highIntensityWithoutMotion && !context.zoneRecentAlerts) return 'Reducir intensidad de 100% a 60-70% mientras no haya movimiento.';
  if (context.zoneRecentAlerts || context.helpButtonActive) return 'Mantener o reforzar iluminación por posible riesgo en la zona.';
  return 'Operación energética estable, mantener perfil actual.';
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

function featureValue(context, name) {
  return context[name] ? 1 : 0;
}

async function ensureModelLoaded() {
  if (loadedModel) return loadedModel;

  try {
    const raw = await fs.readFile(MODEL_FILE, 'utf8');
    loadedModel = JSON.parse(raw);
  } catch (_error) {
    loadedModel = { ...defaultModel };
  }
  return loadedModel;
}

async function persistModel(model) {
  await fs.mkdir(MODEL_DIR, { recursive: true });
  await fs.writeFile(MODEL_FILE, JSON.stringify(model, null, 2), 'utf8');
}

function scoreFromModel(context, model) {
  let score = Number(model.intercept || 0);
  for (const name of FEATURE_NAMES) {
    score += featureValue(context, name) * Number(model.weights?.[name] || 0);
  }
  return clampScore(score);
}

export async function trainPredictiveModel(samples = []) {
  if (!Array.isArray(samples) || samples.length < 10) {
    const err = new Error('Se requieren al menos 10 muestras para entrenar el modelo.');
    err.statusCode = 400;
    throw err;
  }

  const model = await ensureModelLoaded();
  const lr = 0.03;
  const epochs = 40;
  const work = {
    ...model,
    weights: { ...model.weights }
  };

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    for (const sample of samples) {
      const context = sample.context || {};
      const target = clampScore(sample.risk_score);
      const predicted = scoreFromModel(context, work);
      const err = target - predicted;

      work.intercept += lr * err * 0.1;
      for (const name of FEATURE_NAMES) {
        work.weights[name] = Number(work.weights[name] || 0) + lr * err * featureValue(context, name);
      }
    }
  }

  work.model_version = Number(work.model_version || 0) + 1;
  work.sample_count = samples.length;
  work.trained_at = new Date().toISOString();

  loadedModel = work;
  await persistModel(work);

  return {
    model_version: work.model_version,
    sample_count: work.sample_count,
    trained_at: work.trained_at,
    mode_ready: true
  };
}

export async function getPredictiveModelStatus() {
  const model = await ensureModelLoaded();
  return {
    mode_ready: !!model.trained_at,
    model_version: model.model_version,
    sample_count: model.sample_count,
    trained_at: model.trained_at,
    features: FEATURE_NAMES
  };
}

export async function evaluateRisk(context = {}, options = {}) {
  const requestedMode = options.modelMode === PREDICTIVE_MODE ? PREDICTIVE_MODE : RULES_MODE;
  const model = await ensureModelLoaded();

  const riskScore = requestedMode === PREDICTIVE_MODE && model?.trained_at
    ? scoreFromModel(context, model)
    : calculateRiskScore(context);

  const riskLevel = classifyRisk(riskScore);
  const maintenancePriority = predictMaintenancePriority(context);
  const routePenalty = calculateRoutePenalty({ ...context, riskLevel });
  const energyRecommendation = generateEnergyRecommendation(context);

  const usingMode = requestedMode === PREDICTIVE_MODE && model?.trained_at ? PREDICTIVE_MODE : RULES_MODE;

  return {
    model_mode: usingMode,
    risk_score: riskScore,
    risk_level: riskLevel,
    maintenance_priority: maintenancePriority,
    route_penalty: routePenalty,
    energy_recommendation: energyRecommendation,
    recommended_action: context.recommendedAction || 'Revisar evento y validar acción operativa.',
    explanation: usingMode === PREDICTIVE_MODE
      ? 'Predicción basada en modelo ligero entrenado con muestras del sistema.'
      : 'Predicción basada en reglas del sistema. Se recomienda revisión humana cuando aplique.',
    confidence_percent: usingMode === PREDICTIVE_MODE ? 88 : 82
  };
}
