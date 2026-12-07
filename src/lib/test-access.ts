let activeToken: string | null = null;

export function setTestAccessToken(token: string | null) {
  activeToken = token;
}

export function testAccessHeaders(): Record<string, string> {
  return activeToken ? { "x-test-token": activeToken } : {};
}