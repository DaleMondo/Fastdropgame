import fs from "node:fs";

const config = JSON.parse(fs.readFileSync("/tmp/fast-drop-store-config.json", "utf8"));
const eas = JSON.parse(fs.readFileSync("eas.json", "utf8"));
const checks = {
  name: config.name,
  version: config.version,
  iosBuild: config.ios?.buildNumber,
  iosBundle: config.ios?.bundleIdentifier,
  androidVersionCode: config.android?.versionCode,
  androidPackage: config.android?.package,
  permissions: config.android?.permissions ?? [],
  easProductionBuild: Boolean(eas.build?.production),
  easProductionSubmit: Boolean(eas.submit?.production),
};
console.log(JSON.stringify(checks, null, 2));
const valid = checks.name === "Fast Drop"
  && checks.version === "1.0.1"
  && checks.iosBuild === "2"
  && checks.androidVersionCode === 2
  && !checks.permissions.includes("android.permission.RECORD_AUDIO")
  && checks.easProductionBuild
  && checks.easProductionSubmit;
if (!valid) process.exit(1);
