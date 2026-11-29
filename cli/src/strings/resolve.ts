import { type Identifier, Node } from 'ts-morph';

const MAX_RESOLVE_DEPTH = 8;
const ITERATION_METHODS = new Set([
  'map',
  'flatMap',
  'filter',
  'forEach',
  'find',
  'some',
  'every',
  'reduce'
]);
const ARRAY_PASSTHROUGH_METHODS = new Set([
  'filter',
  'slice',
  'sort',
  'reverse',
  'flat',
  'concat'
]);
const ARRAY_TRANSFORM_METHODS = new Set(['map', 'flatMap']);

interface Target {
  node: Node;
  mode: 'value' | 'arrayElement';
  injectProp?: string;
}

export function unwrap(node: Node | undefined): Node | undefined {
  let current = node;
  while (
    current &&
    (Node.isParenthesizedExpression(current) ||
      Node.isAsExpression(current) ||
      Node.isSatisfiesExpression(current) ||
      Node.isNonNullExpression(current) ||
      Node.isAwaitExpression(current))
  ) {
    current = current.getExpression();
  }
  return current;
}

function getIterationSourceArray(declaration: Node): Node | undefined {
  const fn = declaration.getParent();
  if (!fn || !(Node.isArrowFunction(fn) || Node.isFunctionExpression(fn))) {
    return undefined;
  }
  const call = fn.getParent();
  if (!Node.isCallExpression(call)) {
    return undefined;
  }
  const callee = unwrap(call.getExpression());
  if (
    !Node.isPropertyAccessExpression(callee) ||
    !ITERATION_METHODS.has(callee.getName())
  ) {
    return undefined;
  }
  return callee.getExpression();
}

function resolveIdentifierTargets(identifier: Identifier): Target[] {
  const targets: Target[] = [];
  for (const def of identifier.getDefinitionNodes()) {
    if (Node.isVariableDeclaration(def)) {
      const init = def.getInitializer();
      if (init) {
        targets.push({ node: init, mode: 'value' });
      }
    } else if (Node.isParameterDeclaration(def)) {
      const source = getIterationSourceArray(def);
      if (source) {
        targets.push({ node: source, mode: 'arrayElement' });
      }
    } else if (Node.isBindingElement(def)) {
      const propName = (
        def.getPropertyNameNode() ?? def.getNameNode()
      ).getText();
      const paramDecl = def.getFirstAncestor(Node.isParameterDeclaration);
      if (paramDecl) {
        const source = getIterationSourceArray(paramDecl);
        if (source) {
          targets.push({
            node: source,
            mode: 'arrayElement',
            injectProp: propName
          });
        }
      } else {
        const init = def
          .getFirstAncestor(Node.isVariableDeclaration)
          ?.getInitializer();
        if (init) {
          targets.push({ node: init, mode: 'value', injectProp: propName });
        }
      }
    }
  }
  return targets;
}

function collectKeys(
  node: Node | undefined,
  prop: string | undefined,
  viaIndex: boolean,
  keys: Set<string>,
  depth: number,
  visited: Set<Node>
): void {
  if (!node || depth > MAX_RESOLVE_DEPTH) {
    return;
  }
  const target = unwrap(node);
  if (!target || visited.has(target)) {
    return;
  }
  visited.add(target);
  const next = depth + 1;

  if (
    Node.isStringLiteral(target) ||
    Node.isNoSubstitutionTemplateLiteral(target)
  ) {
    if (!prop) {
      keys.add(target.getLiteralValue());
    }
    return;
  }

  if (Node.isIdentifier(target)) {
    for (const { mode, node: resolved, injectProp } of resolveIdentifierTargets(
      target
    )) {
      const effectiveProp = injectProp ?? prop;
      collectKeys(
        resolved,
        effectiveProp,
        mode === 'value' ? viaIndex : false,
        keys,
        next,
        visited
      );
    }
    return;
  }

  if (Node.isPropertyAccessExpression(target)) {
    collectKeys(
      target.getExpression(),
      target.getName(),
      false,
      keys,
      next,
      visited
    );
    return;
  }

  if (Node.isElementAccessExpression(target)) {
    collectKeys(target.getExpression(), prop, true, keys, next, visited);
    return;
  }

  if (Node.isConditionalExpression(target)) {
    collectKeys(target.getWhenTrue(), prop, viaIndex, keys, next, visited);
    collectKeys(target.getWhenFalse(), prop, viaIndex, keys, next, visited);
    return;
  }

  if (Node.isBinaryExpression(target)) {
    collectKeys(target.getLeft(), prop, viaIndex, keys, next, visited);
    collectKeys(target.getRight(), prop, viaIndex, keys, next, visited);
    return;
  }

  if (Node.isArrayLiteralExpression(target)) {
    for (const element of target.getElements()) {
      collectKeys(element, prop, false, keys, next, visited);
    }
    return;
  }

  if (Node.isObjectLiteralExpression(target)) {
    if (viaIndex) {
      for (const property of target.getProperties()) {
        if (Node.isPropertyAssignment(property)) {
          collectKeys(
            property.getInitializer(),
            prop,
            false,
            keys,
            next,
            visited
          );
        }
      }
    } else if (prop) {
      const property = target.getProperty(prop);
      if (property && Node.isPropertyAssignment(property)) {
        collectKeys(
          property.getInitializer(),
          undefined,
          false,
          keys,
          next,
          visited
        );
      }
    }
    return;
  }

  if (Node.isCallExpression(target)) {
    const callee = unwrap(target.getExpression());
    if (!Node.isPropertyAccessExpression(callee)) {
      return;
    }
    const method = callee.getName();
    if (ARRAY_TRANSFORM_METHODS.has(method)) {
      const callback = target.getArguments()[0];
      if (
        callback &&
        (Node.isArrowFunction(callback) || Node.isFunctionExpression(callback))
      ) {
        const body = callback.getBody();
        if (body && !Node.isBlock(body)) {
          collectKeys(body, prop, viaIndex, keys, next, visited);
        }
      }
    } else if (ARRAY_PASSTHROUGH_METHODS.has(method)) {
      collectKeys(callee.getExpression(), prop, viaIndex, keys, next, visited);
    }
  }
}

export function resolveDynamicKeys(node: Node | undefined): Set<string> {
  const keys = new Set<string>();
  collectKeys(node, undefined, false, keys, 0, new Set());
  return keys;
}
