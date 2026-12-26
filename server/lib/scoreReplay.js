const path = require("path");
const { pathToFileURL } = require("url");

const engineUrl = pathToFileURL(
  path.resolve(__dirname, "../../client/src/game/engine.js")
).href;
const constantsUrl = pathToFileURL(
  path.resolve(__dirname, "../../client/src/game/constants.js")
).href;

let gameModulesPromise;

function loadGameModules() {
  if (!gameModulesPromise) {
    gameModulesPromise = Promise.all([import(engineUrl), import(constantsUrl)]).then(
      ([engine, constants]) => ({ ...engine, ...constants })
    );
  }
  return gameModulesPromise;
}

class InvalidScoreReplayError extends Error {
  constructor() {
    super("Run could not be verified");
    this.name = "InvalidScoreReplayError";
  }
}

function rejectReplay() {
  throw new InvalidScoreReplayError();
}

async function validateScoreReplay(replay) {
  const { GameEngine, REPLAY, TERRAIN, VEHICLES } = await loadGameModules();
  if (
    !replay ||
    replay.version !== REPLAY.VERSION ||
    replay.complete !== true ||
    replay.seed !== TERRAIN.DEFAULT_SEED ||
    !VEHICLES.some((vehicle) => vehicle.id === replay.vehicleId) ||
    typeof replay.inputs !== "string"
  ) {
    rejectReplay();
  }

  const maxEncodedLength = 4 * Math.ceil(REPLAY.MAX_STEPS / 3);
  if (
    replay.inputs.length === 0 ||
    replay.inputs.length > maxEncodedLength ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(replay.inputs)
  ) {
    rejectReplay();
  }

  const inputs = Buffer.from(replay.inputs, "base64");
  if (
    inputs.length === 0 ||
    inputs.length > REPLAY.MAX_STEPS ||
    inputs.toString("base64") !== replay.inputs
  ) {
    rejectReplay();
  }

  const validMask =
    REPLAY.INPUT.GAS |
    REPLAY.INPUT.BRAKE |
    REPLAY.INPUT.REVERSE |
    REPLAY.INPUT.PAUSE_RESET;
  for (const inputMask of inputs) {
    if (inputMask & ~validMask) rejectReplay();
  }

  const engine = new GameEngine({
    seed: replay.seed,
    selectedVehicleId: replay.vehicleId,
  });

  try {
    engine.start();
    for (let index = 0; index < inputs.length; index += 1) {
      if (engine.status !== "running" || !engine.replayStep(inputs[index])) {
        rejectReplay();
      }
      if (engine.status === "gameOver" && index !== inputs.length - 1) {
        rejectReplay();
      }
      if ((index + 1) % 1000 === 0) {
        await new Promise((resolve) => setImmediate(resolve));
      }
    }

    if (engine.status !== "gameOver") rejectReplay();
    const state = engine.getState();
    return {
      distance: state.distanceMeters,
      coins: state.coins,
    };
  } finally {
    engine.destroy();
  }
}

module.exports = { InvalidScoreReplayError, validateScoreReplay };
