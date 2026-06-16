import EventEmitter from "events";
import fs from "fs";
import path from "path";

function createFolders(logPath) {
  return fs.promises.mkdir(path.dirname(logPath), { recursive: true });
}

async function createFileIfNotExists(logPath) {
  try {
    await fs.promises.access(logPath);
  } catch {
    await fs.promises.writeFile(logPath, "");
  }
}

export default class Logger extends EventEmitter {
  constructor(accessLogPath, errorLogPath) {
    super();

    this.accessLogPath = accessLogPath;
    this.errorLogPath = errorLogPath;

    this.initialized = this.init();

    this.registerListeners();
  }

  async init() {
    await createFolders(this.accessLogPath);
    await createFolders(this.errorLogPath);

    await createFileIfNotExists(this.accessLogPath);
    await createFileIfNotExists(this.errorLogPath);
  }

  registerListeners() {
    this.on("logAccess", (log) => {
      this.initialized
        .then(() => {
          fs.promises
            .appendFile(this.accessLogPath, JSON.stringify(log) + "\n")
            .catch(console.error);
        })
        .catch((err) => {
          console.log(err);
        });
    });

    this.on("logError", (log) => {
      this.initialized
        .then(() => {
          fs.promises
            .appendFile(this.errorLogPath, JSON.stringify(log) + "\n")
            .catch(console.error);
        })
        .catch((err) => {
          console.log(err);
        });
    });
  }

  logAccess(log) {
    this.emit("logAccess", log);
  }

  logError(log) {
    this.emit("logError", log);
  }
}
