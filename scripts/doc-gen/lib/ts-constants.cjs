/**
 * Shared parser for exported constants in our TypeScript config files
 * Inputs: a .ts file path, and the Prettier options to format values with
 * Outputs: each constant's name, one-line description and cleanly formatted value
 */

const fs = require('fs');
const prettier = require('prettier');
const ts = require('typescript');
const { leadingDoc } = require('./text.cjs');

const printer = ts.createPrinter({ removeComments: true });

// Drops `as const`, `satisfies` and other type-only syntax from a value
const stripTypeSyntax = (context) => {
  const visit = (node) =>
    ts.isAsExpression(node) || ts.isSatisfiesExpression(node)
      ? ts.visitNode(node.expression, visit)
      : ts.visitEachChild(node, visit, context);
  return (node) => ts.visitNode(node, visit);
};

/** Print a value without comments, formatted as Prettier would but with no `;` */
const formatValue = async (node, sourceFile, prettierOptions) => {
  const [value] = ts.transform(node, [stripTypeSyntax]).transformed;
  const code = printer.printNode(ts.EmitHint.Expression, value, sourceFile);
  const options = { ...prettierOptions, parser: 'typescript', printWidth: 80 };
  const formatted = await prettier.format(`export default ${code}`, options);
  return formatted.trim().replace(/^export default /, '').replace(/;$/, '');
};

/** Every exported constant in a file, with its value and description */
const parseConstants = async (filePath, prettierOptions) => {
  const sourceFile = ts.createSourceFile(
    filePath,
    fs.readFileSync(filePath, 'utf-8'),
    ts.ScriptTarget.Latest,
    true
  );
  const constants = [];

  for (const statement of sourceFile.statements) {
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!ts.isVariableStatement(statement) || !exported) continue;

    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      if (!init || ts.isArrowFunction(init) || ts.isFunctionExpression(init)) continue;

      constants.push({
        name: declaration.name.getText(sourceFile),
        description: leadingDoc(statement, sourceFile),
        value: await formatValue(init, sourceFile, prettierOptions),
      });
    }
  }

  return constants;
};

module.exports = { parseConstants };
