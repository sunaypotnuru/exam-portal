/**
 * EXAMPROCTOR v7.0 CLOUD — MONACO VS CODE EXTENSIONS & COMPREHENSIVE INTELLISENSE
 * Implements 5 popular VS Code extensions directly inside the browser editor:
 * 1. JellyFish Theme (pawelzborkar.jellyfish)
 * 2. Antigravity Dark Theme (Google Antigravity dark IDE palette)
 * 3. Error Lens (usernamehw.errorlens) - Inline error/warning highlighting
 * 4. Auto Close Tag (formulahendry.auto-close-tag) - Automatic HTML/XML tag closing
 * 5. Universal Polyglot IntelliSense & Auto-Completion:
 *    - Python: Deep Learning (Torch, TF), Data Science (NumPy, Pandas, Sklearn, Matplotlib, Seaborn, Scipy, Statsmodels), Standard Library (os, sys, math, random, re, json)
 *    - C / C++: STL containers (vector, map, set, string, queue, stack), algorithm, cmath, iostream, std:: completions
 *    - Java: java.util.*, Scanner, ArrayList, HashMap, Math, Arrays, Collections, String methods
 *    - JavaScript / TypeScript / React: React hooks (useState, useEffect, useMemo, etc.), DOM, Console, Array & String methods
 *    - SQL: Standard SQL clauses, aggregates, window functions, DDL/DML
 *    - Go, Rust, PHP, Ruby, R, Shell / Bash
 */

// =============================================================================
// 1. JellyFish Theme Definition (Pawel Borkar Official Palette)
// =============================================================================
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

// =============================================================================
// 1b. Antigravity Dark Theme Definition
// =============================================================================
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
      'editorLineNumber.foreground': '#4b5563',
      'editorLineNumber.activeForeground': '#60a5fa',
      'editor.selectionBackground': '#1e3a8a50',
      'editor.inactiveSelectionBackground': '#1e3a8a25',
      'editorIndentGuide.background': '#1e293b',
      'editorIndentGuide.activeBackground': '#3b82f6',
      'editorBracketMatch.background': '#3b82f630',
      'editorBracketMatch.border': '#3b82f6'
    }
  });
}

// =============================================================================
// 2. Error Lens Extension
// =============================================================================
export function setupErrorLens(editor, monaco) {
  let decorations = [];

  const updateDecorations = () => {
    const model = editor.getModel();
    if (!model) return;

    const markers = monaco.editor.getModelMarkers({ resource: model.uri });
    const newDecorations = markers.map((marker) => {
      const isError = marker.severity === monaco.MarkerSeverity.Error;
      const isWarning = marker.severity === monaco.MarkerSeverity.Warning;
      const color = isError ? '#ef4444' : isWarning ? '#f59e0b' : '#3b82f6';
      const bgColor = isError ? 'rgba(239, 68, 68, 0.12)' : isWarning ? 'rgba(245, 158, 11, 0.12)' : 'rgba(59, 130, 246, 0.12)';
      const icon = isError ? '❌' : isWarning ? '⚠️' : 'ℹ️';

      return {
        range: new monaco.Range(marker.startLineNumber, 1, marker.startLineNumber, 1),
        options: {
          isWholeLine: true,
          className: `error-lens-line-${isError ? 'error' : 'warn'}`,
          after: {
            content: `   ${icon} ${marker.message}`,
            inlineClassName: `error-lens-msg-${isError ? 'error' : 'warn'}`,
            inlineClassNameAffectsLetterSpacing: true
          }
        }
      };
    });

    decorations = editor.deltaDecorations(decorations, newDecorations);
  };

  const disposable = monaco.editor.onDidChangeMarkers((uris) => {
    const currentModel = editor.getModel();
    if (currentModel && uris.some((u) => u.toString() === currentModel.uri.toString())) {
      updateDecorations();
    }
  });

  const modelChangeDisposable = editor.onDidChangeModel(() => {
    updateDecorations();
  });

  // Inject CSS once
  if (typeof document !== 'undefined' && !document.getElementById('error-lens-styles')) {
    const style = document.createElement('style');
    style.id = 'error-lens-styles';
    style.textContent = `
      .error-lens-msg-error {
        color: #f87171 !important;
        font-style: italic !important;
        font-size: 0.88em !important;
        opacity: 0.9 !important;
        padding-left: 12px;
        font-weight: 500;
      }
      .error-lens-msg-warn {
        color: #fbbf24 !important;
        font-style: italic !important;
        font-size: 0.88em !important;
        opacity: 0.9 !important;
        padding-left: 12px;
        font-weight: 500;
      }
      .error-lens-line-error {
        background: rgba(239, 68, 68, 0.08) !important;
      }
      .error-lens-line-warn {
        background: rgba(245, 158, 11, 0.08) !important;
      }
    `;
    document.head.appendChild(style);
  }

  return {
    dispose: () => {
      disposable.dispose();
      modelChangeDisposable.dispose();
    }
  };
}

// =============================================================================
// 3. Auto Close Tag Extension
// =============================================================================
export function setupAutoCloseTag(editor, monaco) {
  const voidTags = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
    'link', 'meta', 'param', 'source', 'track', 'wbr'
  ]);

  return editor.onDidChangeModelContent((event) => {
    for (const change of event.changes) {
      if (change.text === '>') {
        const model = editor.getModel();
        if (!model) continue;

        const lang = model.getLanguageId();
        if (!['html', 'javascript', 'typescript', 'xml', 'php'].includes(lang)) continue;

        const pos = editor.getPosition();
        if (!pos) continue;

        const line = model.getLineContent(pos.lineNumber);
        const textBefore = line.substring(0, pos.column - 1);

        const match = textBefore.match(/<([a-zA-Z0-9_\-]+)(?:\s+[^>]*)?$/);
        if (match) {
          const tagName = match[1];
          if (!voidTags.has(tagName.toLowerCase()) && !textBefore.endsWith('/')) {
            const closingTag = `</${tagName}>`;
            editor.executeEdits('auto-close-tag', [{
              range: new monaco.Range(pos.lineNumber, pos.column, pos.lineNumber, pos.column),
              text: closingTag,
              forceMoveMarkers: false
            }]);
            editor.setPosition(pos);
          }
        }
      }
    }
  });
}

// =============================================================================
// 4. Universal Polyglot IntelliSense Engine
// =============================================================================
let intelliSenseRegistered = false;

export function registerPylanceIntelliSense(monaco) {
  if (intelliSenseRegistered) return;
  intelliSenseRegistered = true;

  const mkItem = (label, kind, insertText, doc, range, isSnippet = false) => ({
    label,
    kind,
    insertText: insertText || label,
    insertTextRules: isSnippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
    documentation: typeof doc === 'string' ? { value: doc } : doc,
    range
  });

  // ---------------------------------------------------------------------------
  // PYTHON INTELLISENSE & DATA SCIENCE AUTO-COMPLETION
  // ---------------------------------------------------------------------------
  const PY_MODULES = [
    { name: 'sklearn', doc: 'Scikit-Learn: Machine learning & statistical modeling library.' },
    { name: 'sklearn.model_selection', doc: 'Model selection: train_test_split, KFold, cross_val_score, GridSearchCV.' },
    { name: 'sklearn.linear_model', doc: 'Linear models: LinearRegression, LogisticRegression, Ridge, Lasso.' },
    { name: 'sklearn.ensemble', doc: 'Ensemble methods: RandomForestClassifier, GradientBoosting, AdaBoost.' },
    { name: 'sklearn.metrics', doc: 'Evaluation metrics: accuracy_score, confusion_matrix, classification_report, f1_score.' },
    { name: 'sklearn.preprocessing', doc: 'Feature preprocessing: StandardScaler, MinMaxScaler, LabelEncoder, OneHotEncoder.' },
    { name: 'sklearn.tree', doc: 'Decision trees: DecisionTreeClassifier, DecisionTreeRegressor, plot_tree.' },
    { name: 'sklearn.cluster', doc: 'Clustering algorithms: KMeans, DBSCAN, AgglomerativeClustering.' },
    { name: 'sklearn.svm', doc: 'Support Vector Machines: SVC, SVR, LinearSVC.' },
    { name: 'sklearn.neighbors', doc: 'Nearest neighbors: KNeighborsClassifier, KNeighborsRegressor.' },
    { name: 'sklearn.naive_bayes', doc: 'Naive Bayes: GaussianNB, MultinomialNB, BernoulliNB.' },
    { name: 'sklearn.neural_network', doc: 'Neural networks: MLPClassifier, MLPRegressor.' },
    { name: 'sklearn.decomposition', doc: 'Matrix decomposition: PCA, TruncatedSVD, FastICA.' },
    { name: 'sklearn.feature_extraction', doc: 'Feature extraction from text and images: TfidfVectorizer, CountVectorizer.' },
    { name: 'sklearn.feature_selection', doc: 'Feature selection algorithms: SelectKBest, RFE, chi2.' },
    { name: 'sklearn.impute', doc: 'Missing value imputation: SimpleImputer, KNNImputer.' },
    { name: 'sklearn.pipeline', doc: 'Pipeline and feature union tools: Pipeline, make_pipeline.' },
    { name: 'sklearn.datasets', doc: 'Toy and benchmark datasets: load_iris, load_digits, make_classification.' },
    { name: 'numpy', doc: 'NumPy: Fast multidimensional arrays, mathematical and linear algebra operations.' },
    { name: 'pandas', doc: 'Pandas: High-performance data structures (DataFrames, Series) and analytics.' },
    { name: 'matplotlib', doc: 'Matplotlib: Comprehensive 2D plotting library.' },
    { name: 'matplotlib.pyplot', doc: 'Pyplot: State-based interface to matplotlib for interactive plotting.' },
    { name: 'seaborn', doc: 'Seaborn: Statistical data visualization based on matplotlib.' },
    { name: 'scipy', doc: 'SciPy: Scientific algorithms for mathematics, science, and engineering.' },
    { name: 'scipy.stats', doc: 'SciPy Statistics: Probability distributions and statistical tests.' },
    { name: 'scipy.optimize', doc: 'SciPy Optimization: Root finding, curve fitting, and minimization.' },
    { name: 'torch', doc: 'PyTorch: Deep learning platform with GPU tensor computation.' },
    { name: 'torch.nn', doc: 'PyTorch Neural Networks: Linear, Conv2d, Loss functions, Activations.' },
    { name: 'torch.optim', doc: 'PyTorch Optimization algorithms: Adam, SGD, RMSprop.' },
    { name: 'torch.utils.data', doc: 'PyTorch Dataset and DataLoader utilities.' },
    { name: 'tensorflow', doc: 'TensorFlow: End-to-end open source machine learning platform.' },
    { name: 'tensorflow.keras', doc: 'Keras: High-level neural networks API for TensorFlow.' },
    { name: 'cv2', doc: 'OpenCV: Computer vision, image processing, and video analysis.' },
    { name: 'math', doc: 'Mathematical functions (sqrt, pow, floor, ceil, sin, cos, pi).' },
    { name: 'os', doc: 'Operating system interfaces, environment variables, filesystem operations.' },
    { name: 'os.path', doc: 'Common pathname manipulations (join, exists, isfile, isdir).' },
    { name: 'sys', doc: 'System-specific parameters and functions (argv, stdin, stdout, exit).' },
    { name: 'json', doc: 'JSON encoder and decoder (loads, dumps, load, dump).' },
    { name: 'random', doc: 'Pseudo-random number generation (randint, choice, sample, shuffle).' },
    { name: 're', doc: 'Regular expression operations (match, search, findall, sub, split).' },
    { name: 'datetime', doc: 'Basic date and time types (datetime, date, time, timedelta).' },
    { name: 'collections', doc: 'Specialized container datatypes (deque, Counter, defaultdict).' },
    { name: 'itertools', doc: 'Functions creating iterators for efficient looping (combinations, permutations).' },
    { name: 'functools', doc: 'Higher-order functions and operations on callable objects (lru_cache, reduce).' },
    { name: 'heapq', doc: 'Heap queue algorithm (priority queue implementation).' },
    { name: 'bisect', doc: 'Array bisection algorithm for binary search operations.' },
    { name: 'csv', doc: 'CSV file reading and writing utilities.' },
    { name: 'time', doc: 'Time access and conversions (time, sleep, perf_counter).' },
    { name: 'shutil', doc: 'High-level file and directory operations.' },
    { name: 'pathlib', doc: 'Object-oriented filesystem paths.' },
    { name: 'typing', doc: 'Support for type hints (List, Dict, Tuple, Optional, Any, Callable).' },
    { name: 'copy', doc: 'Shallow and deep copy operations.' },
    { name: 'requests', doc: 'HTTP library for sending REST requests.' },
    { name: 'flask', doc: 'Lightweight WSGI web application framework.' },
    { name: 'sqlite3', doc: 'Embedded relational SQL database engine.' }
  ];

  const PY_MEMBERS = {
    sklearn: [
      { label: 'model_selection', kind: 'Module', doc: 'train_test_split, KFold, cross_val_score, GridSearchCV' },
      { label: 'linear_model', kind: 'Module', doc: 'LinearRegression, LogisticRegression, Ridge, Lasso' },
      { label: 'ensemble', kind: 'Module', doc: 'RandomForestClassifier, GradientBoosting, AdaBoost' },
      { label: 'metrics', kind: 'Module', doc: 'accuracy_score, precision_score, recall_score, f1_score, confusion_matrix' },
      { label: 'preprocessing', kind: 'Module', doc: 'StandardScaler, MinMaxScaler, LabelEncoder, OneHotEncoder' },
      { label: 'tree', kind: 'Module', doc: 'DecisionTreeClassifier, DecisionTreeRegressor, plot_tree' },
      { label: 'cluster', kind: 'Module', doc: 'KMeans, DBSCAN, AgglomerativeClustering' },
      { label: 'svm', kind: 'Module', doc: 'SVC, SVR, LinearSVC' },
      { label: 'neighbors', kind: 'Module', doc: 'KNeighborsClassifier, KNeighborsRegressor' },
      { label: 'naive_bayes', kind: 'Module', doc: 'GaussianNB, MultinomialNB, BernoulliNB' },
      { label: 'neural_network', kind: 'Module', doc: 'MLPClassifier, MLPRegressor' },
      { label: 'decomposition', kind: 'Module', doc: 'PCA, TruncatedSVD, FastICA' },
      { label: 'feature_extraction', kind: 'Module', doc: 'text.TfidfVectorizer, text.CountVectorizer' },
      { label: 'feature_selection', kind: 'Module', doc: 'SelectKBest, RFE, chi2' },
      { label: 'impute', kind: 'Module', doc: 'SimpleImputer, KNNImputer' },
      { label: 'pipeline', kind: 'Module', doc: 'Pipeline, make_pipeline' },
      { label: 'datasets', kind: 'Module', doc: 'load_iris, load_digits, make_classification, make_regression' }
    ],
    'sklearn.model_selection': [
      { label: 'train_test_split', kind: 'Function', insert: 'train_test_split(${1:X}, ${2:y}, test_size=${3:0.2}, random_state=${4:42})', isSnippet: true, doc: 'Split arrays or matrices into random train and test subsets.' },
      { label: 'cross_val_score', kind: 'Function', insert: 'cross_val_score(${1:estimator}, ${2:X}, ${3:y}, cv=${4:5})', isSnippet: true, doc: 'Evaluate a score by cross-validation.' },
      { label: 'cross_validate', kind: 'Function', insert: 'cross_validate(${1:estimator}, ${2:X}, ${3:y}, cv=${4:5})', isSnippet: true, doc: 'Evaluate metric(s) by cross-validation and also record fit/score times.' },
      { label: 'KFold', kind: 'Class', insert: 'KFold(n_splits=${1:5}, shuffle=True, random_state=${2:42})', isSnippet: true, doc: 'K-Folds cross-validator.' },
      { label: 'StratifiedKFold', kind: 'Class', insert: 'StratifiedKFold(n_splits=${1:5}, shuffle=True, random_state=${2:42})', isSnippet: true, doc: 'Stratified K-Folds cross-validator with preserved class balance.' },
      { label: 'GridSearchCV', kind: 'Class', insert: 'GridSearchCV(${1:estimator}, ${2:param_grid}, cv=${3:5}, scoring="${4:accuracy}")', isSnippet: true, doc: 'Exhaustive search over specified parameter values for an estimator.' },
      { label: 'RandomizedSearchCV', kind: 'Class', insert: 'RandomizedSearchCV(${1:estimator}, ${2:param_distributions}, n_iter=${3:10}, cv=${4:5})', isSnippet: true, doc: 'Randomized search on hyper parameters.' }
    ],
    'sklearn.metrics': [
      { label: 'accuracy_score', kind: 'Function', insert: 'accuracy_score(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'Accuracy classification score.' },
      { label: 'precision_score', kind: 'Function', insert: 'precision_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, doc: 'Compute precision: tp / (tp + fp).' },
      { label: 'recall_score', kind: 'Function', insert: 'recall_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, doc: 'Compute recall: tp / (tp + fn).' },
      { label: 'f1_score', kind: 'Function', insert: 'f1_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, doc: 'Compute the F1 score, also known as balanced F-score or F-measure.' },
      { label: 'confusion_matrix', kind: 'Function', insert: 'confusion_matrix(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'Compute confusion matrix to evaluate the accuracy of a classification.' },
      { label: 'classification_report', kind: 'Function', insert: 'classification_report(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'Build a text report showing the main classification metrics.' },
      { label: 'mean_squared_error', kind: 'Function', insert: 'mean_squared_error(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'Mean squared error regression loss.' },
      { label: 'mean_absolute_error', kind: 'Function', insert: 'mean_absolute_error(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'Mean absolute error regression loss.' },
      { label: 'r2_score', kind: 'Function', insert: 'r2_score(${1:y_true}, ${2:y_pred})', isSnippet: true, doc: 'R^2 (coefficient of determination) regression score function.' },
      { label: 'roc_auc_score', kind: 'Function', insert: 'roc_auc_score(${1:y_true}, ${2:y_score})', isSnippet: true, doc: 'Compute Area Under the Receiver Operating Characteristic Curve (ROC AUC).' },
      { label: 'roc_curve', kind: 'Function', insert: 'roc_curve(${1:y_true}, ${2:y_score})', isSnippet: true, doc: 'Compute Receiver operating characteristic (ROC) curve.' },
      { label: 'silhouette_score', kind: 'Function', insert: 'silhouette_score(${1:X}, ${2:labels})', isSnippet: true, doc: 'Compute the mean Silhouette Coefficient of all samples.' }
    ],
    'sklearn.linear_model': [
      { label: 'LinearRegression', kind: 'Class', insert: 'LinearRegression()', doc: 'Ordinary least squares Linear Regression.' },
      { label: 'LogisticRegression', kind: 'Class', insert: 'LogisticRegression(max_iter=${1:1000}, random_state=${2:42})', isSnippet: true, doc: 'Logistic Regression classifier.' },
      { label: 'Ridge', kind: 'Class', insert: 'Ridge(alpha=${1:1.0})', isSnippet: true, doc: 'Linear least squares with l2 regularization.' },
      { label: 'Lasso', kind: 'Class', insert: 'Lasso(alpha=${1:1.0})', isSnippet: true, doc: 'Linear Model trained with L1 prior as regularizer.' },
      { label: 'ElasticNet', kind: 'Class', insert: 'ElasticNet(alpha=${1:1.0}, l1_ratio=${2:0.5})', isSnippet: true, doc: 'Linear regression with combined L1 and L2 priors.' },
      { label: 'SGDClassifier', kind: 'Class', insert: 'SGDClassifier(loss="${1:hinge}", random_state=${2:42})', isSnippet: true, doc: 'Linear classifiers with SGD training.' }
    ],
    'sklearn.ensemble': [
      { label: 'RandomForestClassifier', kind: 'Class', insert: 'RandomForestClassifier(n_estimators=${1:100}, random_state=${2:42})', isSnippet: true, doc: 'Random Forest classifier ensemble.' },
      { label: 'RandomForestRegressor', kind: 'Class', insert: 'RandomForestRegressor(n_estimators=${1:100}, random_state=${2:42})', isSnippet: true, doc: 'Random Forest regressor ensemble.' },
      { label: 'GradientBoostingClassifier', kind: 'Class', insert: 'GradientBoostingClassifier(n_estimators=${1:100}, learning_rate=${2:0.1})', isSnippet: true, doc: 'Gradient Boosting for classification.' },
      { label: 'GradientBoostingRegressor', kind: 'Class', insert: 'GradientBoostingRegressor(n_estimators=${1:100}, learning_rate=${2:0.1})', isSnippet: true, doc: 'Gradient Boosting for regression.' },
      { label: 'AdaBoostClassifier', kind: 'Class', insert: 'AdaBoostClassifier(n_estimators=${1:50})', isSnippet: true, doc: 'An AdaBoost classifier.' },
      { label: 'VotingClassifier', kind: 'Class', insert: 'VotingClassifier(estimators=[${1}])', isSnippet: true, doc: 'Soft or hard voting classifier ensemble.' }
    ],
    'sklearn.preprocessing': [
      { label: 'StandardScaler', kind: 'Class', insert: 'StandardScaler()', doc: 'Standardize features by removing the mean and scaling to unit variance.' },
      { label: 'MinMaxScaler', kind: 'Class', insert: 'MinMaxScaler(feature_range=(${1:0}, ${2:1}))', isSnippet: true, doc: 'Transform features by scaling each feature to a given range.' },
      { label: 'RobustScaler', kind: 'Class', insert: 'RobustScaler()', doc: 'Scale features using statistics that are robust to outliers.' },
      { label: 'LabelEncoder', kind: 'Class', insert: 'LabelEncoder()', doc: 'Encode target labels with value between 0 and n_classes-1.' },
      { label: 'OneHotEncoder', kind: 'Class', insert: 'OneHotEncoder(handle_unknown="${1:ignore}")', isSnippet: true, doc: 'Encode categorical features as a one-hot numeric array.' },
      { label: 'OrdinalEncoder', kind: 'Class', insert: 'OrdinalEncoder()', doc: 'Encode categorical features as an integer array.' },
      { label: 'PolynomialFeatures', kind: 'Class', insert: 'PolynomialFeatures(degree=${1:2})', isSnippet: true, doc: 'Generate polynomial and interaction features.' }
    ],
    'sklearn.tree': [
      { label: 'DecisionTreeClassifier', kind: 'Class', insert: 'DecisionTreeClassifier(max_depth=${1:5}, random_state=${2:42})', isSnippet: true, doc: 'A decision tree classifier.' },
      { label: 'DecisionTreeRegressor', kind: 'Class', insert: 'DecisionTreeRegressor(max_depth=${1:5}, random_state=${2:42})', isSnippet: true, doc: 'A decision tree regressor.' },
      { label: 'plot_tree', kind: 'Function', insert: 'plot_tree(${1:decision_tree})', isSnippet: true, doc: 'Plot a decision tree diagram.' }
    ],
    'sklearn.cluster': [
      { label: 'KMeans', kind: 'Class', insert: 'KMeans(n_clusters=${1:3}, random_state=${2:42})', isSnippet: true, doc: 'K-Means clustering algorithm.' },
      { label: 'DBSCAN', kind: 'Class', insert: 'DBSCAN(eps=${1:0.5}, min_samples=${2:5})', isSnippet: true, doc: 'Density-Based Spatial Clustering of Applications with Noise.' },
      { label: 'AgglomerativeClustering', kind: 'Class', insert: 'AgglomerativeClustering(n_clusters=${1:3})', isSnippet: true, doc: 'Hierarchical agglomerative clustering.' }
    ],
    'sklearn.svm': [
      { label: 'SVC', kind: 'Class', insert: 'SVC(kernel="${1:rbf}", C=${2:1.0})', isSnippet: true, doc: 'C-Support Vector Classification.' },
      { label: 'SVR', kind: 'Class', insert: 'SVR(kernel="${1:rbf}", C=${2:1.0})', isSnippet: true, doc: 'Epsilon-Support Vector Regression.' },
      { label: 'LinearSVC', kind: 'Class', insert: 'LinearSVC(C=${1:1.0})', isSnippet: true, doc: 'Linear Support Vector Classification.' }
    ],
    'sklearn.neighbors': [
      { label: 'KNeighborsClassifier', kind: 'Class', insert: 'KNeighborsClassifier(n_neighbors=${1:5})', isSnippet: true, doc: 'Classifier implementing the k-nearest neighbors vote.' },
      { label: 'KNeighborsRegressor', kind: 'Class', insert: 'KNeighborsRegressor(n_neighbors=${1:5})', isSnippet: true, doc: 'Regression based on k-nearest neighbors.' }
    ],
    'sklearn.naive_bayes': [
      { label: 'GaussianNB', kind: 'Class', insert: 'GaussianNB()', doc: 'Gaussian Naive Bayes classifier for continuous features.' },
      { label: 'MultinomialNB', kind: 'Class', insert: 'MultinomialNB()', doc: 'Naive Bayes classifier for multinomial models (e.g. text counts).' }
    ],
    'sklearn.decomposition': [
      { label: 'PCA', kind: 'Class', insert: 'PCA(n_components=${1:2})', isSnippet: true, doc: 'Principal Component Analysis (PCA) linear dimensionality reduction.' },
      { label: 'TruncatedSVD', kind: 'Class', insert: 'TruncatedSVD(n_components=${1:2})', isSnippet: true, doc: 'Dimensionality reduction using truncated SVD.' }
    ],
    'sklearn.impute': [
      { label: 'SimpleImputer', kind: 'Class', insert: 'SimpleImputer(strategy="${1:mean}")', isSnippet: true, doc: 'Univariate imputer for completing missing values with simple strategies.' },
      { label: 'KNNImputer', kind: 'Class', insert: 'KNNImputer(n_neighbors=${1:5})', isSnippet: true, doc: 'Imputation for completing missing values using k-Nearest Neighbors.' }
    ],
    'sklearn.pipeline': [
      { label: 'Pipeline', kind: 'Class', insert: 'Pipeline([\n    ("${1:scaler}", ${2:StandardScaler()}),\n    ("${3:model}", ${4:LogisticRegression()})\n])', isSnippet: true, doc: 'Pipeline of transforms with a final estimator.' },
      { label: 'make_pipeline', kind: 'Function', insert: 'make_pipeline(${1:StandardScaler()}, ${2:LogisticRegression()})', isSnippet: true, doc: 'Construct a Pipeline from the given transformers and estimators.' }
    ],
    'sklearn.datasets': [
      { label: 'load_iris', kind: 'Function', insert: 'load_iris()', doc: 'Load and return the iris dataset (classification).' },
      { label: 'load_digits', kind: 'Function', insert: 'load_digits()', doc: 'Load and return the digits dataset (classification).' },
      { label: 'load_breast_cancer', kind: 'Function', insert: 'load_breast_cancer()', doc: 'Load and return the breast cancer dataset.' },
      { label: 'load_diabetes', kind: 'Function', insert: 'load_diabetes()', doc: 'Load and return the diabetes dataset (regression).' },
      { label: 'make_classification', kind: 'Function', insert: 'make_classification(n_samples=${1:1000}, n_features=${2:20}, random_state=${3:42})', isSnippet: true, doc: 'Generate a random n-class classification problem.' },
      { label: 'make_regression', kind: 'Function', insert: 'make_regression(n_samples=${1:1000}, n_features=${2:10}, random_state=${3:42})', isSnippet: true, doc: 'Generate a random regression problem.' },
      { label: 'make_blobs', kind: 'Function', insert: 'make_blobs(n_samples=${1:1000}, centers=${2:3}, random_state=${3:42})', isSnippet: true, doc: 'Generate isotropic Gaussian blobs for clustering.' }
    ],
    // Estimator Instance methods
    estimator: [
      { label: 'fit', kind: 'Method', insert: 'fit(${1:X}, ${2:y})', isSnippet: true, doc: 'Fit the model according to the given training data.' },
      { label: 'predict', kind: 'Method', insert: 'predict(${1:X})', isSnippet: true, doc: 'Predict class labels or target values for samples in X.' },
      { label: 'predict_proba', kind: 'Method', insert: 'predict_proba(${1:X})', isSnippet: true, doc: 'Probability estimates for classification.' },
      { label: 'score', kind: 'Method', insert: 'score(${1:X}, ${2:y})', isSnippet: true, doc: 'Return the mean accuracy or R^2 score on the given test data and labels.' },
      { label: 'transform', kind: 'Method', insert: 'transform(${1:X})', isSnippet: true, doc: 'Transform X according to fitted model or scaler.' },
      { label: 'fit_transform', kind: 'Method', insert: 'fit_transform(${1:X}, ${2:y})', isSnippet: true, doc: 'Fit to data, then transform it.' },
      { label: 'get_params', kind: 'Method', insert: 'get_params()', doc: 'Get parameters for this estimator.' },
      { label: 'feature_importances_', kind: 'Property', insert: 'feature_importances_', doc: 'The impurity-based feature importances.' },
      { label: 'coef_', kind: 'Property', insert: 'coef_', doc: 'Estimated coefficients for the linear model.' },
      { label: 'intercept_', kind: 'Property', insert: 'intercept_', doc: 'Independent term in mathematical model.' }
    ],
    np: [
      { label: 'array', kind: 'Function', insert: 'array(${1:object})', isSnippet: true, doc: 'numpy.array(object, dtype=None) -> Create an array.' },
      { label: 'zeros', kind: 'Function', insert: 'zeros(${1:shape})', isSnippet: true, doc: 'Return a new array of given shape and type, filled with zeros.' },
      { label: 'ones', kind: 'Function', insert: 'ones(${1:shape})', isSnippet: true, doc: 'Return a new array of given shape and type, filled with ones.' },
      { label: 'arange', kind: 'Function', insert: 'arange(${1:start}, ${2:stop}, ${3:step})', isSnippet: true, doc: 'Return evenly spaced values within a given interval.' },
      { label: 'linspace', kind: 'Function', insert: 'linspace(${1:start}, ${2:stop}, num=${3:50})', isSnippet: true, doc: 'Return evenly spaced numbers over a specified interval.' },
      { label: 'reshape', kind: 'Function', insert: 'reshape(${1:newshape})', isSnippet: true, doc: 'Gives a new shape to an array without changing its data.' },
      { label: 'dot', kind: 'Function', insert: 'dot(${1:a}, ${2:b})', isSnippet: true, doc: 'Dot product of two arrays.' },
      { label: 'matmul', kind: 'Function', insert: 'matmul(${1:x1}, ${2:x2})', isSnippet: true, doc: 'Matrix product of two arrays.' },
      { label: 'mean', kind: 'Function', insert: 'mean(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Compute the arithmetic mean along the specified axis.' },
      { label: 'median', kind: 'Function', insert: 'median(${1:a})', isSnippet: true, doc: 'Compute the median along the specified axis.' },
      { label: 'std', kind: 'Function', insert: 'std(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Compute the standard deviation along the specified axis.' },
      { label: 'var', kind: 'Function', insert: 'var(${1:a})', isSnippet: true, doc: 'Compute the variance along the specified axis.' },
      { label: 'sum', kind: 'Function', insert: 'sum(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Sum of array elements over a given axis.' },
      { label: 'min', kind: 'Function', insert: 'min(${1:a})', isSnippet: true, doc: 'Return the minimum of an array or minimum along an axis.' },
      { label: 'max', kind: 'Function', insert: 'max(${1:a})', isSnippet: true, doc: 'Return the maximum of an array or maximum along an axis.' },
      { label: 'argmin', kind: 'Function', insert: 'argmin(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Returns the indices of the minimum values along an axis.' },
      { label: 'argmax', kind: 'Function', insert: 'argmax(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Returns the indices of the maximum values along an axis.' },
      { label: 'where', kind: 'Function', insert: 'where(${1:condition}, ${2:x}, ${3:y})', isSnippet: true, doc: 'Return elements chosen from x or y depending on condition.' },
      { label: 'unique', kind: 'Function', insert: 'unique(${1:ar})', isSnippet: true, doc: 'Find the unique elements of an array.' },
      { label: 'concatenate', kind: 'Function', insert: 'concatenate((${1:a1}, ${2:a2}), axis=${3:0})', isSnippet: true, doc: 'Join a sequence of arrays along an existing axis.' },
      { label: 'vstack', kind: 'Function', insert: 'vstack((${1:a1}, ${2:a2}))', isSnippet: true, doc: 'Stack arrays in sequence vertically (row wise).' },
      { label: 'hstack', kind: 'Function', insert: 'hstack((${1:a1}, ${2:a2}))', isSnippet: true, doc: 'Stack arrays in sequence horizontally (column wise).' },
      { label: 'sqrt', kind: 'Function', insert: 'sqrt(${1:x})', isSnippet: true, doc: 'Return the non-negative square-root of an array, element-wise.' },
      { label: 'exp', kind: 'Function', insert: 'exp(${1:x})', isSnippet: true, doc: 'Calculate the exponential of all elements in the input array.' },
      { label: 'log', kind: 'Function', insert: 'log(${1:x})', isSnippet: true, doc: 'Natural logarithm, element-wise.' },
      { label: 'random.randint', kind: 'Function', insert: 'random.randint(${1:low}, ${2:high}, size=${3:None})', isSnippet: true, doc: 'Return random integers from low (inclusive) to high (exclusive).' },
      { label: 'random.randn', kind: 'Function', insert: 'random.randn(${1:*shape})', isSnippet: true, doc: 'Return a sample (or samples) from the standard normal distribution.' },
      { label: 'random.seed', kind: 'Function', insert: 'random.seed(${1:42})', isSnippet: true, doc: 'Seed the generator.' },
      { label: 'linalg.inv', kind: 'Function', insert: 'linalg.inv(${1:a})', isSnippet: true, doc: 'Compute the (multiplicative) inverse of a matrix.' },
      { label: 'linalg.det', kind: 'Function', insert: 'linalg.det(${1:a})', isSnippet: true, doc: 'Compute the determinant of an array.' }
    ],
    pd: [
      { label: 'DataFrame', kind: 'Class', insert: 'DataFrame(${1:data})', isSnippet: true, doc: 'Two-dimensional, size-mutable, tabular data structure.' },
      { label: 'Series', kind: 'Class', insert: 'Series(${1:data})', isSnippet: true, doc: 'One-dimensional ndarray with axis labels.' },
      { label: 'read_csv', kind: 'Function', insert: 'read_csv("${1:filename.csv}")', isSnippet: true, doc: 'Read a comma-separated values (csv) file into DataFrame.' },
      { label: 'read_excel', kind: 'Function', insert: 'read_excel("${1:filename.xlsx}")', isSnippet: true, doc: 'Read an Excel file into a pandas DataFrame.' },
      { label: 'concat', kind: 'Function', insert: 'concat([${1:df1}, ${2:df2}], axis=${3:0})', isSnippet: true, doc: 'Concatenate pandas objects along a particular axis.' },
      { label: 'merge', kind: 'Function', insert: 'merge(${1:left}, ${2:right}, on="${3:key}", how="${4:inner}")', isSnippet: true, doc: 'Merge DataFrame or named Series objects with a database-style join.' },
      { label: 'to_datetime', kind: 'Function', insert: 'to_datetime(${1:arg})', isSnippet: true, doc: 'Convert argument to datetime.' },
      { label: 'to_numeric', kind: 'Function', insert: 'to_numeric(${1:arg}, errors="coerce")', isSnippet: true, doc: 'Convert argument to a numeric type.' },
      { label: 'date_range', kind: 'Function', insert: 'date_range(start="${1:2026-01-01}", periods=${2:10}, freq="${3:D}")', isSnippet: true, doc: 'Return a fixed frequency DatetimeIndex.' },
      { label: 'isna', kind: 'Function', insert: 'isna(${1:obj})', isSnippet: true, doc: 'Detect missing values for an array-like object.' },
      { label: 'notna', kind: 'Function', insert: 'notna(${1:obj})', isSnippet: true, doc: 'Detect non-missing values for an array-like object.' },
      { label: 'get_dummies', kind: 'Function', insert: 'get_dummies(${1:data}, drop_first=True)', isSnippet: true, doc: 'Convert categorical variable into dummy/indicator variables.' }
    ],
    df: [
      { label: 'head', kind: 'Method', insert: 'head(${1:5})', isSnippet: true, doc: 'Return the first n rows.' },
      { label: 'tail', kind: 'Method', insert: 'tail(${1:5})', isSnippet: true, doc: 'Return the last n rows.' },
      { label: 'describe', kind: 'Method', insert: 'describe()', doc: 'Generate descriptive statistics.' },
      { label: 'info', kind: 'Method', insert: 'info()', doc: 'Print a concise summary of a DataFrame.' },
      { label: 'shape', kind: 'Property', insert: 'shape', doc: 'Return a tuple representing the dimensionality of the DataFrame.' },
      { label: 'columns', kind: 'Property', insert: 'columns', doc: 'The column labels of the DataFrame.' },
      { label: 'dtypes', kind: 'Property', insert: 'dtypes', doc: 'Return the dtypes in the DataFrame.' },
      { label: 'iloc', kind: 'Property', insert: 'iloc[${1:row_idx}, ${2:col_idx}]', isSnippet: true, doc: 'Purely integer-location based indexing for selection by position.' },
      { label: 'loc', kind: 'Property', insert: 'loc[${1:row_label}, ${2:col_label}]', isSnippet: true, doc: 'Access a group of rows and columns by label(s) or a boolean array.' },
      { label: 'drop', kind: 'Method', insert: 'drop(columns=[${1:"col_name"}])', isSnippet: true, doc: 'Drop specified labels from rows or columns.' },
      { label: 'dropna', kind: 'Method', insert: 'dropna(axis=${1:0})', isSnippet: true, doc: 'Remove missing values.' },
      { label: 'fillna', kind: 'Method', insert: 'fillna(${1:value})', isSnippet: true, doc: 'Fill NA/NaN values using the specified method.' },
      { label: 'groupby', kind: 'Method', insert: 'groupby("${1:column}")', isSnippet: true, doc: 'Group DataFrame using a mapper or by a Series of columns.' },
      { label: 'sort_values', kind: 'Method', insert: 'sort_values(by="${1:column}", ascending=${2:True})', isSnippet: true, doc: 'Sort by the values along either axis.' },
      { label: 'reset_index', kind: 'Method', insert: 'reset_index(drop=${1:True})', isSnippet: true, doc: 'Reset the index of the DataFrame.' },
      { label: 'apply', kind: 'Method', insert: 'apply(${1:lambda x: x})', isSnippet: true, doc: 'Apply a function along an axis of the DataFrame.' },
      { label: 'value_counts', kind: 'Method', insert: 'value_counts()', doc: 'Return a Series containing counts of unique rows.' },
      { label: 'unique', kind: 'Method', insert: 'unique()', doc: 'Return unique values of Series object.' },
      { label: 'corr', kind: 'Method', insert: 'corr()', doc: 'Compute pairwise correlation of columns.' },
      { label: 'to_csv', kind: 'Method', insert: 'to_csv("${1:output.csv}", index=False)', isSnippet: true, doc: 'Write object to a comma-separated values (csv) file.' }
    ],
    plt: [
      { label: 'plot', kind: 'Function', insert: 'plot(${1:x}, ${2:y}, label="${3:label}")', isSnippet: true, doc: 'Plot y versus x as lines and/or markers.' },
      { label: 'scatter', kind: 'Function', insert: 'scatter(${1:x}, ${2:y}, color="${3:blue}")', isSnippet: true, doc: 'A scatter plot of y vs. x with varying marker size and/or color.' },
      { label: 'bar', kind: 'Function', insert: 'bar(${1:x}, ${2:height})', isSnippet: true, doc: 'Make a bar plot.' },
      { label: 'hist', kind: 'Function', insert: 'hist(${1:x}, bins=${2:10})', isSnippet: true, doc: 'Compute and plot a histogram.' },
      { label: 'boxplot', kind: 'Function', insert: 'boxplot(${1:x})', isSnippet: true, doc: 'Make a box and whisker plot.' },
      { label: 'show', kind: 'Function', insert: 'show()', doc: 'Display all open figures.' },
      { label: 'title', kind: 'Function', insert: 'title("${1:Chart Title}")', isSnippet: true, doc: 'Set a title for the Axes.' },
      { label: 'xlabel', kind: 'Function', insert: 'xlabel("${1:X Axis}")', isSnippet: true, doc: 'Set the label for the x-axis.' },
      { label: 'ylabel', kind: 'Function', insert: 'ylabel("${1:Y Axis}")', isSnippet: true, doc: 'Set the label for the y-axis.' },
      { label: 'legend', kind: 'Function', insert: 'legend()', doc: 'Place a legend on the Axes.' },
      { label: 'grid', kind: 'Function', insert: 'grid(True)', doc: 'Configure the grid lines.' },
      { label: 'figure', kind: 'Function', insert: 'figure(figsize=(${1:10}, ${2:6}))', isSnippet: true, doc: 'Create a new figure or activate an existing figure.' },
      { label: 'subplot', kind: 'Function', insert: 'subplot(${1:nrows}, ${2:ncols}, ${3:index})', isSnippet: true, doc: 'Add an Axes to the current figure or retrieve an existing Axes.' },
      { label: 'subplots', kind: 'Function', insert: 'subplots(${1:nrows}, ${2:ncols}, figsize=(${3:10}, ${4:6}))', isSnippet: true, doc: 'Create a figure and a set of subplots.' },
      { label: 'tight_layout', kind: 'Function', insert: 'tight_layout()', doc: 'Adjust padding between and around subplots.' },
      { label: 'savefig', kind: 'Function', insert: 'savefig("${1:figure.png}", dpi=300, bbox_inches="tight")', isSnippet: true, doc: 'Save the current figure.' },
      { label: 'clf', kind: 'Function', insert: 'clf()', doc: 'Clear the current figure.' }
    ],
    sns: [
      { label: 'heatmap', kind: 'Function', insert: 'heatmap(${1:data}, annot=True, cmap="${2:coolwarm}")', isSnippet: true, doc: 'Plot rectangular data as a color-encoded matrix.' },
      { label: 'scatterplot', kind: 'Function', insert: 'scatterplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a scatter plot with possibility of several semantic groupings.' },
      { label: 'lineplot', kind: 'Function', insert: 'lineplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a line plot with possibility of several semantic groupings.' },
      { label: 'barplot', kind: 'Function', insert: 'barplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Show point estimates and errors as rectangular bars.' },
      { label: 'histplot', kind: 'Function', insert: 'histplot(data=${1:df}, x="${2:x}", kde=True)', isSnippet: true, doc: 'Plot univariate or bivariate histograms to show distributions of datasets.' },
      { label: 'boxplot', kind: 'Function', insert: 'boxplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a box plot to show distributions with respect to categories.' },
      { label: 'pairplot', kind: 'Function', insert: 'pairplot(${1:df}, hue="${2:target}")', isSnippet: true, doc: 'Plot pairwise relationships in a dataset.' },
      { label: 'set_theme', kind: 'Function', insert: 'set_theme(style="${1:whitegrid}")', isSnippet: true, doc: 'Set the aspect of the visual theme.' }
    ],
    torch: [
      { label: 'tensor', kind: 'Function', insert: 'tensor(${1:data})', isSnippet: true, doc: 'Constructs a tensor with data.' },
      { label: 'zeros', kind: 'Function', insert: 'zeros(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with scalar value 0.' },
      { label: 'ones', kind: 'Function', insert: 'ones(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with scalar value 1.' },
      { label: 'randn', kind: 'Function', insert: 'randn(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with random numbers from normal distribution.' },
      { label: 'matmul', kind: 'Function', insert: 'matmul(${1:input}, ${2:other})', isSnippet: true, doc: 'Matrix product of two tensors.' },
      { label: 'cat', kind: 'Function', insert: 'cat((${1:t1}, ${2:t2}), dim=${3:0})', isSnippet: true, doc: 'Concatenates the given sequence of tensors in the given dimension.' },
      { label: 'save', kind: 'Function', insert: 'save(${1:obj}, "${2:model.pt}")', isSnippet: true, doc: 'Saves an object to a disk file.' },
      { label: 'load', kind: 'Function', insert: 'load("${1:model.pt}")', isSnippet: true, doc: 'Loads an object saved with torch.save() from a file.' },
      { label: 'cuda.is_available', kind: 'Function', insert: 'cuda.is_available()', doc: 'Returns a bool indicating if CUDA is currently available.' },
      { label: 'device', kind: 'Class', insert: 'device("cuda" if torch.cuda.is_available() else "cpu")', doc: 'Device representation for tensor allocations.' }
    ],
    'torch.nn': [
      { label: 'Module', kind: 'Class', insert: 'Module', doc: 'Base class for all neural network modules.' },
      { label: 'Linear', kind: 'Class', insert: 'Linear(${1:in_features}, ${2:out_features})', isSnippet: true, doc: 'Applies a linear transformation to incoming data: y = xA^T + b.' },
      { label: 'Conv2d', kind: 'Class', insert: 'Conv2d(${1:in_channels}, ${2:out_channels}, kernel_size=${3:3})', isSnippet: true, doc: 'Applies a 2D convolution over an input signal.' },
      { label: 'ReLU', kind: 'Class', insert: 'ReLU()', doc: 'Applies the rectified linear unit function element-wise.' },
      { label: 'Sigmoid', kind: 'Class', insert: 'Sigmoid()', doc: 'Applies the element-wise function Sigmoid(x) = 1 / (1 + exp(-x)).' },
      { label: 'Softmax', kind: 'Class', insert: 'Softmax(dim=${1:1})', isSnippet: true, doc: 'Applies Softmax function to an n-dimensional input Tensor.' },
      { label: 'CrossEntropyLoss', kind: 'Class', insert: 'CrossEntropyLoss()', doc: 'Computes cross entropy loss between input logits and target.' },
      { label: 'MSELoss', kind: 'Class', insert: 'MSELoss()', doc: 'Creates a criterion that measures the mean squared error.' },
      { label: 'Sequential', kind: 'Class', insert: 'Sequential(\n    ${1:nn.Linear(64, 32)},\n    ${2:nn.ReLU()}\n)', isSnippet: true, doc: 'A sequential container of modules.' },
      { label: 'Dropout', kind: 'Class', insert: 'Dropout(p=${1:0.5})', isSnippet: true, doc: 'Randomly zeroes some of the elements of the input tensor.' }
    ],
    'torch.optim': [
      { label: 'Adam', kind: 'Class', insert: 'Adam(${1:model.parameters()}, lr=${2:0.001})', isSnippet: true, doc: 'Implements Adam algorithm.' },
      { label: 'SGD', kind: 'Class', insert: 'SGD(${1:model.parameters()}, lr=${2:0.01}, momentum=${3:0.9})', isSnippet: true, doc: 'Implements stochastic gradient descent.' },
      { label: 'RMSprop', kind: 'Class', insert: 'RMSprop(${1:model.parameters()}, lr=${2:0.01})', isSnippet: true, doc: 'Implements RMSprop algorithm.' }
    ],
    math: [
      { label: 'sqrt', kind: 'Function', insert: 'sqrt(${1:x})', isSnippet: true, doc: 'Return the square root of x.' },
      { label: 'pow', kind: 'Function', insert: 'pow(${1:x}, ${2:y})', isSnippet: true, doc: 'Return x raised to the power y.' },
      { label: 'floor', kind: 'Function', insert: 'floor(${1:x})', isSnippet: true, doc: 'Return the floor of x as an Integral.' },
      { label: 'ceil', kind: 'Function', insert: 'ceil(${1:x})', isSnippet: true, doc: 'Return the ceiling of x as an Integral.' },
      { label: 'sin', kind: 'Function', insert: 'sin(${1:x})', isSnippet: true, doc: 'Return the sine of x (measured in radians).' },
      { label: 'cos', kind: 'Function', insert: 'cos(${1:x})', isSnippet: true, doc: 'Return the cosine of x (measured in radians).' },
      { label: 'pi', kind: 'Variable', insert: 'pi', doc: 'The mathematical constant pi = 3.141592...' },
      { label: 'gcd', kind: 'Function', insert: 'gcd(${1:a}, ${2:b})', isSnippet: true, doc: 'Greatest Common Divisor of a and b.' }
    ],
    os: [
      { label: 'path.join', kind: 'Function', insert: 'path.join(${1:path1}, ${2:path2})', isSnippet: true, doc: 'Join two or more pathname components.' },
      { label: 'path.exists', kind: 'Function', insert: 'path.exists(${1:path})', isSnippet: true, doc: 'Test whether a path exists.' },
      { label: 'listdir', kind: 'Function', insert: 'listdir(${1:"."})', isSnippet: true, doc: 'Return a list containing the names of the entries in the directory.' },
      { label: 'mkdir', kind: 'Function', insert: 'mkdir(${1:path})', isSnippet: true, doc: 'Create a directory named path.' },
      { label: 'environ.get', kind: 'Function', insert: 'environ.get("${1:VAR_NAME}", "${2:default}")', isSnippet: true, doc: 'Get environment variable.' }
    ],
    sys: [
      { label: 'argv', kind: 'Variable', insert: 'argv', doc: 'The list of command line arguments passed to a Python script.' },
      { label: 'stdin.read', kind: 'Function', insert: 'stdin.read()', doc: 'Read all input from standard input.' },
      { label: 'exit', kind: 'Function', insert: 'exit(${1:0})', isSnippet: true, doc: 'Exit the interpreter by raising SystemExit(status).' }
    ]
  };

  // Register Aliases for intuitive sub-access
  PY_MEMBERS.numpy = PY_MEMBERS.np;
  PY_MEMBERS.pandas = PY_MEMBERS.pd;
  PY_MEMBERS['matplotlib.pyplot'] = PY_MEMBERS.plt;
  PY_MEMBERS.seaborn = PY_MEMBERS.sns;
  PY_MEMBERS.model_selection = PY_MEMBERS['sklearn.model_selection'];
  PY_MEMBERS.metrics = PY_MEMBERS['sklearn.metrics'];
  PY_MEMBERS.linear_model = PY_MEMBERS['sklearn.linear_model'];
  PY_MEMBERS.ensemble = PY_MEMBERS['sklearn.ensemble'];
  PY_MEMBERS.preprocessing = PY_MEMBERS['sklearn.preprocessing'];
  PY_MEMBERS.tree = PY_MEMBERS['sklearn.tree'];
  PY_MEMBERS.cluster = PY_MEMBERS['sklearn.cluster'];
  PY_MEMBERS.svm = PY_MEMBERS['sklearn.svm'];
  PY_MEMBERS.neighbors = PY_MEMBERS['sklearn.neighbors'];
  PY_MEMBERS.naive_bayes = PY_MEMBERS['sklearn.naive_bayes'];
  PY_MEMBERS.decomposition = PY_MEMBERS['sklearn.decomposition'];
  PY_MEMBERS.impute = PY_MEMBERS['sklearn.impute'];
  PY_MEMBERS.pipeline = PY_MEMBERS['sklearn.pipeline'];
  PY_MEMBERS.datasets = PY_MEMBERS['sklearn.datasets'];
  PY_MEMBERS.nn = PY_MEMBERS['torch.nn'];
  PY_MEMBERS.optim = PY_MEMBERS['torch.optim'];
  PY_MEMBERS.model = PY_MEMBERS.estimator;
  PY_MEMBERS.clf = PY_MEMBERS.estimator;
  PY_MEMBERS.reg = PY_MEMBERS.estimator;
  PY_MEMBERS.lr = PY_MEMBERS.estimator;
  PY_MEMBERS.rf = PY_MEMBERS.estimator;
  PY_MEMBERS.scaler = PY_MEMBERS.estimator;

  monaco.languages.registerCompletionItemProvider('python', {
    triggerCharacters: ['.', ' ', '(', ',', '<', ':', '"', "'", '@'],
    provideCompletionItems: (model, position) => {
      const lineContent = model.getLineContent(position.lineNumber);
      const lineUntilCursor = lineContent.substring(0, position.column - 1);
      const word = model.getWordUntilPosition(position);
      const defaultRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      // 1. Module import auto-completion (e.g. "import sk" or "from sk" or "from sklearn.")
      const importMatch = lineUntilCursor.match(/(?:^|\s)(?:import|from)\s+([a-zA-Z_0-9.]*)$/);
      if (importMatch) {
        const query = importMatch[1].toLowerCase();
        const startCol = position.column - importMatch[1].length;
        const replaceRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: startCol,
          endColumn: position.column
        };
        const suggestions = PY_MODULES
          .filter((m) => !query || m.name.toLowerCase().includes(query))
          .map((m) => mkItem(m.name, monaco.languages.CompletionItemKind.Module, m.name, m.doc, replaceRange));
        return { suggestions };
      }

      // 2. Specific from-import statement (e.g. "from sklearn.metrics import acc")
      const fromImportMatch = lineUntilCursor.match(/(?:^|\s)from\s+([a-zA-Z_0-9.]+)\s+import\s+([a-zA-Z_0-9, ]*)$/);
      if (fromImportMatch) {
        const modName = fromImportMatch[1];
        const lastToken = fromImportMatch[2].split(',').pop().trim();
        const startCol = position.column - lastToken.length;
        const replaceRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: startCol,
          endColumn: position.column
        };
        const members = PY_MEMBERS[modName] || [];
        if (members.length > 0) {
          const suggestions = members
            .filter((m) => !lastToken || m.label.toLowerCase().includes(lastToken.toLowerCase()))
            .map((m) =>
              mkItem(m.label, monaco.languages.CompletionItemKind[m.kind] || monaco.languages.CompletionItemKind.Function, m.label, m.doc, replaceRange, false)
            );
          return { suggestions };
        }
      }

      // 3. Dot member access (e.g. "sklearn." or "np." or "df." or "sklearn.model_selection.")
      const dotMatch = lineUntilCursor.match(/([a-zA-Z_]\w*(?:\.[a-zA-Z_]\w*)*)\.([a-zA-Z_]\w*)?$/);
      if (dotMatch) {
        const objName = dotMatch[1];
        const propPrefix = dotMatch[2] || '';
        const dotRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: position.column - propPrefix.length,
          endColumn: position.column
        };
        const members = PY_MEMBERS[objName];
        if (members && members.length > 0) {
          const suggestions = members
            .filter((m) => !propPrefix || m.label.toLowerCase().includes(propPrefix.toLowerCase()))
            .map((m) =>
              mkItem(m.label, monaco.languages.CompletionItemKind[m.kind] || monaco.languages.CompletionItemKind.Method, m.insert || m.label, m.doc, dotRange, m.isSnippet)
            );
          return { suggestions };
        }
      }

      // 4. Default Python Built-ins, Keywords & Snippets
      const builtins = [
        mkItem('print', monaco.languages.CompletionItemKind.Function, 'print(${1:value})', 'print(*values, sep=" ", end="\\n", file=sys.stdout, flush=False)', defaultRange, true),
        mkItem('len', monaco.languages.CompletionItemKind.Function, 'len(${1:object})', 'len(obj) -> int\nReturn the number of items in a sequence or collection.', defaultRange, true),
        mkItem('range', monaco.languages.CompletionItemKind.Function, 'range(${1:stop})', 'range(stop) or range(start, stop[, step])', defaultRange, true),
        mkItem('input', monaco.languages.CompletionItemKind.Function, 'input(${1:"Prompt: "})', 'input(prompt="") -> str\nRead a string from standard input.', defaultRange, true),
        mkItem('enumerate', monaco.languages.CompletionItemKind.Function, 'enumerate(${1:iterable})', 'enumerate(iterable, start=0) -> iterator of (index, item)', defaultRange, true),
        mkItem('zip', monaco.languages.CompletionItemKind.Function, 'zip(${1:iter1}, ${2:iter2})', 'zip(*iterables) -> iterator of tuples', defaultRange, true),
        mkItem('sum', monaco.languages.CompletionItemKind.Function, 'sum(${1:iterable})', 'sum(iterable, start=0) -> number', defaultRange, true),
        mkItem('sorted', monaco.languages.CompletionItemKind.Function, 'sorted(${1:iterable})', 'sorted(iterable, /, *, key=None, reverse=False)', defaultRange, true),
        mkItem('map', monaco.languages.CompletionItemKind.Function, 'map(${1:func}, ${2:iterable})', 'map(func, *iterables)', defaultRange, true),
        mkItem('filter', monaco.languages.CompletionItemKind.Function, 'filter(${1:func}, ${2:iterable})', 'filter(func, iterable)', defaultRange, true),
        mkItem('abs', monaco.languages.CompletionItemKind.Function, 'abs(${1:x})', 'Return the absolute value of the argument.', defaultRange, true),
        mkItem('round', monaco.languages.CompletionItemKind.Function, 'round(${1:number}, ${2:ndigits})', 'Round a number to given decimal precision.', defaultRange, true),
        mkItem('open', monaco.languages.CompletionItemKind.Function, 'open("${1:filename}", "${2:r}", encoding="utf-8")', 'Open file and return a stream.', defaultRange, true),
        mkItem('int', monaco.languages.CompletionItemKind.Class, 'int(${1:x})', 'Convert a number or string to an integer.', defaultRange, true),
        mkItem('float', monaco.languages.CompletionItemKind.Class, 'float(${1:x})', 'Convert a string or number to a floating point number.', defaultRange, true),
        mkItem('str', monaco.languages.CompletionItemKind.Class, 'str(${1:object})', 'Create a new string object from the given object.', defaultRange, true),
        mkItem('list', monaco.languages.CompletionItemKind.Class, 'list(${1:iterable})', 'Built-in mutable sequence.', defaultRange, true),
        mkItem('dict', monaco.languages.CompletionItemKind.Class, 'dict(${1})', 'Built-in associative dictionary.', defaultRange, true),
        mkItem('set', monaco.languages.CompletionItemKind.Class, 'set(${1:iterable})', 'Built-in mutable unordered collection of unique elements.', defaultRange, true),
        // Snippets
        mkItem('def_func', monaco.languages.CompletionItemKind.Snippet, 'def ${1:func_name}(${2:args}):\n    ${0:pass}', 'Function definition snippet', defaultRange, true),
        mkItem('for_loop', monaco.languages.CompletionItemKind.Snippet, 'for ${1:item} in ${2:iterable}:\n    ${0:pass}', 'For loop iteration snippet', defaultRange, true),
        mkItem('while_loop', monaco.languages.CompletionItemKind.Snippet, 'while ${1:condition}:\n    ${0:pass}', 'While loop snippet', defaultRange, true),
        mkItem('try_except', monaco.languages.CompletionItemKind.Snippet, 'try:\n    ${1:pass}\nexcept ${2:Exception} as ${3:e}:\n    ${0:pass}', 'Try / Except error handler', defaultRange, true),
        mkItem('if_main', monaco.languages.CompletionItemKind.Snippet, 'if __name__ == "__main__":\n    ${0:main()}', 'Script execution entry point', defaultRange, true),
        mkItem('import_datascience', monaco.languages.CompletionItemKind.Snippet, 'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.metrics import accuracy_score\n', 'Import essential Data Science & ML stack', defaultRange, true),
        mkItem('torch_model', monaco.languages.CompletionItemKind.Snippet, 'import torch\nimport torch.nn as nn\n\nclass ${1:NeuralNet}(nn.Module):\n    def __init__(self, in_features, num_classes):\n        super().__init__()\n        self.fc = nn.Sequential(\n            nn.Linear(in_features, 64),\n            nn.ReLU(),\n            nn.Linear(64, num_classes)\n        )\n\n    def forward(self, x):\n        return self.fc(x)\n', 'PyTorch Neural Network Module Template', defaultRange, true)
      ];

      return { suggestions: builtins };
    }
  });

  // ---------------------------------------------------------------------------
  // C & C++ INTELLISENSE
  // ---------------------------------------------------------------------------
  const CPP_HEADERS = ['iostream', 'vector', 'string', 'algorithm', 'map', 'set', 'unordered_map', 'unordered_set', 'queue', 'stack', 'cmath', 'cstdio', 'cstdlib', 'cstring', 'iomanip', 'sstream', 'numeric', 'climits'];
  const CPP_MEMBERS = [
    { label: 'push_back', kind: 'Method', insert: 'push_back(${1:val})', isSnippet: true, doc: 'Add element to the end of the container.' },
    { label: 'emplace_back', kind: 'Method', insert: 'emplace_back(${1:args})', isSnippet: true, doc: 'Construct and insert element at end.' },
    { label: 'pop_back', kind: 'Method', insert: 'pop_back()', doc: 'Delete last element of the container.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements in the container.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Test whether container is empty.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Clear content of container.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Return iterator to beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Return iterator to end.' },
    { label: 'insert', kind: 'Method', insert: 'insert(${1:val})', isSnippet: true, doc: 'Insert elements.' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:position})', isSnippet: true, doc: 'Erase elements.' },
    { label: 'find', kind: 'Method', insert: 'find(${1:val})', isSnippet: true, doc: 'Find element in container.' },
    { label: 'substr', kind: 'Method', insert: 'substr(${1:pos}, ${2:len})', isSnippet: true, doc: 'Generate substring.' },
    { label: 'length', kind: 'Method', insert: 'length()', doc: 'Return length of string.' },
    { label: 'c_str', kind: 'Method', insert: 'c_str()', doc: 'Get C string equivalent.' }
  ];

  const cppProvider = (model, position) => {
    const lineContent = model.getLineContent(position.lineNumber);
    const lineUntilCursor = lineContent.substring(0, position.column - 1);
    const word = model.getWordUntilPosition(position);
    const defaultRange = {
      startLineNumber: position.lineNumber,
      endLineNumber: position.lineNumber,
      startColumn: word.startColumn,
      endColumn: word.endColumn
    };

    if (/#include\s*<([^>]*)$/.test(lineUntilCursor)) {
      return {
        suggestions: CPP_HEADERS.map((h) => mkItem(`<${h}>`, monaco.languages.CompletionItemKind.Module, `${h}>`, `C++ Standard Library Header <${h}>`, defaultRange))
      };
    }

    if (/std::(\w*)$/.test(lineUntilCursor)) {
      const stdItems = [
        mkItem('cout', monaco.languages.CompletionItemKind.Variable, 'cout << ${1:value} << "\\n";', 'std::cout character output stream', defaultRange, true),
        mkItem('cin', monaco.languages.CompletionItemKind.Variable, 'cin >> ${1:variable};', 'std::cin character input stream', defaultRange, true),
        mkItem('endl', monaco.languages.CompletionItemKind.Variable, 'endl', 'Insert newline and flush stream', defaultRange),
        mkItem('vector', monaco.languages.CompletionItemKind.Class, 'vector<${1:int}> ${2:vec};', 'std::vector dynamic array', defaultRange, true),
        mkItem('string', monaco.languages.CompletionItemKind.Class, 'string ${1:str};', 'std::string class', defaultRange, true),
        mkItem('map', monaco.languages.CompletionItemKind.Class, 'map<${1:int}, ${2:int}> ${3:mp};', 'std::map sorted associative container', defaultRange, true),
        mkItem('set', monaco.languages.CompletionItemKind.Class, 'set<${1:int}> ${2:st};', 'std::set sorted unique container', defaultRange, true),
        mkItem('sort', monaco.languages.CompletionItemKind.Function, 'sort(${1:vec}.begin(), ${1:vec}.end());', 'std::sort elements in range', defaultRange, true),
        mkItem('reverse', monaco.languages.CompletionItemKind.Function, 'reverse(${1:vec}.begin(), ${1:vec}.end());', 'std::reverse elements in range', defaultRange, true),
        mkItem('min', monaco.languages.CompletionItemKind.Function, 'min(${1:a}, ${2:b})', 'std::min smallest value', defaultRange, true),
        mkItem('max', monaco.languages.CompletionItemKind.Function, 'max(${1:a}, ${2:b})', 'std::max largest value', defaultRange, true)
      ];
      return { suggestions: stdItems };
    }

    if (/(?:\.|->)(\w*)$/.test(lineUntilCursor)) {
      const match = lineUntilCursor.match(/(?:\.|->)(\w*)$/);
      const prefix = match ? match[1] : '';
      const dotRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: position.column - prefix.length,
        endColumn: position.column
      };
      return {
        suggestions: CPP_MEMBERS.map((m) => mkItem(m.label, monaco.languages.CompletionItemKind.Method, m.insert, m.doc, dotRange, m.isSnippet))
      };
    }

    const defaultCpp = [
      mkItem('printf', monaco.languages.CompletionItemKind.Function, 'printf("${1:%s}\\n", ${2:args});', 'Formatted stdout print', defaultRange, true),
      mkItem('scanf', monaco.languages.CompletionItemKind.Function, 'scanf("${1:%d}", &${2:val});', 'Formatted stdin scan', defaultRange, true),
      mkItem('malloc', monaco.languages.CompletionItemKind.Function, '(${1:int*})malloc(${2:size} * sizeof(${1:int}));', 'Allocate dynamic memory', defaultRange, true),
      mkItem('free', monaco.languages.CompletionItemKind.Function, 'free(${1:ptr});', 'Deallocate dynamic memory', defaultRange, true),
      mkItem('cpp_boilerplate', monaco.languages.CompletionItemKind.Snippet, '#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    ${0}\n    return 0;\n}', 'C++ Solution Boilerplate', defaultRange, true)
    ];

    return { suggestions: defaultCpp };
  };

  monaco.languages.registerCompletionItemProvider('cpp', { triggerCharacters: ['.', ':', '<', '(', ',', ' ', '>'], provideCompletionItems: cppProvider });
  monaco.languages.registerCompletionItemProvider('c', { triggerCharacters: ['.', ':', '<', '(', ',', ' ', '>'], provideCompletionItems: cppProvider });

  // ---------------------------------------------------------------------------
  // JAVA INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('java', {
    triggerCharacters: ['.', '(', ',', ' ', '<'],
    provideCompletionItems: (model, position) => {
      const lineContent = model.getLineContent(position.lineNumber);
      const lineUntilCursor = lineContent.substring(0, position.column - 1);
      const word = model.getWordUntilPosition(position);
      const defaultRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };

      if (/import\s+java\.(\w*)$/.test(lineUntilCursor)) {
        const pkgs = ['util.*', 'util.Scanner', 'util.ArrayList', 'util.HashMap', 'util.Arrays', 'util.Collections', 'io.*', 'math.*'];
        return { suggestions: pkgs.map((p) => mkItem(p, monaco.languages.CompletionItemKind.Module, p, `Import java.${p}`, defaultRange)) };
      }

      if (/(?:sc|scanner)\.(\w*)$/i.test(lineUntilCursor)) {
        const match = lineUntilCursor.match(/(?:sc|scanner)\.(\w*)$/i);
        const prefix = match ? match[1] : '';
        const dotRange = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: position.column - prefix.length,
          endColumn: position.column
        };
        const scMethods = [
          mkItem('nextInt()', monaco.languages.CompletionItemKind.Method, 'nextInt()', 'Scans the next token of the input as an int.', dotRange),
          mkItem('nextLine()', monaco.languages.CompletionItemKind.Method, 'nextLine()', 'Advances this scanner past the current line and returns skipped input.', dotRange),
          mkItem('next()', monaco.languages.CompletionItemKind.Method, 'next()', 'Finds and returns the next complete token from this scanner.', dotRange),
          mkItem('nextDouble()', monaco.languages.CompletionItemKind.Method, 'nextDouble()', 'Scans the next token as a double.', dotRange),
          mkItem('nextLong()', monaco.languages.CompletionItemKind.Method, 'nextLong()', 'Scans the next token as a long.', dotRange),
          mkItem('hasNext()', monaco.languages.CompletionItemKind.Method, 'hasNext()', 'Returns true if this scanner has another token in its input.', dotRange),
          mkItem('hasNextInt()', monaco.languages.CompletionItemKind.Method, 'hasNextInt()', 'Returns true if the next token is an integer.', dotRange),
          mkItem('close()', monaco.languages.CompletionItemKind.Method, 'close()', 'Closes this scanner.', dotRange)
        ];
        return { suggestions: scMethods };
      }

      if (/System\.(\w*)$/.test(lineUntilCursor)) {
        return {
          suggestions: [
            mkItem('out.println', monaco.languages.CompletionItemKind.Method, 'out.println(${1:value});', 'Print line to stdout', defaultRange, true),
            mkItem('out.print', monaco.languages.CompletionItemKind.Method, 'out.print(${1:value});', 'Print to stdout without newline', defaultRange, true),
            mkItem('out.printf', monaco.languages.CompletionItemKind.Method, 'out.printf("${1:%s}\\n", ${2:args});', 'Formatted stdout print', defaultRange, true),
            mkItem('currentTimeMillis', monaco.languages.CompletionItemKind.Method, 'currentTimeMillis()', 'Current time in milliseconds', defaultRange)
          ]
        };
      }

      if (/Math\.(\w*)$/.test(lineUntilCursor)) {
        return {
          suggestions: [
            mkItem('sqrt', monaco.languages.CompletionItemKind.Method, 'sqrt(${1:a})', 'Square root', defaultRange, true),
            mkItem('pow', monaco.languages.CompletionItemKind.Method, 'pow(${1:a}, ${2:b})', 'Power calculation', defaultRange, true),
            mkItem('abs', monaco.languages.CompletionItemKind.Method, 'abs(${1:a})', 'Absolute value', defaultRange, true),
            mkItem('max', monaco.languages.CompletionItemKind.Method, 'max(${1:a}, ${2:b})', 'Maximum of two values', defaultRange, true),
            mkItem('min', monaco.languages.CompletionItemKind.Method, 'min(${1:a}, ${2:b})', 'Minimum of two values', defaultRange, true),
            mkItem('floor', monaco.languages.CompletionItemKind.Method, 'floor(${1:a})', 'Floor calculation', defaultRange, true),
            mkItem('ceil', monaco.languages.CompletionItemKind.Method, 'ceil(${1:a})', 'Ceiling calculation', defaultRange, true)
          ]
        };
      }

      const defaultJava = [
        mkItem('System.out.println', monaco.languages.CompletionItemKind.Method, 'System.out.println(${1:value});', 'Print line to stdout', defaultRange, true),
        mkItem('Scanner', monaco.languages.CompletionItemKind.Class, 'Scanner ${1:sc} = new Scanner(System.in);', 'Scanner for stdin parsing', defaultRange, true),
        mkItem('ArrayList', monaco.languages.CompletionItemKind.Class, 'ArrayList<${1:Integer}> ${2:list} = new ArrayList<>();', 'Resizable-array List implementation', defaultRange, true),
        mkItem('HashMap', monaco.languages.CompletionItemKind.Class, 'HashMap<${1:String}, ${2:Integer}> ${3:map} = new HashMap<>();', 'Hash table based Map', defaultRange, true),
        mkItem('Arrays.sort', monaco.languages.CompletionItemKind.Method, 'Arrays.sort(${1:arr});', 'Sorts specified array into ascending order', defaultRange, true),
        mkItem('Collections.sort', monaco.languages.CompletionItemKind.Method, 'Collections.sort(${1:list});', 'Sorts specified list into ascending order', defaultRange, true),
        mkItem('java_main', monaco.languages.CompletionItemKind.Snippet, 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        ${0}\n    }\n}', 'Java Main Class Boilerplate', defaultRange, true)
      ];

      return { suggestions: defaultJava };
    }
  });

  // ---------------------------------------------------------------------------
  // JAVASCRIPT / TYPESCRIPT / REACT INTELLISENSE
  // ---------------------------------------------------------------------------
  const jsProvider = (model, position) => {
    const lineContent = model.getLineContent(position.lineNumber);
    const lineUntilCursor = lineContent.substring(0, position.column - 1);
    const word = model.getWordUntilPosition(position);
    const defaultRange = {
      startLineNumber: position.lineNumber,
      endLineNumber: position.lineNumber,
      startColumn: word.startColumn,
      endColumn: word.endColumn
    };

    if (/React\.(\w*)$/.test(lineUntilCursor) || /use(\w*)$/.test(lineUntilCursor)) {
      const reactHooks = [
        mkItem('useState', monaco.languages.CompletionItemKind.Function, 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:initialState});', 'React State Hook', defaultRange, true),
        mkItem('useEffect', monaco.languages.CompletionItemKind.Function, 'useEffect(() => {\n    ${1}\n    return () => {\n        ${2}\n    };\n}, [${3}]);', 'React Effect Hook', defaultRange, true),
        mkItem('useMemo', monaco.languages.CompletionItemKind.Function, 'const ${1:memoized} = useMemo(() => {\n    return ${2:compute};\n}, [${3:deps}]);', 'React Memo Hook', defaultRange, true),
        mkItem('useCallback', monaco.languages.CompletionItemKind.Function, 'const ${1:callback} = useCallback((${2:args}) => {\n    ${3}\n}, [${4:deps}]);', 'React Callback Hook', defaultRange, true),
        mkItem('useRef', monaco.languages.CompletionItemKind.Function, 'const ${1:ref} = useRef(${2:null});', 'React Ref Hook', defaultRange, true),
        mkItem('useContext', monaco.languages.CompletionItemKind.Function, 'const ${1:value} = useContext(${2:MyContext});', 'React Context Hook', defaultRange, true),
        mkItem('useReducer', monaco.languages.CompletionItemKind.Function, 'const [${1:state}, dispatch] = useReducer(${2:reducer}, ${3:initialState});', 'React Reducer Hook', defaultRange, true)
      ];
      return { suggestions: reactHooks };
    }

    if (/console\.(\w*)$/.test(lineUntilCursor)) {
      return {
        suggestions: [
          mkItem('log', monaco.languages.CompletionItemKind.Method, 'log(${1:data})', 'console.log stdout print', defaultRange, true),
          mkItem('error', monaco.languages.CompletionItemKind.Method, 'error(${1:err})', 'console.error stderr print', defaultRange, true),
          mkItem('warn', monaco.languages.CompletionItemKind.Method, 'warn(${1:msg})', 'console.warn warning print', defaultRange, true),
          mkItem('table', monaco.languages.CompletionItemKind.Method, 'table(${1:tabularData})', 'Display tabular data as a table', defaultRange, true)
        ]
      };
    }

    if (/\.(\w*)$/.test(lineUntilCursor)) {
      const match = lineUntilCursor.match(/\.(\w*)$/);
      const prefix = match ? match[1] : '';
      const dotRange = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: position.column - prefix.length,
        endColumn: position.column
      };
      const arrStrMethods = [
        mkItem('map', monaco.languages.CompletionItemKind.Method, 'map((${1:item}, ${2:idx}) => ${3:item})', 'Array map projection', dotRange, true),
        mkItem('filter', monaco.languages.CompletionItemKind.Method, 'filter((${1:item}) => ${2:true})', 'Array filter predicate', dotRange, true),
        mkItem('reduce', monaco.languages.CompletionItemKind.Method, 'reduce((${1:acc}, ${2:cur}) => ${3:acc + cur}, ${4:0})', 'Array reduce fold', dotRange, true),
        mkItem('forEach', monaco.languages.CompletionItemKind.Method, 'forEach((${1:item}) => {\n    ${2}\n})', 'Array forEach loop', dotRange, true),
        mkItem('find', monaco.languages.CompletionItemKind.Method, 'find((${1:item}) => ${2:item.id === id})', 'Find matching element', dotRange, true),
        mkItem('includes', monaco.languages.CompletionItemKind.Method, 'includes(${1:value})', 'Check if collection contains value', dotRange, true),
        mkItem('slice', monaco.languages.CompletionItemKind.Method, 'slice(${1:start}, ${2:end})', 'Slice portion of array or string', dotRange, true),
        mkItem('split', monaco.languages.CompletionItemKind.Method, 'split("${1: }")', 'Split string into array of strings', dotRange, true),
        mkItem('join', monaco.languages.CompletionItemKind.Method, 'join("${1:, }")', 'Join array elements into string', dotRange, true),
        mkItem('length', monaco.languages.CompletionItemKind.Property, 'length', 'Array or string length', dotRange)
      ];
      return { suggestions: arrStrMethods };
    }

    const defaultJs = [
      mkItem('console.log', monaco.languages.CompletionItemKind.Function, 'console.log(${1:value});', 'Log value to browser or terminal console', defaultRange, true),
      mkItem('fetch_api', monaco.languages.CompletionItemKind.Snippet, 'const res = await fetch("${1:url}");\nconst data = await res.json();', 'Async fetch REST API request', defaultRange, true),
      mkItem('react_component', monaco.languages.CompletionItemKind.Snippet, 'import React, { useState } from "react";\n\nexport default function ${1:App}() {\n    const [count, setCount] = useState(0);\n    return (\n        <div>\n            <h1>{count}</h1>\n            <button onClick={() => setCount(c => c + 1)}>Increment</button>\n        </div>\n    );\n}', 'React Functional Component with State', defaultRange, true)
    ];

    return { suggestions: defaultJs };
  };

  monaco.languages.registerCompletionItemProvider('javascript', { triggerCharacters: ['.', '<', '(', ',', ' '], provideCompletionItems: jsProvider });
  monaco.languages.registerCompletionItemProvider('typescript', { triggerCharacters: ['.', '<', '(', ',', ' '], provideCompletionItems: jsProvider });

  // ---------------------------------------------------------------------------
  // SQL INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('sql', {
    triggerCharacters: [' ', '(', ',', '.'],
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
        'IS NULL', 'IS NOT NULL', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'CASE WHEN'
      ];

      const suggestions = keywords.map((kw) =>
        mkItem(kw, ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE'].includes(kw) ? monaco.languages.CompletionItemKind.Function : monaco.languages.CompletionItemKind.Keyword, kw, `SQL Keyword / Function: ${kw}`, range)
      );

      suggestions.push(mkItem('select_all', monaco.languages.CompletionItemKind.Snippet, 'SELECT * FROM ${1:table_name} WHERE ${2:condition};', 'Standard SELECT query snippet', range, true));
      return { suggestions };
    }
  });

  // ---------------------------------------------------------------------------
  // GO INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('go', {
    triggerCharacters: ['.', '(', ' ', '"'],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('fmt.Println', monaco.languages.CompletionItemKind.Function, 'fmt.Println(${1:value})', 'Formats and writes to standard output with newline', range, true),
          mkItem('fmt.Printf', monaco.languages.CompletionItemKind.Function, 'fmt.Printf("${1:%v}\\n", ${2:val})', 'Formatted print to stdout', range, true),
          mkItem('make', monaco.languages.CompletionItemKind.Function, 'make(${1:[]int}, ${2:0})', 'Allocates and initializes slice, map or chan', range, true),
          mkItem('append', monaco.languages.CompletionItemKind.Function, 'append(${1:slice}, ${2:element})', 'Appends elements to the end of a slice', range, true),
          mkItem('go_main', monaco.languages.CompletionItemKind.Snippet, 'package main\n\nimport (\n    "fmt"\n)\n\nfunc main() {\n    fmt.Println("Hello, World!")\n    ${0}\n}', 'Go Main Application Boilerplate', range, true)
        ]
      };
    }
  });

  // ---------------------------------------------------------------------------
  // RUST INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('rust', {
    triggerCharacters: ['.', ':', '!', '(', ' ', '"'],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('println!', monaco.languages.CompletionItemKind.Function, 'println!("${1:{}", ${2:val});', 'Prints to stdout with newline', range, true),
          mkItem('vec!', monaco.languages.CompletionItemKind.Function, 'vec![${1}]', 'Creates a Vec containing the arguments', range, true),
          mkItem('Vec::new', monaco.languages.CompletionItemKind.Function, 'Vec::new()', 'Constructs a new, empty Vec<T>', range),
          mkItem('rust_main', monaco.languages.CompletionItemKind.Snippet, 'fn main() {\n    println!("Hello, World!");\n    ${0}\n}', 'Rust Main Function Boilerplate', range, true)
        ]
      };
    }
  });

  // ---------------------------------------------------------------------------
  // PHP INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('php', {
    triggerCharacters: ['$', '-', '>', '(', ' '],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('echo', monaco.languages.CompletionItemKind.Keyword, 'echo ${1:$var} . "\\n";', 'Output one or more strings', range, true),
          mkItem('print_r', monaco.languages.CompletionItemKind.Function, 'print_r(${1:$var});', 'Prints human-readable information about a variable', range, true),
          mkItem('var_dump', monaco.languages.CompletionItemKind.Function, 'var_dump(${1:$var});', 'Dumps information about a variable', range, true),
          mkItem('count', monaco.languages.CompletionItemKind.Function, 'count(${1:$array})', 'Counts elements in an array', range, true),
          mkItem('php_main', monaco.languages.CompletionItemKind.Snippet, '<?php\n\nfunction main() {\n    ${0}\n}\n\nmain();\n', 'PHP Main Script Boilerplate', range, true)
        ]
      };
    }
  });

  // ---------------------------------------------------------------------------
  // RUBY INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('ruby', {
    triggerCharacters: ['.', ':', ' '],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('puts', monaco.languages.CompletionItemKind.Function, 'puts ${1:value}', 'Prints string to stdout with newline', range, true),
          mkItem('print', monaco.languages.CompletionItemKind.Function, 'print ${1:value}', 'Prints string to stdout without newline', range, true),
          mkItem('gets.chomp', monaco.languages.CompletionItemKind.Function, 'gets.chomp', 'Read line from stdin', range),
          mkItem('each', monaco.languages.CompletionItemKind.Method, 'each do |${1:item}|\n    ${2}\nend', 'Ruby each iterator block', range, true),
          mkItem('ruby_main', monaco.languages.CompletionItemKind.Snippet, 'def main\n    ${0}\nend\n\nmain\n', 'Ruby Main Script Boilerplate', range, true)
        ]
      };
    }
  });

  // ---------------------------------------------------------------------------
  // R INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('r', {
    triggerCharacters: ['$', '(', ' '],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('data.frame', monaco.languages.CompletionItemKind.Function, 'data.frame(${1})', 'Create data frame', range, true),
          mkItem('summary', monaco.languages.CompletionItemKind.Function, 'summary(${1:df})', 'Object summary', range, true),
          mkItem('read.csv', monaco.languages.CompletionItemKind.Function, 'read.csv("${1:data.csv}")', 'Read CSV into data frame', range, true),
          mkItem('plot', monaco.languages.CompletionItemKind.Function, 'plot(${1:x}, ${2:y})', 'Generic X-Y plotting', range, true),
          mkItem('lm', monaco.languages.CompletionItemKind.Function, 'lm(${1:y} ~ ${2:x}, data = ${3:df})', 'Fit linear models', range, true)
        ]
      };
    }
  });

  // ---------------------------------------------------------------------------
  // BASH / SHELL INTELLISENSE
  // ---------------------------------------------------------------------------
  monaco.languages.registerCompletionItemProvider('shell', {
    triggerCharacters: ['$', ' '],
    provideCompletionItems: (model, position) => {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn
      };
      return {
        suggestions: [
          mkItem('echo', monaco.languages.CompletionItemKind.Function, 'echo "${1:message}"', 'Print message to stdout', range, true),
          mkItem('read', monaco.languages.CompletionItemKind.Function, 'read -r ${1:VAR_NAME}', 'Read line from stdin', range, true),
          mkItem('grep', monaco.languages.CompletionItemKind.Function, 'grep -E "${1:pattern}" ${2:file}', 'Search file for lines matching regular expression', range, true),
          mkItem('awk', monaco.languages.CompletionItemKind.Function, "awk '{print $1}' ${1:file}", 'Pattern scanning and processing language', range, true),
          mkItem('sed', monaco.languages.CompletionItemKind.Function, 'sed "s/${1:find}/${2:replace}/g" ${3:file}', 'Stream editor for filtering and transforming text', range, true),
          mkItem('bash_boilerplate', monaco.languages.CompletionItemKind.Snippet, '#!/usr/bin/env bash\nset -euo pipefail\n\n${0}\n', 'Robust Bash Script Boilerplate', range, true)
        ]
      };
    }
  });
}
