/**
 * EXAMPROCTOR v6.0 CLOUD — MONACO VS CODE EXTENSIONS BUNDLE
 * Implements 5 popular VS Code extensions directly inside the browser editor:
 * 1. JellyFish Theme (pawelzborkar.jellyfish)
 * 2. Error Lens (usernamehw.errorlens) - Inline error/warning highlighting
 * 3. Indent Rainbow (oderwat.vscode-indent-rainbow) - Alternating indentation guides
 * 4. Auto Close Tag (formulahendry.auto-close-tag) - Automatic HTML/XML tag closing
 * 5. Pylance & Polyglot IntelliSense (ms-python.vscode-pylance) - Deep Learning & Language snippets
 */

// 1. JellyFish Theme Definition (Pawel Borkar Official Palette)
let themeRegistered = false;
export function registerJellyFishTheme(monaco) {
  if (themeRegistered) return;
  themeRegistered = true;
  monaco.editor.defineTheme('jellyfish', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'e2e8f0', background: '131421' },
      { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
      { token: 'keyword', foreground: '00e8c6', fontStyle: 'bold' },
      { token: 'keyword.control', foreground: '9b6bdf' },
      { token: 'operator', foreground: '00e8c6' },
      { token: 'string', foreground: 'f1fa8c' },
      { token: 'string.escape', foreground: '9b6bdf' },
      { token: 'number', foreground: 'ff79c6' },
      { token: 'type', foreground: '8be9fd', fontStyle: 'italic' },
      { token: 'class', foreground: '8be9fd' },
      { token: 'function', foreground: '50fa7b' },
      { token: 'identifier', foreground: 'e2e8f0' },
      { token: 'variable', foreground: 'ffb86c' },
      { token: 'variable.parameter', foreground: 'ffb86c', fontStyle: 'italic' },
      { token: 'delimiter', foreground: '9b6bdf' },
      { token: 'tag', foreground: 'ff79c6', fontStyle: 'bold' },
      { token: 'tag.id', foreground: '8be9fd' },
      { token: 'attribute.name', foreground: '00e8c6' },
      { token: 'attribute.value', foreground: 'f1fa8c' }
    ],
    colors: {
      'editor.background': '#131421',
      'editor.foreground': '#e2e8f0',
      'editorCursor.foreground': '#00e8c6',
      'editor.lineHighlightBackground': '#1b1c31',
      'editorLineNumber.foreground': '#6272a4',
      'editorLineNumber.activeForeground': '#00e8c6',
      'editor.selectionBackground': '#23254180',
      'editor.inactiveSelectionBackground': '#23254140',
      'editorIndentGuide.background': '#232541',
      'editorIndentGuide.activeBackground': '#00e8c6',
      'editorBracketMatch.background': '#00e8c630',
      'editorBracketMatch.border': '#00e8c6'
    }
  });
}

// 1b. Antigravity Obsidian Dark Theme Definition (Exact Google Antigravity dark IDE palette)
let antigravityThemeRegistered = false;
export function registerAntigravityDarkTheme(monaco) {
  if (antigravityThemeRegistered) return;
  antigravityThemeRegistered = true;
  monaco.editor.defineTheme('antigravity-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'e1e3e8', background: '060608' },
      { token: 'comment', foreground: '646875', fontStyle: 'italic' },
      { token: 'keyword', foreground: '569cd6', fontStyle: 'bold' },
      { token: 'keyword.control', foreground: 'c586c0' },
      { token: 'operator', foreground: 'd4d4d4' },
      { token: 'string', foreground: 'ce9178' },
      { token: 'string.escape', foreground: 'd7ba7d' },
      { token: 'number', foreground: 'b5cea8' },
      { token: 'type', foreground: '4ec9b0', fontStyle: 'italic' },
      { token: 'class', foreground: '4ec9b0' },
      { token: 'function', foreground: 'dcdcaa' },
      { token: 'identifier', foreground: '9cdcfe' },
      { token: 'variable', foreground: '9cdcfe' },
      { token: 'variable.parameter', foreground: '9cdcfe', fontStyle: 'italic' },
      { token: 'delimiter', foreground: '808080' },
      { token: 'tag', foreground: '569cd6', fontStyle: 'bold' },
      { token: 'tag.id', foreground: '9cdcfe' },
      { token: 'attribute.name', foreground: '9cdcfe' },
      { token: 'attribute.value', foreground: 'ce9178' }
    ],
    colors: {
      'editor.background': '#060608',
      'editor.foreground': '#e1e3e8',
      'editorCursor.foreground': '#3b82f6',
      'editor.lineHighlightBackground': '#111015',
      'editorLineNumber.foreground': '#5f616d',
      'editorLineNumber.activeForeground': '#f3f4f6',
      'editor.selectionBackground': '#264f7880',
      'editor.inactiveSelectionBackground': '#264f7840',
      'editorIndentGuide.background': '#1e2028',
      'editorIndentGuide.activeBackground': '#3b82f6',
      'editorBracketMatch.background': '#3b82f630',
      'editorBracketMatch.border': '#3b82f6'
    }
  });
}

// 2. Error Lens Extension (usernamehw.errorlens)
export function setupErrorLens(editor, monaco) {
  let decorations = [];

  const updateErrorLensDecorations = () => {
    const model = editor.getModel();
    if (!model) return;

    const markers = monaco.editor.getModelMarkers({ resource: model.uri });
    const newDecorations = [];

    for (const marker of markers) {
      const isError = marker.severity === monaco.MarkerSeverity.Error;
      const isWarning = marker.severity === monaco.MarkerSeverity.Warning;

      if (!isError && !isWarning) continue;

      const line = marker.startLineNumber;
      const msg = marker.message.replace(/\r?\n/g, ' ');
      const icon = isError ? '❌' : '⚠️';

      newDecorations.push({
        range: new monaco.Range(line, 1, line, model.getLineMaxColumn(line)),
        options: {
          isWholeLine: true,
          className: isError ? 'error-lens-line-error' : 'error-lens-line-warning',
          after: {
            content: `   ${icon} ${msg}`,
            inlineClassName: isError ? 'error-lens-msg-error' : 'error-lens-msg-warning'
          }
        }
      });
    }

    decorations = editor.deltaDecorations(decorations, newDecorations);
  };

  const markerListener = monaco.editor.onDidChangeMarkers((uris) => {
    const model = editor.getModel();
    if (model && uris.some(u => u.toString() === model.uri.toString())) {
      updateErrorLensDecorations();
    }
  });

  return () => {
    markerListener.dispose();
  };
}

// 3. Auto Close Tag Extension (formulahendry.auto-close-tag)
export function setupAutoCloseTag(editor, monaco) {
  const disposable = editor.onDidChangeModelContent((e) => {
    if (!e.changes || e.changes.length === 0) return;

    const change = e.changes[0];
    if (change.text !== '>') return;

    const model = editor.getModel();
    if (!model) return;
    const langId = model.getLanguageId ? model.getLanguageId() : '';
    if (!['html', 'xml', 'php', 'javascript', 'typescript'].includes(langId)) return;
    if (['javascript', 'typescript'].includes(langId) && !/\.(jsx|tsx)$/.test(model.uri.path || '')) return;

    const position = editor.getPosition();
    if (!position) return;

    // Get text before cursor on current line
    const lineText = model.getLineContent(position.lineNumber);
    const beforeCursor = lineText.substring(0, position.column - 1);

    // Regex to match opening tag: <tag (with optional attributes), but not self-closing or closing tags
    const match = beforeCursor.match(/<([_a-zA-Z0-9-]+)(?:\s+[^<>]*)?$/);
    if (!match) return;

    const tagName = match[1];
    // Void HTML tags that should NOT be closed
    const voidTags = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];
    if (voidTags.includes(tagName.toLowerCase())) return;

    const closeTag = `</${tagName}>`;

    // Insert closing tag and keep cursor in the middle
    editor.executeEdits('auto-close-tag', [
      {
        range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column),
        text: closeTag,
        forceMoveMarkers: false
      }
    ]);
  });

  return () => disposable.dispose();
}

// 4. Pylance & Polyglot IntelliSense Snippets, Standard Library & Signature Hints
let intelliSenseRegistered = false;
export function registerPylanceIntelliSense(monaco) {
  if (intelliSenseRegistered) return;
  intelliSenseRegistered = true;

  // ---------------------------------------------------------------------------
  // Python IntelliSense & Signature Help
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('python', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      const suggestions = [
        // Builtin Functions
        { label: 'print', kind: monaco.languages.CompletionItemKind.Function, insertText: 'print(${1:value})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'print(*values, sep=" ", end="\\n", file=sys.stdout, flush=False)\nPrints values to a stream or stdout.', range },
        { label: 'len', kind: monaco.languages.CompletionItemKind.Function, insertText: 'len(${1:object})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'len(obj) -> int\nReturn the number of items in a sequence or collection.', range },
        { label: 'range', kind: monaco.languages.CompletionItemKind.Function, insertText: 'range(${1:stop})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'range(stop) or range(start, stop[, step])\nProduces a sequence of integers.', range },
        { label: 'input', kind: monaco.languages.CompletionItemKind.Function, insertText: 'input(${1:"Prompt: "})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'input(prompt="") -> str\nRead a string from standard input.', range },
        { label: 'enumerate', kind: monaco.languages.CompletionItemKind.Function, insertText: 'enumerate(${1:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'enumerate(iterable, start=0)\nYields (index, item) pairs from iterable.', range },
        { label: 'zip', kind: monaco.languages.CompletionItemKind.Function, insertText: 'zip(${1:iter1}, ${2:iter2})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'zip(*iterables) -> iterator of tuples\nAggregates elements from each iterable.', range },
        { label: 'sum', kind: monaco.languages.CompletionItemKind.Function, insertText: 'sum(${1:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'sum(iterable, start=0) -> number\nSums the items of an iterable from left to right.', range },
        { label: 'sorted', kind: monaco.languages.CompletionItemKind.Function, insertText: 'sorted(${1:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'sorted(iterable, /, *, key=None, reverse=False)\nReturns a new list containing all sorted items.', range },
        { label: 'map', kind: monaco.languages.CompletionItemKind.Function, insertText: 'map(${1:func}, ${2:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'map(func, *iterables) -> map object\nApplies function to every item of iterable.', range },
        { label: 'filter', kind: monaco.languages.CompletionItemKind.Function, insertText: 'filter(${1:func}, ${2:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'filter(func, iterable) -> filter object\nYields items for which func(item) is true.', range },
        { label: 'abs', kind: monaco.languages.CompletionItemKind.Function, insertText: 'abs(${1:x})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'abs(x) -> number\nReturns the absolute value of the argument.', range },
        { label: 'round', kind: monaco.languages.CompletionItemKind.Function, insertText: 'round(${1:number}, ${2:ndigits})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'round(number, ndigits=None)\nRounds number to given decimal precision.', range },
        { label: 'open', kind: monaco.languages.CompletionItemKind.Function, insertText: 'open(${1:filename}, "${2:r}", encoding="utf-8")', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'open(file, mode="r", encoding=None)\nOpens file and returns a stream.', range },
        // Container Methods
        { label: 'append', kind: monaco.languages.CompletionItemKind.Method, insertText: 'append(${1:item})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'list.append(object)\nAppends object to end of list.', range },
        { label: 'extend', kind: monaco.languages.CompletionItemKind.Method, insertText: 'extend(${1:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'list.extend(iterable)\nExtends list by appending all items from iterable.', range },
        { label: 'pop', kind: monaco.languages.CompletionItemKind.Method, insertText: 'pop(${1:index})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'list.pop([index=-1]) -> item\nRemoves and returns item at index.', range },
        { label: 'get', kind: monaco.languages.CompletionItemKind.Method, insertText: 'get(${1:key}, ${2:default})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'dict.get(key, default=None) -> value\nReturns value for key if key exists.', range },
        { label: 'items', kind: monaco.languages.CompletionItemKind.Method, insertText: 'items()', documentation: 'dict.items() -> view of (key, value) pairs', range },
        { label: 'keys', kind: monaco.languages.CompletionItemKind.Method, insertText: 'keys()', documentation: 'dict.keys() -> view of dict keys', range },
        { label: 'values', kind: monaco.languages.CompletionItemKind.Method, insertText: 'values()', documentation: 'dict.values() -> view of dict values', range },
        { label: 'split', kind: monaco.languages.CompletionItemKind.Method, insertText: 'split(${1:" "})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'str.split(sep=None) -> list of strings', range },
        { label: 'join', kind: monaco.languages.CompletionItemKind.Method, insertText: 'join(${1:iterable})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'str.join(iterable) -> str\nConcatenates string iterable.', range },
        { label: 'strip', kind: monaco.languages.CompletionItemKind.Method, insertText: 'strip()', documentation: 'str.strip([chars]) -> str\nRemoves leading and trailing whitespace.', range },
        // Snippets
        { label: 'for_loop', kind: monaco.languages.CompletionItemKind.Snippet, insertText: 'for ${1:item} in ${2:iterable}:\n    ${0:pass}', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Python for loop snippet', range },
        { label: 'def_func', kind: monaco.languages.CompletionItemKind.Snippet, insertText: 'def ${1:func_name}(${2:args}):\n    ${0:pass}', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Function definition snippet', range },
        { label: 'if_main', kind: monaco.languages.CompletionItemKind.Snippet, insertText: 'if __name__ == "__main__":\n    ${0:main()}', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Script execution entry point', range },
        // Deep Learning & Algorithms
        {
          label: 'torch_model',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: [
            'import torch',
            'import torch.nn as nn',
            '',
            'class ${1:NeuralNet}(nn.Module):',
            '    def __init__(self, in_features, num_classes):',
            '        super().__init__()',
            '        self.fc = nn.Sequential(',
            '            nn.Linear(in_features, 64),',
            '            nn.ReLU(),',
            '            nn.Linear(64, num_classes)',
            '        )',
            '',
            '    def forward(self, x):',
            '        return self.fc(x)',
            ''
          ].join('\n'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'PyTorch Neural Network Module Template',
          range
        },
        {
          label: 'import_datascience',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: [
            'import numpy as np',
            'import pandas as pd',
            'import matplotlib.pyplot as plt',
            'from sklearn.model_selection import train_test_split',
            'from sklearn.metrics import accuracy_score'
          ].join('\n'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Import common Data Science & Machine Learning libraries',
          range
        },
        {
          label: 'bfs_shortest_path',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: [
            'from collections import deque',
            '',
            'def bfs(graph, start, goal):',
            '    queue = deque([[start]])',
            '    visited = {start}',
            '    while queue:',
            '        path = queue.popleft()',
            '        node = path[-1]',
            '        if node == goal:',
            '            return path',
            '        for neighbor in graph.get(node, []):',
            '            if neighbor not in visited:',
            '                visited.add(neighbor)',
            '                queue.append(path + [neighbor])',
            '    return None'
          ].join('\n'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Breadth-First Search Algorithm',
          range
        },
        {
          label: 'dijkstra_shortest_path',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: [
            'import heapq',
            '',
            'def dijkstra(graph, start):',
            '    distances = {node: float("inf") for node in graph}',
            '    distances[start] = 0',
            '    pq = [(0, start)]',
            '    while pq:',
            '        current_dist, current_node = heapq.heappop(pq)',
            '        if current_dist > distances[current_node]:',
            '            continue',
            '        for neighbor, weight in graph[current_node].items():',
            '            dist = current_dist + weight',
            '            if dist < distances[neighbor]:',
            '                distances[neighbor] = dist',
            '                heapq.heappush(pq, (dist, neighbor))',
            '    return distances'
          ].join('\n'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Dijkstra Shortest Path with Priority Queue',
          range
        }
      ];

      return { suggestions };
    }
  });

  // Python Signature Help Provider
  monaco.languages.registerSignatureHelpProvider('python', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => {
      const line = model.getLineContent(position.lineNumber).substring(0, position.column - 1);
      const match = line.match(/([a-zA-Z_]\w*)\s*\([^()]*$/);
      if (!match) return null;
      const fnName = match[1];
      const sigMap = {
        print: { label: 'print(*values, sep=" ", end="\\n", file=sys.stdout, flush=False)', doc: 'Prints values to a stream or stdout.' },
        range: { label: 'range([start, ]stop[, step])', doc: 'Produces a sequence of integers from start to stop by step.' },
        len: { label: 'len(s: Sized) -> int', doc: 'Return the number of items of a sequence or collection.' },
        input: { label: 'input(prompt: str = "") -> str', doc: 'Read a string from standard input.' },
        enumerate: { label: 'enumerate(iterable, start=0)', doc: 'Return an enumerate object yielding (index, item) pairs.' },
        sorted: { label: 'sorted(iterable, /, *, key=None, reverse=False)', doc: 'Return a new list containing all items in sorted order.' },
        sum: { label: 'sum(iterable, /, start=0)', doc: 'Return the sum of an iterable and start value.' },
        open: { label: 'open(file, mode="r", buffering=-1, encoding=None)', doc: 'Open file and return a stream.' }
      };
      const info = sigMap[fnName];
      if (!info) return null;
      return {
        value: {
          signatures: [{ label: info.label, documentation: info.doc, parameters: [] }],
          activeSignature: 0,
          activeParameter: 0
        },
        dispose: () => {}
      };
    }
  });

  // ---------------------------------------------------------------------------
  // C / C++ IntelliSense & Signature Help
  // ---------------------------------------------------------------------------
  const cppSuggestionsProvider = (model, position) => {
    const word = model.getWordUntilPosition(position);
    const range = {
      startLineNumber: position.lineNumber,
      endLineNumber: position.lineNumber,
      startColumn: word.startColumn,
      endColumn: word.endColumn
    };

    const suggestions = [
      { label: 'printf', kind: monaco.languages.CompletionItemKind.Function, insertText: 'printf("${1:%s}\\n", ${2:args});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'int printf(const char *format, ...)\nPrints formatted output to stdout.', range },
      { label: 'scanf', kind: monaco.languages.CompletionItemKind.Function, insertText: 'scanf("${1:%d}", &${2:variable});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'int scanf(const char *format, ...)\nReads formatted input from stdin.', range },
      { label: 'malloc', kind: monaco.languages.CompletionItemKind.Function, insertText: '(${1:int*})malloc(${2:size} * sizeof(${1:int}));', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'void *malloc(size_t size)\nAllocates uninitialized memory block.', range },
      { label: 'free', kind: monaco.languages.CompletionItemKind.Function, insertText: 'free(${1:ptr});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'void free(void *ptr)\nDeallocates memory block previously allocated.', range },
      { label: 'strlen', kind: monaco.languages.CompletionItemKind.Function, insertText: 'strlen(${1:str})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'size_t strlen(const char *str)\nComputes length of null-terminated string.', range },
      { label: 'strcmp', kind: monaco.languages.CompletionItemKind.Function, insertText: 'strcmp(${1:str1}, ${2:str2})', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'int strcmp(const char *str1, const char *str2)\nCompares two strings lexicographically.', range },
      { label: 'cout', kind: monaco.languages.CompletionItemKind.Variable, insertText: 'std::cout << ${1:value} << "\\n";', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'std::cout standard character output stream.', range },
      { label: 'cin', kind: monaco.languages.CompletionItemKind.Variable, insertText: 'std::cin >> ${1:variable};', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'std::cin standard character input stream.', range },
      { label: 'vector', kind: monaco.languages.CompletionItemKind.Class, insertText: 'std::vector<${1:int}> ${2:vec};', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'std::vector dynamic contiguous array container.', range },
      { label: 'sort', kind: monaco.languages.CompletionItemKind.Function, insertText: 'std::sort(${1:vec}.begin(), ${1:vec}.end());', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'std::sort(first, last)\nSorts elements into ascending order.', range },
      { label: 'for_loop', kind: monaco.languages.CompletionItemKind.Snippet, insertText: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n    ${0}\n}', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Standard counting for-loop.', range },
      {
        label: 'cpp_boilerplate',
        kind: monaco.languages.CompletionItemKind.Snippet,
        insertText: [
          '#include <iostream>',
          '#include <vector>',
          '#include <string>',
          '#include <algorithm>',
          '#include <map>',
          '',
          'using namespace std;',
          '',
          'int main() {',
          '    ios_base::sync_with_stdio(false);',
          '    cin.tie(NULL);',
          '    ',
          '    ${1:// Solution code here}',
          '    ',
          '    return 0;',
          '}'
        ].join('\n'),
        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        documentation: 'C++ Fast I/O Boilerplate',
        range
      }
    ];

    return { suggestions };
  };

  monaco.languages.registerCompletionItemProvider('cpp', { provideCompletionItems: cppSuggestionsProvider });
  monaco.languages.registerCompletionItemProvider('c', { provideCompletionItems: cppSuggestionsProvider });

  const cppSignatureHelpProvider = {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => {
      const line = model.getLineContent(position.lineNumber).substring(0, position.column - 1);
      const match = line.match(/([a-zA-Z_]\w*)\s*\([^()]*$/);
      if (!match) return null;
      const fnName = match[1];
      const sigMap = {
        printf: { label: 'int printf(const char *format, ...)', doc: 'Prints formatted output to stdout.' },
        scanf: { label: 'int scanf(const char *format, ...)', doc: 'Reads formatted input from stdin.' },
        malloc: { label: 'void *malloc(size_t size)', doc: 'Allocates size bytes of uninitialized memory.' },
        free: { label: 'void free(void *ptr)', doc: 'Deallocates memory pointed to by ptr.' },
        strlen: { label: 'size_t strlen(const char *str)', doc: 'Computes length of null-terminated string.' },
        strcmp: { label: 'int strcmp(const char *str1, const char *str2)', doc: 'Compares two strings lexicographically.' }
      };
      const info = sigMap[fnName];
      if (!info) return null;
      return {
        value: {
          signatures: [{ label: info.label, documentation: info.doc, parameters: [] }],
          activeSignature: 0,
          activeParameter: 0
        },
        dispose: () => {}
      };
    }
  };
  monaco.languages.registerSignatureHelpProvider('cpp', cppSignatureHelpProvider);
  monaco.languages.registerSignatureHelpProvider('c', cppSignatureHelpProvider);

  // ---------------------------------------------------------------------------
  // Java IntelliSense & Signature Help
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('java', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      const suggestions = [
        { label: 'System.out.println', kind: monaco.languages.CompletionItemKind.Method, insertText: 'System.out.println(${1:value});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Prints a value to stdout and terminates the line.', range },
        { label: 'System.out.print', kind: monaco.languages.CompletionItemKind.Method, insertText: 'System.out.print(${1:value});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Prints a value to stdout without terminating the line.', range },
        { label: 'Scanner', kind: monaco.languages.CompletionItemKind.Class, insertText: 'Scanner ${1:sc} = new Scanner(System.in);', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Scanner for parsing primitive types from stdin.', range },
        { label: 'ArrayList', kind: monaco.languages.CompletionItemKind.Class, insertText: 'ArrayList<${1:Integer}> ${2:list} = new ArrayList<>();', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Resizable-array implementation of the List interface.', range },
        { label: 'HashMap', kind: monaco.languages.CompletionItemKind.Class, insertText: 'HashMap<${1:String}, ${2:Integer}> ${3:map} = new HashMap<>();', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Hash table based implementation of Map.', range },
        { label: 'Arrays.sort', kind: monaco.languages.CompletionItemKind.Method, insertText: 'Arrays.sort(${1:arr});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Sorts specified array into ascending numerical/natural order.', range },
        { label: 'Collections.sort', kind: monaco.languages.CompletionItemKind.Method, insertText: 'Collections.sort(${1:list});', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Sorts specified list into ascending order.', range },
        { label: 'for_loop', kind: monaco.languages.CompletionItemKind.Snippet, insertText: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    ${0}\n}', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, documentation: 'Standard counting for-loop.', range },
        {
          label: 'java_main',
          kind: monaco.languages.CompletionItemKind.Snippet,
          insertText: [
            'import java.util.*;',
            '',
            'public class ${1:Solution} {',
            '    public static void main(String[] args) {',
            '        Scanner sc = new Scanner(System.in);',
            '        ${2:// Implementation}',
            '    }',
            '}'
          ].join('\n'),
          insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: 'Java Solution Class Scaffolding',
          range
        }
      ];

      return { suggestions };
    }
  });

  monaco.languages.registerSignatureHelpProvider('java', {
    signatureHelpTriggerCharacters: ['(', ','],
    provideSignatureHelp: (model, position) => {
      const line = model.getLineContent(position.lineNumber).substring(0, position.column - 1);
      const match = line.match(/([a-zA-Z_]\w*)\s*\([^()]*$/);
      if (!match) return null;
      const fnName = match[1];
      const sigMap = {
        println: { label: 'void println(Object x)', doc: 'Prints an Object and then terminates the line.' },
        print: { label: 'void print(Object x)', doc: 'Prints an Object to stdout.' },
        max: { label: 'int max(int a, int b) / double max(double a, double b)', doc: 'Returns the greater of two values.' },
        min: { label: 'int min(int a, int b) / double min(double a, double b)', doc: 'Returns the smaller of two values.' },
        pow: { label: 'double pow(double a, double b)', doc: 'Returns the value of the first argument raised to the power of the second.' },
        sqrt: { label: 'double sqrt(double a)', doc: 'Returns the correctly rounded positive square root of a double value.' }
      };
      const info = sigMap[fnName];
      if (!info) return null;
      return {
        value: {
          signatures: [{ label: info.label, documentation: info.doc, parameters: [] }],
          activeSignature: 0,
          activeParameter: 0
        },
        dispose: () => {}
      };
    }
  });

  // ---------------------------------------------------------------------------
  // SQL IntelliSense
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('sql', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      const keywords = [
        'SELECT', 'FROM', 'WHERE', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
        'CREATE TABLE', 'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'JOIN', 'INNER JOIN',
        'LEFT JOIN', 'RIGHT JOIN', 'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'ASC', 'DESC',
        'LIMIT', 'DISTINCT', 'UNION', 'LIKE', 'IN', 'BETWEEN', 'AND', 'OR', 'NOT', 'NULL',
        'IS NULL', 'IS NOT NULL', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE'
      ];

      const suggestions = keywords.map((kw) => ({
        label: kw,
        kind: kw.includes('(') || ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE'].includes(kw)
          ? monaco.languages.CompletionItemKind.Function
          : monaco.languages.CompletionItemKind.Keyword,
        insertText: kw,
        documentation: `SQL Keyword / Function: ${kw}`,
        range
      }));

      suggestions.push({
        label: 'select_all',
        kind: monaco.languages.CompletionItemKind.Snippet,
        insertText: 'SELECT * FROM ${1:table_name} WHERE ${2:condition};',
        insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
        documentation: 'Basic SELECT query snippet',
        range
      });

      return { suggestions };
    }
  });
}
