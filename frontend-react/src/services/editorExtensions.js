/**
 * EXAMPROCTOR v6.0 CLOUD — MONACO VS CODE EXTENSIONS BUNDLE
 * Implements 5 popular VS Code extensions directly inside the browser editor:
 * 1. JellyFish Theme (pawelzborkar.jellyfish)
 * 2. Error Lens (usernamehw.errorlens) - Inline error/warning highlighting
 * 3. Indent Rainbow (oderwat.vscode-indent-rainbow) - Alternating indentation guides
 * 4. Auto Close Tag (formulahendry.auto-close-tag) - Automatic HTML/XML tag closing
 * 5. Pylance & Polyglot IntelliSense (ms-python.vscode-pylance) - Deep Learning & Language snippets
 */

// 1. JellyFish Theme Definition
let themeRegistered = false;
export function registerJellyFishTheme(monaco) {
  if (themeRegistered) return;
  themeRegistered = true;
  monaco.editor.defineTheme('jellyfish', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: '', foreground: 'f8f8f2', background: '191528' },
      { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'ff79c6', fontStyle: 'bold' },
      { token: 'keyword.control', foreground: 'ff79c6' },
      { token: 'operator', foreground: 'ff79c6' },
      { token: 'string', foreground: 'f1fa8c' },
      { token: 'string.escape', foreground: 'bd93f9' },
      { token: 'number', foreground: 'bd93f9' },
      { token: 'type', foreground: '8be9fd', fontStyle: 'italic' },
      { token: 'class', foreground: '8be9fd' },
      { token: 'function', foreground: '50fa7b' },
      { token: 'identifier', foreground: 'f8f8f2' },
      { token: 'variable', foreground: 'ffb86c' },
      { token: 'variable.parameter', foreground: 'ffb86c', fontStyle: 'italic' },
      { token: 'delimiter', foreground: 'ff79c6' },
      { token: 'tag', foreground: 'ff79c6', fontStyle: 'bold' },
      { token: 'tag.id', foreground: '8be9fd' },
      { token: 'attribute.name', foreground: '50fa7b' },
      { token: 'attribute.value', foreground: 'f1fa8c' }
    ],
    colors: {
      'editor.background': '#151221',
      'editor.foreground': '#f8f8f2',
      'editorCursor.foreground': '#bd93f9',
      'editor.lineHighlightBackground': '#221c35',
      'editorLineNumber.foreground': '#6272a4',
      'editorLineNumber.activeForeground': '#ff79c6',
      'editor.selectionBackground': '#44475a80',
      'editor.inactiveSelectionBackground': '#44475a40',
      'editorIndentGuide.background': '#3b3254',
      'editorIndentGuide.activeBackground': '#ff79c6',
      'editorBracketMatch.background': '#ff79c640',
      'editorBracketMatch.border': '#ff79c6'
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
      const lineContent = model.getLineContent(line);
      const msg = marker.message.replace(/\r?\n/g, ' ');

      const icon = isError ? '❌' : '⚠️';
      const bgColor = isError ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)';
      const textColor = isError ? '#fca5a5' : '#fde68a';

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
    const match = beforeCursor.match(/<([_a-zA-Z0-9\-]+)(?:\s+[^<>]*)?$/);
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

// 4. Pylance & Polyglot IntelliSense Snippets
let intelliSenseRegistered = false;
export function registerPylanceIntelliSense(monaco) {
  if (intelliSenseRegistered) return;
  intelliSenseRegistered = true;
  // Python & Deep Learning IntelliSense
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
        // Deep Learning & Machine Learning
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
            '            distances[neighbor] = dist',
            '            heapq.heappush(pq, (dist, neighbor))',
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

  // C++ Competitive Programming Snippets
  monaco.languages.registerCompletionItemProvider('cpp', {
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      const suggestions = [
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
    }
  });

  // Java Boilerplate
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
}
