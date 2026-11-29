import fs from 'node:fs';
import path from 'node:path';
import { Node, Project, type SourceFile } from 'ts-morph';
import {
  emptyHarvest,
  type Harvest,
  harvestArgument,
  relativeToRepo
} from './harvest.js';
import { unwrap } from './resolve.js';

interface I18nNodeSources {
  code: string[];
  handlebars?: string[];
  ejs?: string[];
}

const HANDLEBARS_T_CALL =
  /(?:\{\{\{?|\()~?\s*t\s+(?:(['"])([\s\S]*?)\1|([^\s})]+))/g;
const EJS_TAG = /<%([_=\-#]?)([\s\S]*?)[-_]?%>/g;

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split('\n').length;
}

function ejsToScript(template: string): string {
  let script = '';
  let lastIndex = 0;
  for (const match of template.matchAll(EJS_TAG)) {
    const [tag, flag, code = ''] = match;
    const markup = template.slice(lastIndex, match.index);
    script += '\n'.repeat(markup.split('\n').length - 1);
    if (flag === '#') {
      script += '\n'.repeat(tag.split('\n').length - 1);
    } else if (flag === '=' || flag === '-') {
      script += `(${code});`;
    } else {
      script += `${code} `;
    }
    lastIndex = match.index + tag.length;
  }
  return script;
}

function isTranslationCallee(callee: Node | undefined): boolean {
  if (Node.isIdentifier(callee)) {
    return callee.getText() === '__';
  }
  if (!Node.isPropertyAccessExpression(callee)) {
    return false;
  }
  const name = callee.getName();
  return (
    name === '__' || (name === 't' && callee.getExpression().getText() === '_')
  );
}

function harvestCode(
  harvest: Harvest,
  sourceFile: SourceFile,
  filePath: string
): void {
  sourceFile.forEachDescendant((node) => {
    if (!Node.isCallExpression(node)) {
      return;
    }
    const callee = unwrap(node.getExpression());
    if (!callee || !isTranslationCallee(callee)) {
      return;
    }
    let key = unwrap(node.getArguments()[0]);
    if (key && Node.isObjectLiteralExpression(key)) {
      const phrase = key.getProperty('phrase');
      if (Node.isPropertyAssignment(phrase)) {
        key = phrase.getInitializer();
      } else if (Node.isShorthandPropertyAssignment(phrase)) {
        key = phrase.getNameNode();
      }
    }
    harvestArgument(harvest, key, callee.getText(), filePath);
  });
}

function harvestHandlebars(harvest: Harvest, filePath: string): void {
  const template = fs.readFileSync(filePath, 'utf8');
  for (const match of template.matchAll(HANDLEBARS_T_CALL)) {
    const [, , literal, expression] = match;
    if (literal !== undefined) {
      harvest.keys.add(literal);
    } else {
      harvest.unresolved.push(
        `${relativeToRepo(filePath)}:${lineOf(template, match.index)}  t ${expression}`
      );
    }
  }
}

export function harvestI18nNode(
  dir: string,
  { code, handlebars = [], ejs = [] }: I18nNodeSources
): Harvest {
  const project = new Project({
    tsConfigFilePath: path.join(dir, 'tsconfig.json'),
    compilerOptions: { allowJs: true },
    skipAddingFilesFromTsConfig: true
  });
  const harvest = emptyHarvest();

  const codeFiles = project.addSourceFilesAtPaths(
    code.map((glob) => path.join(dir, glob))
  );
  for (const sourceFile of codeFiles) {
    harvestCode(harvest, sourceFile, sourceFile.getFilePath());
  }

  const resolveGlobs = (globs: string[]) =>
    globs.flatMap((glob) =>
      fs.globSync(glob, { cwd: dir }).map((file) => path.join(dir, file))
    );
  const handlebarsFiles = resolveGlobs(handlebars);
  const ejsFiles = resolveGlobs(ejs);
  for (const filePath of handlebarsFiles) {
    harvestHandlebars(harvest, filePath);
  }
  for (const filePath of ejsFiles) {
    const script = project.createSourceFile(
      `${filePath}.js`,
      ejsToScript(fs.readFileSync(filePath, 'utf8')),
      { overwrite: true }
    );
    harvestCode(harvest, script, filePath);
  }

  console.log(
    `scanning ${codeFiles.length} code files and ${handlebarsFiles.length + ejsFiles.length} templates`
  );
  return harvest;
}
