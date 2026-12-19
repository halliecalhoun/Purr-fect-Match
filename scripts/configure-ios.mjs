import { readFileSync, writeFileSync } from "node:fs";

const storyboardPath = "ios/App/App/Base.lproj/LaunchScreen.storyboard";
let storyboard = readFileSync(storyboardPath, "utf8");
if (storyboard.includes('contentMode="scaleAspectFill"')) {
  storyboard = storyboard.replaceAll('contentMode="scaleAspectFill"', 'contentMode="scaleAspectFit"');
  writeFileSync(storyboardPath, storyboard);
  console.log("Updated", storyboardPath, "to scaleAspectFit");
} else if (!storyboard.includes('contentMode="scaleAspectFit"')) {
  console.error(storyboardPath, "has no splash contentMode to keep on scaleAspectFit");
  process.exitCode = 1;
}

const plistPath = "ios/App/App/Info.plist";
const locationUsage =
  "Purr-fect Match uses your location while the app is open to find a ZIP code and show adoptable pets near you. Your position stays on this device and is not stored.";

let xml = readFileSync(plistPath, "utf8");

function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function setString(key, value) {
  const pattern = new RegExp("(<key>" + key + "</key>\\s*<string>)[\\s\\S]*?(</string>)");
  const safe = escapeXml(value);
  if (pattern.test(xml)) {
    xml = xml.replace(pattern, "$1" + safe + "$2");
    return;
  }
  xml = xml.replace(
    "</dict>\n</plist>",
    "\t<key>" + key + "</key>\n\t<string>" + safe + "</string>\n</dict>\n</plist>"
  );
}

function setBool(key, value) {
  const tag = value ? "<true/>" : "<false/>";
  const pattern = new RegExp("<key>" + key + "</key>\\s*<(?:true|false)/>");
  if (pattern.test(xml)) {
    xml = xml.replace(pattern, "<key>" + key + "</key>\n\t" + tag);
    return;
  }
  xml = xml.replace(
    "</dict>\n</plist>",
    "\t<key>" + key + "</key>\n\t" + tag + "\n</dict>\n</plist>"
  );
}

setString("CFBundleDisplayName", "Purr-fect Match");
setString("NSLocationWhenInUseUsageDescription", locationUsage);
setString("NSLocationAlwaysAndWhenInUseUsageDescription", locationUsage);
setString("UIUserInterfaceStyle", "Light");
setBool("ITSAppUsesNonExemptEncryption", false);
setBool("UIViewControllerBasedStatusBarAppearance", true);
writeFileSync(plistPath, xml);
console.log("Updated", plistPath);

const projectPath = "ios/App/App.xcodeproj/project.pbxproj";
let project = readFileSync(projectPath, "utf8");
project = project.replace(/MARKETING_VERSION = [^;]+;/g, "MARKETING_VERSION = 1.0;");
project = project.replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, "CURRENT_PROJECT_VERSION = 1;");
writeFileSync(projectPath, project);
console.log("Set marketing version 1.0 and build 1");
