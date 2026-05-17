export function isTypeScriptOrJavaScript(filePath: string): boolean {
  return /\.(tsx?|jsx?)$/i.test(filePath);
}

export function isPython(filePath: string): boolean {
  return /\.pyw?$/i.test(filePath);
}

export function isCpp(filePath: string): boolean {
  return /\.(?:cpp|cc|cxx|c|hpp|h|hh)$/i.test(filePath);
}

export function isAnalyzableLanguage(filePath: string): boolean {
  return (
    isTypeScriptOrJavaScript(filePath) ||
    isPython(filePath) ||
    isCpp(filePath)
  );
}
