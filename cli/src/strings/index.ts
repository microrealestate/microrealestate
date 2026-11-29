import fs from 'node:fs';
import path from 'node:path';
import { LOCALES } from '@microrealestate/shared';
import chalk from 'chalk';
import { type Harvest, REPO_ROOT } from './harvest.js';
import {
  formatLocaleFile,
  mergeMessages,
  readKeptKeys,
  readLocaleFile
} from './localefile.js';
import { TARGETS, type Target } from './targets.js';

function logHarvest(harvest: Harvest, keptKeysPath: string): void {
  console.log(
    `harvested ${harvest.keys.size} keys (${harvest.resolvedCount} from resolved dynamic calls)`
  );
  if (!harvest.unresolved.length) {
    return;
  }
  console.log(
    chalk.yellow(
      `${harvest.unresolved.length} call(s) could not be resolved statically. ` +
        `List their keys in ${path.relative(REPO_ROOT, keptKeysPath)}, or they are removed:`
    )
  );
  for (const line of harvest.unresolved.sort()) {
    console.log(`  ${line}`);
  }
}

function logKeys(title: string, keys: string[]): void {
  if (keys.length) {
    console.log(`  ${title}:`);
    for (const key of keys.sort()) {
      console.log(`    ${JSON.stringify(key)}`);
    }
  }
}

function updateTarget(target: Target, check: boolean): boolean {
  const dir = path.join(REPO_ROOT, target.dir);
  const localesDir = path.join(dir, target.localesDir);
  const keptKeysPath = path.join(localesDir, '.keptkeys.json');
  console.log(chalk.bold(`\n${target.name} (${target.dir})`));

  const harvest = target.harvest(dir);
  logHarvest(harvest, keptKeysPath);
  const requiredKeys = new Set([
    ...harvest.keys,
    ...readKeptKeys(keptKeysPath)
  ]);

  let upToDate = true;
  for (const locale of LOCALES) {
    const filePath = path.join(localesDir, target.localeFile(locale));
    const { text, messages: existing } = readLocaleFile(filePath);
    const { messages, added, removed } = mergeMessages(requiredKeys, existing);
    const content = formatLocaleFile(messages);
    const changed = content !== text;

    let status = 'up to date';
    if (changed && check) {
      status = chalk.red('out of date');
      upToDate = false;
    } else if (changed) {
      fs.writeFileSync(filePath, content, 'utf8');
      status = chalk.green('written');
    }
    console.log(
      `${locale}: ${status} (${added.length} added, ${removed.length} removed)`
    );
    logKeys('added', added);
    logKeys('removed', removed);
  }
  return upToDate;
}

export function updateStrings({
  check,
  only
}: {
  check: boolean;
  only?: string;
}): boolean {
  const targets = only
    ? TARGETS.filter((target) => target.name === only)
    : TARGETS;
  if (!targets.length) {
    const names = TARGETS.map((target) => target.name).join(', ');
    throw new Error(`unknown workspace "${only}" - choose one of: ${names}`);
  }

  let upToDate = true;
  for (const target of targets) {
    upToDate = updateTarget(target, check) && upToDate;
  }
  if (check && !upToDate) {
    console.log(
      chalk.red('\nLocale files are out of date. Run `yarn strings`.')
    );
  }
  return upToDate;
}
