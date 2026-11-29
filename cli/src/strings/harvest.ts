import path from 'node:path';
import { Node } from 'ts-morph';
import { resolveDynamicKeys, unwrap } from './resolve.js';

export const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..');

export interface Harvest {
  keys: Set<string>;
  unresolved: string[];
  resolvedCount: number;
}

export function emptyHarvest(): Harvest {
  return { keys: new Set(), unresolved: [], resolvedCount: 0 };
}

export function relativeToRepo(filePath: string): string {
  return path.relative(REPO_ROOT, filePath);
}

export function harvestArgument(
  harvest: Harvest,
  argument: Node | undefined,
  call: string,
  filePath: string
): void {
  const node = unwrap(argument);
  if (!node) {
    return;
  }
  if (
    Node.isStringLiteral(node) ||
    Node.isNoSubstitutionTemplateLiteral(node)
  ) {
    harvest.keys.add(node.getLiteralValue());
    return;
  }
  const resolved = resolveDynamicKeys(node);
  if (resolved.size) {
    harvest.resolvedCount += resolved.size;
    for (const key of resolved) {
      harvest.keys.add(key);
    }
    return;
  }
  const text = node.getText().replace(/\s+/g, ' ').slice(0, 60);
  harvest.unresolved.push(
    `${relativeToRepo(filePath)}:${node.getStartLineNumber()}  ${call}(${text})`
  );
}
