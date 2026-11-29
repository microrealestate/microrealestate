import chalk from 'chalk';
import minimist from 'minimist';
import {
  displayHeader,
  displayHelp,
  resetData,
  seedDemo,
  seedDev
} from './commands.js';
import { updateStrings } from './strings/index.js';

const DEFAULT_APP_URL = 'http://localhost:8080';

function getArgs(): {
  command: string;
  helpArg: boolean;
  keep: boolean;
  url: string;
  check: boolean;
  only?: string;
} {
  const argv = minimist(process.argv.slice(2));
  const command = argv._.length ? argv._[0] || '' : '';
  const helpArg: boolean = !!(argv.h || argv.help);

  if (!['seeddemo', 'seeddev', 'resetdata', 'strings'].includes(command)) {
    displayHelp();
    return process.exit(1);
  }

  return {
    command,
    helpArg,
    keep: !!argv.keep,
    url: typeof argv.url === 'string' ? argv.url : DEFAULT_APP_URL,
    check: !!argv.check,
    only: typeof argv.only === 'string' ? argv.only : undefined
  };
}

async function main() {
  const { command, helpArg, keep, url, check, only } = getArgs();

  if (helpArg) {
    displayHelp();
    return process.exit(0);
  }

  if (command === 'strings') {
    try {
      return process.exit(updateStrings({ check, only }) ? 0 : 1);
    } catch (err) {
      console.error(chalk.red((err as Error).message));
      return process.exit(1);
    }
  }

  process.on('SIGINT', () => {});

  displayHeader();

  try {
    switch (command) {
      case 'seeddemo':
        await seedDemo({ url, keep });
        break;
      case 'seeddev':
        await seedDev({ url, keep });
        break;
      case 'resetdata':
        await resetData({ url });
        break;
      default:
    }
  } catch (err) {
    const error = err as Error;
    console.error(chalk.red(error.message), chalk.red(error.stack));
    process.exit(1);
  }
  process.exit(0);
}

main();
