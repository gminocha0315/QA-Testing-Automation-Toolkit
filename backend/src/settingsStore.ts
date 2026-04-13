import fs from "fs";
import path from "path";
import { Settings } from "./types";

const SETTINGS_PATH = path.join(__dirname, "..", "settings.json");

const DEFAULT_SETTINGS: Settings = {
  jiraBaseUrl: "",
  jiraApiKey: "",
  jiraEmail: "",
  jiraProject: "VWO",
  jiraIssueType: "Bug",
  groqApiKey: "",
  githubPAT: "",
  aiProvider: "groq",
  aioAuthKey: "",
  losApiUrl: "",
  losApiKey: "",
};

export function loadSettings(): Settings {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      const data = fs.readFileSync(SETTINGS_PATH, "utf-8");
      return JSON.parse(data) as Settings;
    }
  } catch {
    // Return defaults on any error
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: Settings): void {
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2), "utf-8");
}
