import path from 'node:path';
import { type CallExpression, Node, Project, type SourceFile } from 'ts-morph';
import {
  emptyHarvest,
  type Harvest,
  harvestArgument,
  REPO_ROOT
} from './harvest.js';
import { unwrap } from './resolve.js';

const TRANSLATOR_FACTORIES = new Set([
  'useTranslations',
  'getTranslations',
  'createTranslator'
]);
const TRANSLATOR_MEMBERS = new Set(['rich', 'markup', 'raw']);
const YUP_MESSAGE_ARG_INDEX: Record<string, number> = {
  test: 1,
  required: 0,
  defined: 0,
  typeError: 0,
  email: 0,
  url: 0,
  positive: 0,
  negative: 0,
  integer: 0,
  emails: 0,
  min: 1,
  max: 1,
  moreThan: 1,
  lessThan: 1,
  length: 1,
  matches: 1,
  oneOf: 1,
  notOneOf: 1
};
const IMPORTS_YUP = /from\s+['"]yup['"]|require\(\s*['"]yup['"]\s*\)/;
const COMMONUI_SRC =
  path.join(REPO_ROOT, 'webapps', 'commonui', 'src') + path.sep;

function messageProperty(node: Node | undefined): Node | undefined {
  const options = unwrap(node);
  if (!options || !Node.isObjectLiteralExpression(options)) {
    return undefined;
  }
  const property = options.getProperty('message');
  return property && Node.isPropertyAssignment(property)
    ? property.getInitializer()
    : undefined;
}

function yupMessageKey(node: Node | undefined): Node | undefined {
  let message = unwrap(node);
  if (message && Node.isArrayLiteralExpression(message)) {
    message = unwrap(message.getElements()[0]);
  }
  if (
    !message ||
    Node.isArrowFunction(message) ||
    Node.isFunctionExpression(message)
  ) {
    return undefined;
  }
  return message;
}

function translatorNames(sourceFile: SourceFile): Set<string> {
  const names = new Set(['t']);
  sourceFile.forEachDescendant((node) => {
    if (!Node.isVariableDeclaration(node)) {
      return;
    }
    const init = unwrap(node.getInitializer());
    if (!init || !Node.isCallExpression(init)) {
      return;
    }
    const callee = unwrap(init.getExpression());
    const name = node.getNameNode();
    if (
      Node.isIdentifier(callee) &&
      TRANSLATOR_FACTORIES.has(callee.getText()) &&
      Node.isIdentifier(name)
    ) {
      names.add(name.getText());
    }
  });
  return names;
}

function harvestFile(harvest: Harvest, sourceFile: SourceFile): void {
  const filePath = sourceFile.getFilePath();
  const translators = translatorNames(sourceFile);
  const usesYup = IMPORTS_YUP.test(sourceFile.getFullText());

  const isTranslationCallee = (callee: Node | undefined): boolean => {
    if (Node.isIdentifier(callee)) {
      return translators.has(callee.getText());
    }
    if (Node.isPropertyAccessExpression(callee)) {
      const object = callee.getExpression();
      return (
        Node.isIdentifier(object) &&
        translators.has(object.getText()) &&
        TRANSLATOR_MEMBERS.has(callee.getName())
      );
    }
    return false;
  };

  const harvestYupPositional = (node: CallExpression, method: string) => {
    const args = node.getArguments();
    let message = args[YUP_MESSAGE_ARG_INDEX[method] ?? 0];
    const first = unwrap(args[0]);
    if (method === 'test' && first && Node.isObjectLiteralExpression(first)) {
      message = messageProperty(first);
    }
    const key = yupMessageKey(message);
    if (key) {
      harvestArgument(harvest, key, method, filePath);
    }
  };

  sourceFile.forEachDescendant((node) => {
    if (!Node.isCallExpression(node)) {
      return;
    }
    const callee = unwrap(node.getExpression());
    if (
      Node.isPropertyAccessExpression(callee) &&
      callee.getName() === 'createError'
    ) {
      const key = yupMessageKey(messageProperty(node.getArguments()[0]));
      if (key) {
        harvestArgument(harvest, key, 'createError', filePath);
      }
      return;
    }
    if (
      usesYup &&
      Node.isPropertyAccessExpression(callee) &&
      Object.hasOwn(YUP_MESSAGE_ARG_INDEX, callee.getName())
    ) {
      harvestYupPositional(node, callee.getName());
      return;
    }
    if (isTranslationCallee(callee)) {
      harvestArgument(harvest, node.getArguments()[0], 't', filePath);
    }
  });
}

export function harvestNextIntl(appDir: string): Harvest {
  const project = new Project({
    tsConfigFilePath: path.join(appDir, 'tsconfig.json'),
    compilerOptions: { allowJs: true, jsx: 1 },
    skipAddingFilesFromTsConfig: true
  });
  project.addSourceFilesAtPaths(path.join(appDir, 'src/**/*.{js,jsx,ts,tsx}'));
  const appFilePaths = new Set<string>(
    project.getSourceFiles().map((file) => file.getFilePath())
  );
  project.resolveSourceFileDependencies();

  const scopedFiles = project
    .getSourceFiles()
    .filter(
      (file) =>
        appFilePaths.has(file.getFilePath()) ||
        file.getFilePath().startsWith(COMMONUI_SRC)
    );
  const sharedCount = scopedFiles.length - appFilePaths.size;
  if (sharedCount === 0) {
    throw new Error(
      `no files resolved from ${COMMONUI_SRC} - module resolution is broken, ` +
        'so every shared key would be removed. Run `yarn install` and retry.'
    );
  }
  console.log(
    `scanning ${appFilePaths.size} app files and ${sharedCount} commonui files they reach`
  );

  const harvest = emptyHarvest();
  for (const sourceFile of scopedFiles) {
    harvestFile(harvest, sourceFile);
  }
  return harvest;
}
