import fs from "fs";
import path from "path";
import server from "./server.js";
import yaml from "yaml";

const argv = process.argv;
const realArgv = argv.slice(2);

async function createConfig(target) {
  try {
    await fs.promises.mkdir(path.dirname(`${target}`), { recursive: true });
    await fs.promises.cp(
      path.join(import.meta.dirname, "config.yaml"),
      `${target}`,
    );
  } catch (error) {
    console.log(error);
  }
}

const command = {
  "-h": () =>
    console.log(
      "\t-h\thelp\n\t-cc [path]\tcreate config\texample: -cc ./kirby-config.yaml\n\t-c [path]\tconfig\texample: -c ./kirby-config.yaml",
    ),
  "-c": (config) => {
    fs.readFile(config, "utf8", (err, data) => {
      if (err) {
        console.log(err);
      } else {
        server(yaml.parse(data));
      }
    });
  },
  "-cc": createConfig,
};

if (realArgv[0] && Object.hasOwn(command, realArgv[0]) && realArgv[1]) {
  command[realArgv[0]](realArgv[1]);
} else {
  command["-h"]();
}
