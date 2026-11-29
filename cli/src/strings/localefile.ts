import fs from 'node:fs';

type Messages = Record<string, string>;

function readText(filePath: string): string | undefined {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return undefined;
  }
}

export function readLocaleFile(filePath: string): {
  text: string | undefined;
  messages: Messages;
} {
  const text = readText(filePath);
  return { text, messages: text ? JSON.parse(text) : {} };
}

export function readKeptKeys(filePath: string): string[] {
  const text = readText(filePath);
  return text ? JSON.parse(text) : [];
}

export function mergeMessages(
  requiredKeys: Set<string>,
  existing: Messages
): { messages: Messages; added: string[]; removed: string[] } {
  const messages: Messages = {};
  const added: string[] = [];
  for (const key of requiredKeys) {
    if (Object.hasOwn(existing, key)) {
      messages[key] = existing[key] as string;
    } else {
      messages[key] = key;
      added.push(key);
    }
  }
  const removed = Object.keys(existing).filter((key) => !requiredKeys.has(key));
  return { messages, added, removed };
}

export function formatLocaleFile(messages: Messages): string {
  const lines = Object.entries(messages)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(
      ([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`
    );
  return `{\n${lines.join(',\n')}\n}\n`;
}
