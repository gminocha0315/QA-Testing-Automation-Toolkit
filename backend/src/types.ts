export interface Settings {
  jiraBaseUrl: string;
  jiraApiKey: string;
  jiraEmail: string;
  jiraProject: string;
  jiraIssueType: string;
  groqApiKey: string;
  aioAuthKey: string;
}

export interface TestCaseStep {
  step: string;
  data: string;
  expectedResult: string;
}

export interface TestCaseDraft {
  title: string;
  precondition: string;
  priority: string;
  type: string;
  steps: TestCaseStep[];
  tags: string[];
}
