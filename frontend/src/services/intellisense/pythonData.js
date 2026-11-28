/**
 * Offline Python IntelliSense Data:
 * - Standard Library & Data Science / ML Modules
 * - Module, Sub-module, and Type Member Definitions
 * - Built-in Functions, Exceptions, Keywords & Snippets
 * - Function Signatures for SignatureHelp & Hover
 */

export const PY_MODULES = [
  // Data Science & Machine Learning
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
  { name: 'sklearn.feature_extraction', doc: 'Feature extraction from text and images.' },
  { name: 'sklearn.feature_extraction.text', doc: 'Text feature extraction: TfidfVectorizer, CountVectorizer.' },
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
  // Python Standard Library
  { name: 'math', doc: 'Mathematical functions (sqrt, pow, floor, ceil, sin, cos, pi).' },
  { name: 'os', doc: 'Operating system interfaces, environment variables, filesystem operations.' },
  { name: 'os.path', doc: 'Common pathname manipulations (join, exists, isfile, isdir).' },
  { name: 'sys', doc: 'System-specific parameters and functions (argv, stdin, stdout, exit).' },
  { name: 'json', doc: 'JSON encoder and decoder (loads, dumps, load, dump).' },
  { name: 'random', doc: 'Pseudo-random number generation (randint, choice, sample, shuffle).' },
  { name: 're', doc: 'Regular expression operations (match, search, findall, sub, split).' },
  { name: 'datetime', doc: 'Basic date and time types (datetime, date, time, timedelta).' },
  { name: 'collections', doc: 'Specialized container datatypes (deque, Counter, defaultdict, namedtuple).' },
  { name: 'itertools', doc: 'Functions creating iterators for efficient looping (combinations, permutations).' },
  { name: 'functools', doc: 'Higher-order functions and operations on callable objects (lru_cache, reduce, partial).' },
  { name: 'heapq', doc: 'Heap queue algorithm (priority queue implementation).' },
  { name: 'bisect', doc: 'Array bisection algorithm for binary search operations.' },
  { name: 'csv', doc: 'CSV file reading and writing utilities.' },
  { name: 'time', doc: 'Time access and conversions (time, sleep, perf_counter).' },
  { name: 'shutil', doc: 'High-level file and directory operations.' },
  { name: 'pathlib', doc: 'Object-oriented filesystem paths (Path).' },
  { name: 'typing', doc: 'Support for type hints (List, Dict, Tuple, Optional, Any, Callable).' },
  { name: 'copy', doc: 'Shallow and deep copy operations.' },
  { name: 'requests', doc: 'HTTP library for sending REST requests.' },
  { name: 'flask', doc: 'Lightweight WSGI web application framework.' },
  { name: 'sqlite3', doc: 'Embedded relational SQL database engine.' },
  { name: 'threading', doc: 'Thread-based parallelism (Thread, Lock, Event, Semaphore).' },
  { name: 'multiprocessing', doc: 'Process-based parallelism (Process, Pool, Queue).' },
  { name: 'queue', doc: 'Synchronized queue classes (Queue, LifoQueue, PriorityQueue).' },
  { name: 'string', doc: 'Common string operations and constants (ascii_lowercase, digits).' },
  { name: 'statistics', doc: 'Mathematical statistics functions (mean, median, mode, stdev).' },
  { name: 'fractions', doc: 'Rational number arithmetic (Fraction).' },
  { name: 'decimal', doc: 'Decimal fixed-point and floating-point arithmetic (Decimal).' },
  { name: 'hashlib', doc: 'Secure hashes and message digests (sha256, md5).' },
  { name: 'pprint', doc: 'Data pretty printer (pprint, pformat).' },
  { name: 'io', doc: 'Core tools for working with streams (StringIO, BytesIO).' },
  { name: 'logging', doc: 'Logging facility for Python (basicConfig, getLogger, info, error).' },
  { name: 'argparse', doc: 'Parser for command-line options, arguments and sub-commands.' },
  { name: 'unittest', doc: 'Unit testing framework (TestCase, main).' },
  { name: 'urllib', doc: 'URL handling modules.' },
  { name: 'urllib.request', doc: 'Extensible library for opening URLs (urlopen, Request).' }
];

export const PY_MEMBERS = {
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
    { label: 'train_test_split', kind: 'Function', insert: 'train_test_split(${1:X}, ${2:y}, test_size=${3:0.2}, random_state=${4:42})', isSnippet: true, signature: 'train_test_split(*arrays, test_size=None, train_size=None, random_state=None, shuffle=True, stratify=None)', doc: 'Split arrays or matrices into random train and test subsets.' },
    { label: 'cross_val_score', kind: 'Function', insert: 'cross_val_score(${1:estimator}, ${2:X}, ${3:y}, cv=${4:5})', isSnippet: true, signature: 'cross_val_score(estimator, X, y=None, scoring=None, cv=None)', doc: 'Evaluate a score by cross-validation.' },
    { label: 'cross_validate', kind: 'Function', insert: 'cross_validate(${1:estimator}, ${2:X}, ${3:y}, cv=${4:5})', isSnippet: true, signature: 'cross_validate(estimator, X, y=None, scoring=None, cv=None)', doc: 'Evaluate metric(s) by cross-validation and record fit/score times.' },
    { label: 'KFold', kind: 'Class', insert: 'KFold(n_splits=${1:5}, shuffle=True, random_state=${2:42})', isSnippet: true, signature: 'KFold(n_splits=5, *, shuffle=False, random_state=None)', doc: 'K-Folds cross-validator.' },
    { label: 'StratifiedKFold', kind: 'Class', insert: 'StratifiedKFold(n_splits=${1:5}, shuffle=True, random_state=${2:42})', isSnippet: true, signature: 'StratifiedKFold(n_splits=5, *, shuffle=False, random_state=None)', doc: 'Stratified K-Folds cross-validator preserving class balance.' },
    { label: 'GridSearchCV', kind: 'Class', insert: 'GridSearchCV(${1:estimator}, ${2:param_grid}, cv=${3:5}, scoring="${4:accuracy}")', isSnippet: true, signature: 'GridSearchCV(estimator, param_grid, *, scoring=None, cv=None)', doc: 'Exhaustive search over specified parameter values for an estimator.' },
    { label: 'RandomizedSearchCV', kind: 'Class', insert: 'RandomizedSearchCV(${1:estimator}, ${2:param_distributions}, n_iter=${3:10}, cv=${4:5})', isSnippet: true, signature: 'RandomizedSearchCV(estimator, param_distributions, *, n_iter=10, cv=None)', doc: 'Randomized search on hyper parameters.' }
  ],
  'sklearn.metrics': [
    { label: 'accuracy_score', kind: 'Function', insert: 'accuracy_score(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'accuracy_score(y_true, y_pred, *, normalize=True)', doc: 'Accuracy classification score.' },
    { label: 'precision_score', kind: 'Function', insert: 'precision_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, signature: 'precision_score(y_true, y_pred, *, average="binary")', doc: 'Compute precision: tp / (tp + fp).' },
    { label: 'recall_score', kind: 'Function', insert: 'recall_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, signature: 'recall_score(y_true, y_pred, *, average="binary")', doc: 'Compute recall: tp / (tp + fn).' },
    { label: 'f1_score', kind: 'Function', insert: 'f1_score(${1:y_true}, ${2:y_pred}, average="${3:weighted}")', isSnippet: true, signature: 'f1_score(y_true, y_pred, *, average="binary")', doc: 'Compute the F1 score (balanced F-score).' },
    { label: 'confusion_matrix', kind: 'Function', insert: 'confusion_matrix(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'confusion_matrix(y_true, y_pred, *, labels=None)', doc: 'Compute confusion matrix to evaluate classification accuracy.' },
    { label: 'classification_report', kind: 'Function', insert: 'classification_report(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'classification_report(y_true, y_pred, *, target_names=None)', doc: 'Build a text report showing the main classification metrics.' },
    { label: 'mean_squared_error', kind: 'Function', insert: 'mean_squared_error(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'mean_squared_error(y_true, y_pred)', doc: 'Mean squared error regression loss.' },
    { label: 'mean_absolute_error', kind: 'Function', insert: 'mean_absolute_error(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'mean_absolute_error(y_true, y_pred)', doc: 'Mean absolute error regression loss.' },
    { label: 'r2_score', kind: 'Function', insert: 'r2_score(${1:y_true}, ${2:y_pred})', isSnippet: true, signature: 'r2_score(y_true, y_pred)', doc: 'R^2 (coefficient of determination) regression score function.' },
    { label: 'roc_auc_score', kind: 'Function', insert: 'roc_auc_score(${1:y_true}, ${2:y_score})', isSnippet: true, signature: 'roc_auc_score(y_true, y_score)', doc: 'Compute Area Under the ROC Curve.' },
    { label: 'roc_curve', kind: 'Function', insert: 'roc_curve(${1:y_true}, ${2:y_score})', isSnippet: true, signature: 'roc_curve(y_true, y_score)', doc: 'Compute Receiver operating characteristic (ROC) curve.' },
    { label: 'silhouette_score', kind: 'Function', insert: 'silhouette_score(${1:X}, ${2:labels})', isSnippet: true, signature: 'silhouette_score(X, labels, *, metric="euclidean")', doc: 'Compute mean Silhouette Coefficient of all samples.' }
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
    { label: 'MultinomialNB', kind: 'Class', insert: 'MultinomialNB()', doc: 'Naive Bayes classifier for multinomial models.' },
    { label: 'BernoulliNB', kind: 'Class', insert: 'BernoulliNB()', doc: 'Naive Bayes classifier for multivariate Bernoulli models.' }
  ],
  'sklearn.neural_network': [
    { label: 'MLPClassifier', kind: 'Class', insert: 'MLPClassifier(hidden_layer_sizes=(${1:100},), max_iter=${2:500})', isSnippet: true, doc: 'Multi-layer Perceptron classifier.' },
    { label: 'MLPRegressor', kind: 'Class', insert: 'MLPRegressor(hidden_layer_sizes=(${1:100},), max_iter=${2:500})', isSnippet: true, doc: 'Multi-layer Perceptron regressor.' }
  ],
  'sklearn.decomposition': [
    { label: 'PCA', kind: 'Class', insert: 'PCA(n_components=${1:2})', isSnippet: true, doc: 'Principal Component Analysis (PCA) linear dimensionality reduction.' },
    { label: 'TruncatedSVD', kind: 'Class', insert: 'TruncatedSVD(n_components=${1:2})', isSnippet: true, doc: 'Dimensionality reduction using truncated SVD.' },
    { label: 'FastICA', kind: 'Class', insert: 'FastICA(n_components=${1:2})', isSnippet: true, doc: 'FastICA: a fast algorithm for Independent Component Analysis.' }
  ],
  'sklearn.feature_extraction': [
    { label: 'text', kind: 'Module', doc: 'Text feature extraction module.' }
  ],
  'sklearn.feature_extraction.text': [
    { label: 'TfidfVectorizer', kind: 'Class', insert: 'TfidfVectorizer(max_features=${1:5000})', isSnippet: true, doc: 'Convert a collection of raw documents to a matrix of TF-IDF features.' },
    { label: 'CountVectorizer', kind: 'Class', insert: 'CountVectorizer(max_features=${1:5000})', isSnippet: true, doc: 'Convert a collection of text documents to a matrix of token counts.' }
  ],
  'sklearn.feature_selection': [
    { label: 'SelectKBest', kind: 'Class', insert: 'SelectKBest(score_func=${1:chi2}, k=${2:10})', isSnippet: true, doc: 'Select features according to the k highest scores.' },
    { label: 'RFE', kind: 'Class', insert: 'RFE(${1:estimator}, n_features_to_select=${2:5})', isSnippet: true, doc: 'Feature ranking with recursive feature elimination.' },
    { label: 'chi2', kind: 'Function', insert: 'chi2(${1:X}, ${2:y})', isSnippet: true, doc: 'Compute chi-squared stats between each non-negative feature and class.' }
  ],
  'sklearn.impute': [
    { label: 'SimpleImputer', kind: 'Class', insert: 'SimpleImputer(strategy="${1:mean}")', isSnippet: true, doc: 'Univariate imputer for completing missing values.' },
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
  estimator: [
    { label: 'fit', kind: 'Method', insert: 'fit(${1:X}, ${2:y})', isSnippet: true, signature: 'fit(X, y=None)', doc: 'Fit the model according to the given training data.' },
    { label: 'predict', kind: 'Method', insert: 'predict(${1:X})', isSnippet: true, signature: 'predict(X)', doc: 'Predict class labels or target values for samples in X.' },
    { label: 'predict_proba', kind: 'Method', insert: 'predict_proba(${1:X})', isSnippet: true, signature: 'predict_proba(X)', doc: 'Probability estimates for classification.' },
    { label: 'score', kind: 'Method', insert: 'score(${1:X}, ${2:y})', isSnippet: true, signature: 'score(X, y)', doc: 'Return the mean accuracy or R^2 score.' },
    { label: 'transform', kind: 'Method', insert: 'transform(${1:X})', isSnippet: true, signature: 'transform(X)', doc: 'Transform X according to fitted model or scaler.' },
    { label: 'fit_transform', kind: 'Method', insert: 'fit_transform(${1:X}, ${2:y})', isSnippet: true, signature: 'fit_transform(X, y=None)', doc: 'Fit to data, then transform it.' },
    { label: 'fit_predict', kind: 'Method', insert: 'fit_predict(${1:X})', isSnippet: true, signature: 'fit_predict(X, y=None)', doc: 'Fit and return cluster labels or predictions.' },
    { label: 'decision_function', kind: 'Method', insert: 'decision_function(${1:X})', isSnippet: true, doc: 'Evaluate the decision function for the samples in X.' },
    { label: 'get_params', kind: 'Method', insert: 'get_params()', doc: 'Get parameters for this estimator.' },
    { label: 'set_params', kind: 'Method', insert: 'set_params(${1:**params})', isSnippet: true, doc: 'Set the parameters of this estimator.' },
    { label: 'feature_importances_', kind: 'Property', insert: 'feature_importances_', doc: 'The impurity-based feature importances.' },
    { label: 'coef_', kind: 'Property', insert: 'coef_', doc: 'Estimated coefficients for the linear model.' },
    { label: 'intercept_', kind: 'Property', insert: 'intercept_', doc: 'Independent term in mathematical model.' }
  ],
  numpy: [
    { label: 'array', kind: 'Function', insert: 'array(${1:object})', isSnippet: true, signature: 'array(object, dtype=None, copy=True, order="K", ndmin=0)', doc: 'Create a NumPy ndarray.' },
    { label: 'zeros', kind: 'Function', insert: 'zeros(${1:shape})', isSnippet: true, signature: 'zeros(shape, dtype=float)', doc: 'Return a new array of given shape and type, filled with zeros.' },
    { label: 'ones', kind: 'Function', insert: 'ones(${1:shape})', isSnippet: true, signature: 'ones(shape, dtype=float)', doc: 'Return a new array of given shape and type, filled with ones.' },
    { label: 'full', kind: 'Function', insert: 'full(${1:shape}, ${2:fill_value})', isSnippet: true, signature: 'full(shape, fill_value, dtype=None)', doc: 'Return a new array filled with fill_value.' },
    { label: 'empty', kind: 'Function', insert: 'empty(${1:shape})', isSnippet: true, signature: 'empty(shape, dtype=float)', doc: 'Return a new uninitialized array of given shape.' },
    { label: 'eye', kind: 'Function', insert: 'eye(${1:N})', isSnippet: true, signature: 'eye(N, M=None, k=0, dtype=float)', doc: 'Return a 2-D array with ones on the diagonal and zeros elsewhere.' },
    { label: 'arange', kind: 'Function', insert: 'arange(${1:start}, ${2:stop}, ${3:step})', isSnippet: true, signature: 'arange([start,] stop[, step,], dtype=None)', doc: 'Return evenly spaced values within a given interval.' },
    { label: 'linspace', kind: 'Function', insert: 'linspace(${1:start}, ${2:stop}, num=${3:50})', isSnippet: true, signature: 'linspace(start, stop, num=50, endpoint=True)', doc: 'Return evenly spaced numbers over a specified interval.' },
    { label: 'reshape', kind: 'Function', insert: 'reshape(${1:a}, ${2:newshape})', isSnippet: true, signature: 'reshape(a, newshape)', doc: 'Gives a new shape to an array without changing its data.' },
    { label: 'dot', kind: 'Function', insert: 'dot(${1:a}, ${2:b})', isSnippet: true, signature: 'dot(a, b)', doc: 'Dot product of two arrays.' },
    { label: 'matmul', kind: 'Function', insert: 'matmul(${1:x1}, ${2:x2})', isSnippet: true, signature: 'matmul(x1, x2)', doc: 'Matrix product of two arrays.' },
    { label: 'mean', kind: 'Function', insert: 'mean(${1:a}, axis=${2:None})', isSnippet: true, signature: 'mean(a, axis=None, dtype=None)', doc: 'Compute the arithmetic mean along the specified axis.' },
    { label: 'median', kind: 'Function', insert: 'median(${1:a})', isSnippet: true, signature: 'median(a, axis=None)', doc: 'Compute the median along the specified axis.' },
    { label: 'std', kind: 'Function', insert: 'std(${1:a}, axis=${2:None})', isSnippet: true, signature: 'std(a, axis=None)', doc: 'Compute the standard deviation along the specified axis.' },
    { label: 'var', kind: 'Function', insert: 'var(${1:a})', isSnippet: true, signature: 'var(a, axis=None)', doc: 'Compute the variance along the specified axis.' },
    { label: 'sum', kind: 'Function', insert: 'sum(${1:a}, axis=${2:None})', isSnippet: true, signature: 'sum(a, axis=None)', doc: 'Sum of array elements over a given axis.' },
    { label: 'min', kind: 'Function', insert: 'min(${1:a})', isSnippet: true, doc: 'Return the minimum of an array or minimum along an axis.' },
    { label: 'max', kind: 'Function', insert: 'max(${1:a})', isSnippet: true, doc: 'Return the maximum of an array or maximum along an axis.' },
    { label: 'argmin', kind: 'Function', insert: 'argmin(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Returns the indices of the minimum values along an axis.' },
    { label: 'argmax', kind: 'Function', insert: 'argmax(${1:a}, axis=${2:None})', isSnippet: true, doc: 'Returns the indices of the maximum values along an axis.' },
    { label: 'where', kind: 'Function', insert: 'where(${1:condition}, ${2:x}, ${3:y})', isSnippet: true, signature: 'where(condition, [x, y])', doc: 'Return elements chosen from x or y depending on condition.' },
    { label: 'unique', kind: 'Function', insert: 'unique(${1:ar})', isSnippet: true, doc: 'Find the unique elements of an array.' },
    { label: 'sort', kind: 'Function', insert: 'sort(${1:a}, axis=${2:-1})', isSnippet: true, doc: 'Return a sorted copy of an array.' },
    { label: 'argsort', kind: 'Function', insert: 'argsort(${1:a}, axis=${2:-1})', isSnippet: true, doc: 'Returns the indices that would sort an array.' },
    { label: 'concatenate', kind: 'Function', insert: 'concatenate((${1:a1}, ${2:a2}), axis=${3:0})', isSnippet: true, doc: 'Join a sequence of arrays along an existing axis.' },
    { label: 'stack', kind: 'Function', insert: 'stack((${1:a1}, ${2:a2}), axis=${3:0})', isSnippet: true, doc: 'Join a sequence of arrays along a new axis.' },
    { label: 'vstack', kind: 'Function', insert: 'vstack((${1:a1}, ${2:a2}))', isSnippet: true, doc: 'Stack arrays in sequence vertically (row wise).' },
    { label: 'hstack', kind: 'Function', insert: 'hstack((${1:a1}, ${2:a2}))', isSnippet: true, doc: 'Stack arrays in sequence horizontally (column wise).' },
    { label: 'sqrt', kind: 'Function', insert: 'sqrt(${1:x})', isSnippet: true, doc: 'Return the non-negative square-root of an array, element-wise.' },
    { label: 'exp', kind: 'Function', insert: 'exp(${1:x})', isSnippet: true, doc: 'Calculate the exponential of all elements.' },
    { label: 'log', kind: 'Function', insert: 'log(${1:x})', isSnippet: true, doc: 'Natural logarithm, element-wise.' },
    { label: 'clip', kind: 'Function', insert: 'clip(${1:a}, ${2:a_min}, ${3:a_max})', isSnippet: true, doc: 'Clip (limit) the values in an array.' },
    { label: 'random', kind: 'Module', doc: 'NumPy random sampling submodule.' },
    { label: 'linalg', kind: 'Module', doc: 'NumPy linear algebra submodule.' },
    { label: 'pi', kind: 'Constant', doc: 'Mathematical constant pi.' },
    { label: 'inf', kind: 'Constant', doc: 'IEEE 754 floating point representation of positive infinity.' },
    { label: 'nan', kind: 'Constant', doc: 'IEEE 754 floating point representation of Not a Number.' }
  ],
  'numpy.random': [
    { label: 'seed', kind: 'Function', insert: 'seed(${1:42})', isSnippet: true, doc: 'Seed the legacy RandomState generator.' },
    { label: 'rand', kind: 'Function', insert: 'rand(${1:d0}, ${2:d1})', isSnippet: true, doc: 'Random values in a given shape from uniform [0, 1).' },
    { label: 'randn', kind: 'Function', insert: 'randn(${1:d0}, ${2:d1})', isSnippet: true, doc: 'Samples from standard normal distribution.' },
    { label: 'randint', kind: 'Function', insert: 'randint(${1:low}, ${2:high}, size=${3:None})', isSnippet: true, doc: 'Return random integers from low (inclusive) to high (exclusive).' },
    { label: 'choice', kind: 'Function', insert: 'choice(${1:a}, size=${2:None}, replace=${3:True})', isSnippet: true, doc: 'Generate a random sample from a given 1-D array.' },
    { label: 'shuffle', kind: 'Function', insert: 'shuffle(${1:x})', isSnippet: true, doc: 'Modify a sequence in-place by shuffling its contents.' },
    { label: 'normal', kind: 'Function', insert: 'normal(loc=${1:0.0}, scale=${2:1.0}, size=${3:None})', isSnippet: true, doc: 'Draw random samples from a normal (Gaussian) distribution.' },
    { label: 'uniform', kind: 'Function', insert: 'uniform(low=${1:0.0}, high=${2:1.0}, size=${3:None})', isSnippet: true, doc: 'Draw samples from a uniform distribution.' },
    { label: 'default_rng', kind: 'Function', insert: 'default_rng(seed=${1:42})', isSnippet: true, doc: 'Construct a new Generator with default BitGenerator (PCG64).' }
  ],
  'numpy.linalg': [
    { label: 'inv', kind: 'Function', insert: 'inv(${1:a})', isSnippet: true, doc: 'Compute the (multiplicative) inverse of a matrix.' },
    { label: 'det', kind: 'Function', insert: 'det(${1:a})', isSnippet: true, doc: 'Compute the determinant of an array.' },
    { label: 'norm', kind: 'Function', insert: 'norm(${1:x})', isSnippet: true, doc: 'Matrix or vector norm.' },
    { label: 'eig', kind: 'Function', insert: 'eig(${1:a})', isSnippet: true, doc: 'Compute eigenvalues and right eigenvectors of a square array.' },
    { label: 'svd', kind: 'Function', insert: 'svd(${1:a})', isSnippet: true, doc: 'Singular Value Decomposition.' },
    { label: 'solve', kind: 'Function', insert: 'solve(${1:a}, ${2:b})', isSnippet: true, doc: 'Solve a linear matrix equation ax = b.' }
  ],
  ndarray: [
    { label: 'shape', kind: 'Property', doc: 'Tuple of array dimensions.' },
    { label: 'ndim', kind: 'Property', doc: 'Number of array dimensions.' },
    { label: 'size', kind: 'Property', doc: 'Number of elements in the array.' },
    { label: 'dtype', kind: 'Property', doc: 'Data-type of the array elements.' },
    { label: 'T', kind: 'Property', doc: 'View of the transposed array.' },
    { label: 'reshape', kind: 'Method', insert: 'reshape(${1:newshape})', isSnippet: true, doc: 'Returns an array containing the same data with a new shape.' },
    { label: 'flatten', kind: 'Method', insert: 'flatten()', doc: 'Return a copy of the array collapsed into one dimension.' },
    { label: 'ravel', kind: 'Method', insert: 'ravel()', doc: 'Return a flattened array.' },
    { label: 'transpose', kind: 'Method', insert: 'transpose(${1:*axes})', isSnippet: true, doc: 'Returns a view of the array with axes transposed.' },
    { label: 'astype', kind: 'Method', insert: 'astype(${1:np.float32})', isSnippet: true, doc: 'Copy of the array, cast to a specified type.' },
    { label: 'copy', kind: 'Method', insert: 'copy()', doc: 'Return a copy of the array.' },
    { label: 'sum', kind: 'Method', insert: 'sum(axis=${1:None})', isSnippet: true, doc: 'Return the sum of the array elements along the given axis.' },
    { label: 'mean', kind: 'Method', insert: 'mean(axis=${1:None})', isSnippet: true, doc: 'Returns the average of the array elements along given axis.' },
    { label: 'std', kind: 'Method', insert: 'std(axis=${1:None})', isSnippet: true, doc: 'Returns the standard deviation of the array elements.' },
    { label: 'min', kind: 'Method', insert: 'min(axis=${1:None})', isSnippet: true, doc: 'Return the minimum along a given axis.' },
    { label: 'max', kind: 'Method', insert: 'max(axis=${1:None})', isSnippet: true, doc: 'Return the maximum along a given axis.' },
    { label: 'argmin', kind: 'Method', insert: 'argmin(axis=${1:None})', isSnippet: true, doc: 'Return indices of the minimum values along the given axis.' },
    { label: 'argmax', kind: 'Method', insert: 'argmax(axis=${1:None})', isSnippet: true, doc: 'Return indices of the maximum values along the given axis.' },
    { label: 'dot', kind: 'Method', insert: 'dot(${1:b})', isSnippet: true, doc: 'Dot product of two arrays.' },
    { label: 'tolist', kind: 'Method', insert: 'tolist()', doc: 'Return the array as a nested Python list.' },
    { label: 'squeeze', kind: 'Method', insert: 'squeeze()', doc: 'Remove axes of length one from array.' },
    { label: 'sort', kind: 'Method', insert: 'sort()', doc: 'Sort an array in-place.' },
    { label: 'argsort', kind: 'Method', insert: 'argsort()', doc: 'Returns the indices that would sort this array.' },
    { label: 'clip', kind: 'Method', insert: 'clip(${1:min}, ${2:max})', isSnippet: true, doc: 'Return an array whose values are limited to [min, max].' }
  ],
  pandas: [
    { label: 'DataFrame', kind: 'Class', insert: 'DataFrame(${1:data})', isSnippet: true, signature: 'DataFrame(data=None, index=None, columns=None, dtype=None)', doc: 'Two-dimensional, size-mutable, tabular data structure.' },
    { label: 'Series', kind: 'Class', insert: 'Series(${1:data})', isSnippet: true, signature: 'Series(data=None, index=None, dtype=None, name=None)', doc: 'One-dimensional ndarray with axis labels.' },
    { label: 'read_csv', kind: 'Function', insert: 'read_csv("${1:filename.csv}")', isSnippet: true, signature: 'read_csv(filepath_or_buffer, sep=",", header="infer", names=None)', doc: 'Read a comma-separated values (csv) file into DataFrame.' },
    { label: 'read_excel', kind: 'Function', insert: 'read_excel("${1:filename.xlsx}")', isSnippet: true, signature: 'read_excel(io, sheet_name=0)', doc: 'Read an Excel file into a pandas DataFrame.' },
    { label: 'read_json', kind: 'Function', insert: 'read_json("${1:filename.json}")', isSnippet: true, doc: 'Convert a JSON string to pandas object.' },
    { label: 'concat', kind: 'Function', insert: 'concat([${1:df1}, ${2:df2}], axis=${3:0})', isSnippet: true, signature: 'concat(objs, *, axis=0, ignore_index=False)', doc: 'Concatenate pandas objects along a particular axis.' },
    { label: 'merge', kind: 'Function', insert: 'merge(${1:left}, ${2:right}, on="${3:key}", how="${4:inner}")', isSnippet: true, signature: 'merge(left, right, how="inner", on=None)', doc: 'Merge DataFrame or named Series objects with a database-style join.' },
    { label: 'to_datetime', kind: 'Function', insert: 'to_datetime(${1:arg})', isSnippet: true, doc: 'Convert argument to datetime.' },
    { label: 'to_numeric', kind: 'Function', insert: 'to_numeric(${1:arg}, errors="coerce")', isSnippet: true, doc: 'Convert argument to a numeric type.' },
    { label: 'date_range', kind: 'Function', insert: 'date_range(start="${1:2026-01-01}", periods=${2:10}, freq="${3:D}")', isSnippet: true, doc: 'Return a fixed frequency DatetimeIndex.' },
    { label: 'isna', kind: 'Function', insert: 'isna(${1:obj})', isSnippet: true, doc: 'Detect missing values for an array-like object.' },
    { label: 'notna', kind: 'Function', insert: 'notna(${1:obj})', isSnippet: true, doc: 'Detect non-missing values for an array-like object.' },
    { label: 'get_dummies', kind: 'Function', insert: 'get_dummies(${1:data}, drop_first=True)', isSnippet: true, doc: 'Convert categorical variable into dummy/indicator variables.' },
    { label: 'pivot_table', kind: 'Function', insert: 'pivot_table(${1:data}, values="${2:val}", index="${3:idx}", columns="${4:col}")', isSnippet: true, doc: 'Create a spreadsheet-style pivot table as a DataFrame.' }
  ],
  DataFrame: [
    { label: 'head', kind: 'Method', insert: 'head(${1:5})', isSnippet: true, doc: 'Return the first n rows.' },
    { label: 'tail', kind: 'Method', insert: 'tail(${1:5})', isSnippet: true, doc: 'Return the last n rows.' },
    { label: 'describe', kind: 'Method', insert: 'describe()', doc: 'Generate descriptive statistics.' },
    { label: 'info', kind: 'Method', insert: 'info()', doc: 'Print a concise summary of a DataFrame.' },
    { label: 'shape', kind: 'Property', doc: 'Return a tuple representing the dimensionality of the DataFrame.' },
    { label: 'columns', kind: 'Property', doc: 'The column labels of the DataFrame.' },
    { label: 'index', kind: 'Property', doc: 'The index (row labels) of the DataFrame.' },
    { label: 'dtypes', kind: 'Property', doc: 'Return the dtypes in the DataFrame.' },
    { label: 'values', kind: 'Property', doc: 'Return a Numpy representation of the DataFrame.' },
    { label: 'iloc', kind: 'Property', insert: 'iloc[${1:row_idx}, ${2:col_idx}]', isSnippet: true, doc: 'Integer-location based indexing for selection by position.' },
    { label: 'loc', kind: 'Property', insert: 'loc[${1:row_label}, ${2:col_label}]', isSnippet: true, doc: 'Access a group of rows and columns by label(s) or boolean array.' },
    { label: 'drop', kind: 'Method', insert: 'drop(columns=[${1:"col_name"}])', isSnippet: true, doc: 'Drop specified labels from rows or columns.' },
    { label: 'dropna', kind: 'Method', insert: 'dropna(axis=${1:0})', isSnippet: true, doc: 'Remove missing values.' },
    { label: 'fillna', kind: 'Method', insert: 'fillna(${1:value})', isSnippet: true, doc: 'Fill NA/NaN values using the specified method.' },
    { label: 'isna', kind: 'Method', insert: 'isna()', doc: 'Detect missing values.' },
    { label: 'isnull', kind: 'Method', insert: 'isnull()', doc: 'Detect missing values (alias of isna).' },
    { label: 'notna', kind: 'Method', insert: 'notna()', doc: 'Detect existing (non-missing) values.' },
    { label: 'duplicated', kind: 'Method', insert: 'duplicated()', doc: 'Return boolean Series denoting duplicate rows.' },
    { label: 'drop_duplicates', kind: 'Method', insert: 'drop_duplicates()', doc: 'Return DataFrame with duplicate rows removed.' },
    { label: 'groupby', kind: 'Method', insert: 'groupby("${1:column}")', isSnippet: true, doc: 'Group DataFrame using a mapper or by columns.' },
    { label: 'merge', kind: 'Method', insert: 'merge(${1:right}, on="${2:key}", how="${3:inner}")', isSnippet: true, doc: 'Merge DataFrame with another DataFrame.' },
    { label: 'join', kind: 'Method', insert: 'join(${1:other}, how="${2:left}")', isSnippet: true, doc: 'Join columns of another DataFrame.' },
    { label: 'rename', kind: 'Method', insert: 'rename(columns={"${1:old}": "${2:new}"})', isSnippet: true, doc: 'Rename columns or index labels.' },
    { label: 'astype', kind: 'Method', insert: 'astype(${1:dtype})', isSnippet: true, doc: 'Cast a pandas object to a specified dtype.' },
    { label: 'sort_values', kind: 'Method', insert: 'sort_values(by="${1:column}", ascending=${2:True})', isSnippet: true, doc: 'Sort by the values along either axis.' },
    { label: 'reset_index', kind: 'Method', insert: 'reset_index(drop=${1:True})', isSnippet: true, doc: 'Reset the index of the DataFrame.' },
    { label: 'set_index', kind: 'Method', insert: 'set_index("${1:column}")', isSnippet: true, doc: 'Set the DataFrame index using existing columns.' },
    { label: 'apply', kind: 'Method', insert: 'apply(${1:lambda x: x})', isSnippet: true, doc: 'Apply a function along an axis of the DataFrame.' },
    { label: 'value_counts', kind: 'Method', insert: 'value_counts()', doc: 'Return a Series containing counts of unique rows.' },
    { label: 'corr', kind: 'Method', insert: 'corr(numeric_only=True)', doc: 'Compute pairwise correlation of columns.' },
    { label: 'to_numpy', kind: 'Method', insert: 'to_numpy()', doc: 'Convert the DataFrame to a NumPy array.' },
    { label: 'to_dict', kind: 'Method', insert: 'to_dict(orient="${1:records}")', isSnippet: true, doc: 'Convert the DataFrame to a dictionary.' },
    { label: 'to_csv', kind: 'Method', insert: 'to_csv("${1:output.csv}", index=False)', isSnippet: true, doc: 'Write object to a comma-separated values (csv) file.' },
    { label: 'iterrows', kind: 'Method', insert: 'iterrows()', doc: 'Iterate over DataFrame rows as (index, Series) pairs.' },
    { label: 'copy', kind: 'Method', insert: 'copy()', doc: 'Make a copy of this object indices and data.' }
  ],
  Series: [
    { label: 'head', kind: 'Method', insert: 'head(${1:5})', isSnippet: true, doc: 'Return the first n rows.' },
    { label: 'tail', kind: 'Method', insert: 'tail(${1:5})', isSnippet: true, doc: 'Return the last n rows.' },
    { label: 'value_counts', kind: 'Method', insert: 'value_counts()', doc: 'Return a Series containing counts of unique values.' },
    { label: 'unique', kind: 'Method', insert: 'unique()', doc: 'Return unique values of Series object.' },
    { label: 'nunique', kind: 'Method', insert: 'nunique()', doc: 'Return number of unique elements in the object.' },
    { label: 'map', kind: 'Method', insert: 'map(${1:arg})', isSnippet: true, doc: 'Map values of Series according to an input mapping or function.' },
    { label: 'apply', kind: 'Method', insert: 'apply(${1:func})', isSnippet: true, doc: 'Invoke function on values of Series.' },
    { label: 'fillna', kind: 'Method', insert: 'fillna(${1:value})', isSnippet: true, doc: 'Fill NA/NaN values.' },
    { label: 'dropna', kind: 'Method', insert: 'dropna()', doc: 'Return a new Series with missing values removed.' },
    { label: 'astype', kind: 'Method', insert: 'astype(${1:dtype})', isSnippet: true, doc: 'Cast Series to a specified dtype.' },
    { label: 'sort_values', kind: 'Method', insert: 'sort_values(ascending=${1:True})', isSnippet: true, doc: 'Sort by the values.' },
    { label: 'mean', kind: 'Method', insert: 'mean()', doc: 'Return the mean of the values.' },
    { label: 'median', kind: 'Method', insert: 'median()', doc: 'Return the median of the values.' },
    { label: 'sum', kind: 'Method', insert: 'sum()', doc: 'Return the sum of the values.' },
    { label: 'min', kind: 'Method', insert: 'min()', doc: 'Return the minimum of the values.' },
    { label: 'max', kind: 'Method', insert: 'max()', doc: 'Return the maximum of the values.' },
    { label: 'std', kind: 'Method', insert: 'std()', doc: 'Return sample standard deviation.' },
    { label: 'isin', kind: 'Method', insert: 'isin([${1:values}])', isSnippet: true, doc: 'Whether elements in Series are contained in values.' },
    { label: 'between', kind: 'Method', insert: 'between(${1:left}, ${2:right})', isSnippet: true, doc: 'Return boolean Series equivalent to left <= series <= right.' },
    { label: 'to_list', kind: 'Method', insert: 'to_list()', doc: 'Return a list of the values.' },
    { label: 'to_numpy', kind: 'Method', insert: 'to_numpy()', doc: 'A NumPy ndarray representing the values in this Series.' },
    { label: 'str', kind: 'Property', doc: 'Vectorized string functions for Series.' },
    { label: 'dt', kind: 'Property', doc: 'Accessor object for datetimelike properties of the Series values.' }
  ],
  'matplotlib.pyplot': [
    { label: 'plot', kind: 'Function', insert: 'plot(${1:x}, ${2:y}, label="${3:label}")', isSnippet: true, signature: 'plot(*args, scalex=True, scaley=True, data=None, **kwargs)', doc: 'Plot y versus x as lines and/or markers.' },
    { label: 'scatter', kind: 'Function', insert: 'scatter(${1:x}, ${2:y}, color="${3:blue}")', isSnippet: true, signature: 'scatter(x, y, s=None, c=None, marker=None, cmap=None)', doc: 'A scatter plot of y vs. x.' },
    { label: 'bar', kind: 'Function', insert: 'bar(${1:x}, ${2:height})', isSnippet: true, doc: 'Make a bar plot.' },
    { label: 'barh', kind: 'Function', insert: 'barh(${1:y}, ${2:width})', isSnippet: true, doc: 'Make a horizontal bar plot.' },
    { label: 'hist', kind: 'Function', insert: 'hist(${1:x}, bins=${2:10})', isSnippet: true, doc: 'Compute and plot a histogram.' },
    { label: 'boxplot', kind: 'Function', insert: 'boxplot(${1:x})', isSnippet: true, doc: 'Make a box and whisker plot.' },
    { label: 'imshow', kind: 'Function', insert: 'imshow(${1:X}, cmap="${2:viridis}")', isSnippet: true, doc: 'Display data as an image, i.e., on a 2D regular raster.' },
    { label: 'show', kind: 'Function', insert: 'show()', doc: 'Display all open figures.' },
    { label: 'title', kind: 'Function', insert: 'title("${1:Chart Title}")', isSnippet: true, doc: 'Set a title for the Axes.' },
    { label: 'xlabel', kind: 'Function', insert: 'xlabel("${1:X Axis}")', isSnippet: true, doc: 'Set the label for the x-axis.' },
    { label: 'ylabel', kind: 'Function', insert: 'ylabel("${1:Y Axis}")', isSnippet: true, doc: 'Set the label for the y-axis.' },
    { label: 'xlim', kind: 'Function', insert: 'xlim(${1:left}, ${2:right})', isSnippet: true, doc: 'Get or set the x limits of the current axes.' },
    { label: 'ylim', kind: 'Function', insert: 'ylim(${1:bottom}, ${2:top})', isSnippet: true, doc: 'Get or set the y limits of the current axes.' },
    { label: 'legend', kind: 'Function', insert: 'legend()', doc: 'Place a legend on the Axes.' },
    { label: 'grid', kind: 'Function', insert: 'grid(True)', doc: 'Configure the grid lines.' },
    { label: 'figure', kind: 'Function', insert: 'figure(figsize=(${1:10}, ${2:6}))', isSnippet: true, doc: 'Create a new figure or activate an existing figure.' },
    { label: 'subplot', kind: 'Function', insert: 'subplot(${1:nrows}, ${2:ncols}, ${3:index})', isSnippet: true, doc: 'Add an Axes to the current figure.' },
    { label: 'subplots', kind: 'Function', insert: 'subplots(${1:nrows}, ${2:ncols}, figsize=(${3:10}, ${4:6}))', isSnippet: true, doc: 'Create a figure and a set of subplots.' },
    { label: 'tight_layout', kind: 'Function', insert: 'tight_layout()', doc: 'Adjust padding between and around subplots.' },
    { label: 'savefig', kind: 'Function', insert: 'savefig("${1:figure.png}", dpi=300, bbox_inches="tight")', isSnippet: true, doc: 'Save the current figure.' },
    { label: 'clf', kind: 'Function', insert: 'clf()', doc: 'Clear the current figure.' },
    { label: 'close', kind: 'Function', insert: 'close()', doc: 'Close a figure window.' }
  ],
  Axes: [
    { label: 'plot', kind: 'Method', insert: 'plot(${1:x}, ${2:y}, label="${3:label}")', isSnippet: true, doc: 'Plot y versus x as lines and/or markers.' },
    { label: 'scatter', kind: 'Method', insert: 'scatter(${1:x}, ${2:y})', isSnippet: true, doc: 'A scatter plot of y vs. x.' },
    { label: 'bar', kind: 'Method', insert: 'bar(${1:x}, ${2:height})', isSnippet: true, doc: 'Make a bar plot.' },
    { label: 'hist', kind: 'Method', insert: 'hist(${1:x}, bins=${2:10})', isSnippet: true, doc: 'Plot a histogram.' },
    { label: 'boxplot', kind: 'Method', insert: 'boxplot(${1:x})', isSnippet: true, doc: 'Draw a box and whisker plot.' },
    { label: 'imshow', kind: 'Method', insert: 'imshow(${1:X}, cmap="${2:viridis}")', isSnippet: true, doc: 'Display data as an image.' },
    { label: 'set_title', kind: 'Method', insert: 'set_title("${1:Title}")', isSnippet: true, doc: 'Set a title for the Axes.' },
    { label: 'set_xlabel', kind: 'Method', insert: 'set_xlabel("${1:X Label}")', isSnippet: true, doc: 'Set the label for the x-axis.' },
    { label: 'set_ylabel', kind: 'Method', insert: 'set_ylabel("${1:Y Label}")', isSnippet: true, doc: 'Set the label for the y-axis.' },
    { label: 'set_xlim', kind: 'Method', insert: 'set_xlim(${1:left}, ${2:right})', isSnippet: true, doc: 'Set the x-axis view limits.' },
    { label: 'set_ylim', kind: 'Method', insert: 'set_ylim(${1:bottom}, ${2:top})', isSnippet: true, doc: 'Set the y-axis view limits.' },
    { label: 'legend', kind: 'Method', insert: 'legend()', doc: 'Place a legend on the Axes.' },
    { label: 'grid', kind: 'Method', insert: 'grid(True)', doc: 'Configure the grid lines.' },
    { label: 'tick_params', kind: 'Method', insert: 'tick_params(axis="${1:both}", labelsize=${2:10})', isSnippet: true, doc: 'Change the appearance of ticks, tick labels, and gridlines.' },
    { label: 'annotate', kind: 'Method', insert: 'annotate("${1:text}", xy=(${2:x}, ${3:y}))', isSnippet: true, doc: 'Annotate the point xy with text.' },
    { label: 'axhline', kind: 'Method', insert: 'axhline(y=${1:0}, linestyle="--")', isSnippet: true, doc: 'Add a horizontal line across the Axes.' },
    { label: 'axvline', kind: 'Method', insert: 'axvline(x=${1:0}, linestyle="--")', isSnippet: true, doc: 'Add a vertical line across the Axes.' }
  ],
  Figure: [
    { label: 'add_subplot', kind: 'Method', insert: 'add_subplot(${1:111})', isSnippet: true, doc: 'Add an Axes to the figure as part of a subplot arrangement.' },
    { label: 'suptitle', kind: 'Method', insert: 'suptitle("${1:Title}")', isSnippet: true, doc: 'Add a centered super title to the figure.' },
    { label: 'tight_layout', kind: 'Method', insert: 'tight_layout()', doc: 'Adjust the padding between and around subplots.' },
    { label: 'savefig', kind: 'Method', insert: 'savefig("${1:figure.png}", dpi=300)', isSnippet: true, doc: 'Save the current figure.' },
    { label: 'colorbar', kind: 'Method', insert: 'colorbar(${1:mappable})', isSnippet: true, doc: 'Add a colorbar to a plot.' },
    { label: 'show', kind: 'Method', insert: 'show()', doc: 'Display the figure.' }
  ],
  seaborn: [
    { label: 'heatmap', kind: 'Function', insert: 'heatmap(${1:data}, annot=True, cmap="${2:coolwarm}")', isSnippet: true, doc: 'Plot rectangular data as a color-encoded matrix.' },
    { label: 'scatterplot', kind: 'Function', insert: 'scatterplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a scatter plot with semantic groupings.' },
    { label: 'lineplot', kind: 'Function', insert: 'lineplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a line plot with semantic groupings.' },
    { label: 'barplot', kind: 'Function', insert: 'barplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Show point estimates and errors as rectangular bars.' },
    { label: 'histplot', kind: 'Function', insert: 'histplot(data=${1:df}, x="${2:x}", kde=True)', isSnippet: true, doc: 'Plot univariate or bivariate histograms.' },
    { label: 'boxplot', kind: 'Function', insert: 'boxplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a box plot.' },
    { label: 'violinplot', kind: 'Function', insert: 'violinplot(x="${1:x}", y="${2:y}", data=${3:df})', isSnippet: true, doc: 'Draw a combination of boxplot and kernel density estimate.' },
    { label: 'pairplot', kind: 'Function', insert: 'pairplot(${1:df}, hue="${2:target}")', isSnippet: true, doc: 'Plot pairwise relationships in a dataset.' },
    { label: 'countplot', kind: 'Function', insert: 'countplot(x="${1:col}", data=${2:df})', isSnippet: true, doc: 'Show counts of observations in each categorical bin.' },
    { label: 'set_theme', kind: 'Function', insert: 'set_theme(style="${1:whitegrid}")', isSnippet: true, doc: 'Set the aspect of the visual theme.' }
  ],
  'scipy.stats': [
    { label: 'ttest_ind', kind: 'Function', insert: 'ttest_ind(${1:a}, ${2:b})', isSnippet: true, doc: 'Calculate the T-test for the means of two independent samples.' },
    { label: 'ttest_rel', kind: 'Function', insert: 'ttest_rel(${1:a}, ${2:b})', isSnippet: true, doc: 'Calculate the T-test on TWO RELATED samples.' },
    { label: 'pearsonr', kind: 'Function', insert: 'pearsonr(${1:x}, ${2:y})', isSnippet: true, doc: 'Pearson correlation coefficient and p-value.' },
    { label: 'spearmanr', kind: 'Function', insert: 'spearmanr(${1:a}, ${2:b})', isSnippet: true, doc: 'Calculate a Spearman correlation coefficient.' },
    { label: 'chi2_contingency', kind: 'Function', insert: 'chi2_contingency(${1:observed})', isSnippet: true, doc: 'Chi-square test of independence of variables.' },
    { label: 'norm', kind: 'Class', doc: 'A normal continuous random variable.' },
    { label: 'shapiro', kind: 'Function', insert: 'shapiro(${1:x})', isSnippet: true, doc: 'Perform the Shapiro-Wilk test for normality.' },
    { label: 'zscore', kind: 'Function', insert: 'zscore(${1:a})', isSnippet: true, doc: 'Compute the z score of each value in the sample.' }
  ],
  'scipy.optimize': [
    { label: 'minimize', kind: 'Function', insert: 'minimize(${1:fun}, ${2:x0})', isSnippet: true, doc: 'Minimization of scalar function of one or more variables.' },
    { label: 'curve_fit', kind: 'Function', insert: 'curve_fit(${1:f}, ${2:xdata}, ${3:ydata})', isSnippet: true, doc: 'Use non-linear least squares to fit a function f to data.' },
    { label: 'root', kind: 'Function', insert: 'root(${1:fun}, ${2:x0})', isSnippet: true, doc: 'Find a root of a vector function.' },
    { label: 'linprog', kind: 'Function', insert: 'linprog(${1:c}, A_ub=${2:A}, b_ub=${3:b})', isSnippet: true, doc: 'Linear programming minimization.' }
  ],
  torch: [
    { label: 'tensor', kind: 'Function', insert: 'tensor(${1:data})', isSnippet: true, doc: 'Constructs a tensor with data.' },
    { label: 'zeros', kind: 'Function', insert: 'zeros(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with scalar value 0.' },
    { label: 'ones', kind: 'Function', insert: 'ones(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with scalar value 1.' },
    { label: 'randn', kind: 'Function', insert: 'randn(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with random numbers from standard normal.' },
    { label: 'rand', kind: 'Function', insert: 'rand(${1:size})', isSnippet: true, doc: 'Returns a tensor filled with random numbers on [0, 1).' },
    { label: 'arange', kind: 'Function', insert: 'arange(${1:start}, ${2:end})', isSnippet: true, doc: 'Returns a 1-D tensor with values from start to end.' },
    { label: 'matmul', kind: 'Function', insert: 'matmul(${1:input}, ${2:other})', isSnippet: true, doc: 'Matrix product of two tensors.' },
    { label: 'cat', kind: 'Function', insert: 'cat((${1:t1}, ${2:t2}), dim=${3:0})', isSnippet: true, doc: 'Concatenates the given sequence of tensors.' },
    { label: 'stack', kind: 'Function', insert: 'stack((${1:t1}, ${2:t2}), dim=${3:0})', isSnippet: true, doc: 'Concatenates a sequence of tensors along a new dimension.' },
    { label: 'no_grad', kind: 'Class', insert: 'no_grad()', doc: 'Context-manager that disabled gradient calculation.' },
    { label: 'save', kind: 'Function', insert: 'save(${1:obj}, "${2:model.pt}")', isSnippet: true, doc: 'Saves an object to a disk file.' },
    { label: 'load', kind: 'Function', insert: 'load("${1:model.pt}")', isSnippet: true, doc: 'Loads an object saved with torch.save() from a file.' },
    { label: 'nn', kind: 'Module', doc: 'Neural network layers, losses, and containers.' },
    { label: 'optim', kind: 'Module', doc: 'Optimization algorithms (Adam, SGD, etc.).' },
    { label: 'cuda', kind: 'Module', doc: 'CUDA utilities.' },
    { label: 'utils', kind: 'Module', doc: 'PyTorch utilities including data.DataLoader.' },
    { label: 'device', kind: 'Class', insert: 'device("cuda" if torch.cuda.is_available() else "cpu")', doc: 'Device representation for tensor allocations.' }
  ],
  'torch.cuda': [
    { label: 'is_available', kind: 'Function', insert: 'is_available()', doc: 'Returns a bool indicating if CUDA is currently available.' },
    { label: 'device_count', kind: 'Function', insert: 'device_count()', doc: 'Returns the number of GPUs available.' }
  ],
  'torch.nn': [
    { label: 'Module', kind: 'Class', insert: 'Module', doc: 'Base class for all neural network modules.' },
    { label: 'Linear', kind: 'Class', insert: 'Linear(${1:in_features}, ${2:out_features})', isSnippet: true, doc: 'Applies a linear transformation: y = xA^T + b.' },
    { label: 'Conv2d', kind: 'Class', insert: 'Conv2d(${1:in_channels}, ${2:out_channels}, kernel_size=${3:3})', isSnippet: true, doc: 'Applies a 2D convolution over an input signal.' },
    { label: 'MaxPool2d', kind: 'Class', insert: 'MaxPool2d(kernel_size=${1:2})', isSnippet: true, doc: 'Applies a 2D max pooling over an input signal.' },
    { label: 'BatchNorm1d', kind: 'Class', insert: 'BatchNorm1d(${1:num_features})', isSnippet: true, doc: 'Applies Batch Normalization over a 2D or 3D input.' },
    { label: 'BatchNorm2d', kind: 'Class', insert: 'BatchNorm2d(${1:num_features})', isSnippet: true, doc: 'Applies Batch Normalization over a 4D input.' },
    { label: 'LSTM', kind: 'Class', insert: 'LSTM(${1:input_size}, ${2:hidden_size}, batch_first=True)', isSnippet: true, doc: 'Applies a multi-layer long short-term memory (LSTM) RNN.' },
    { label: 'Embedding', kind: 'Class', insert: 'Embedding(${1:num_embeddings}, ${2:embedding_dim})', isSnippet: true, doc: 'A simple lookup table that stores embeddings.' },
    { label: 'ReLU', kind: 'Class', insert: 'ReLU()', doc: 'Applies the rectified linear unit function element-wise.' },
    { label: 'GELU', kind: 'Class', insert: 'GELU()', doc: 'Applies the Gaussian Error Linear Units function.' },
    { label: 'Sigmoid', kind: 'Class', insert: 'Sigmoid()', doc: 'Applies Sigmoid(x) = 1 / (1 + exp(-x)).' },
    { label: 'Tanh', kind: 'Class', insert: 'Tanh()', doc: 'Applies the Hyperbolic Tangent (Tanh) function.' },
    { label: 'Softmax', kind: 'Class', insert: 'Softmax(dim=${1:1})', isSnippet: true, doc: 'Applies Softmax function to an n-dimensional input Tensor.' },
    { label: 'CrossEntropyLoss', kind: 'Class', insert: 'CrossEntropyLoss()', doc: 'Computes cross entropy loss between input logits and target.' },
    { label: 'BCELoss', kind: 'Class', insert: 'BCELoss()', doc: 'Binary Cross Entropy between target and input probabilities.' },
    { label: 'MSELoss', kind: 'Class', insert: 'MSELoss()', doc: 'Measures the mean squared error.' },
    { label: 'Sequential', kind: 'Class', insert: 'Sequential(\n    ${1:nn.Linear(64, 32)},\n    ${2:nn.ReLU()}\n)', isSnippet: true, doc: 'A sequential container of modules.' },
    { label: 'Dropout', kind: 'Class', insert: 'Dropout(p=${1:0.5})', isSnippet: true, doc: 'Randomly zeroes elements with probability p.' },
    { label: 'Flatten', kind: 'Class', insert: 'Flatten()', doc: 'Flattens a contiguous range of dims into a tensor.' }
  ],
  'torch.optim': [
    { label: 'Adam', kind: 'Class', insert: 'Adam(${1:model.parameters()}, lr=${2:0.001})', isSnippet: true, doc: 'Implements Adam algorithm.' },
    { label: 'AdamW', kind: 'Class', insert: 'AdamW(${1:model.parameters()}, lr=${2:0.001}, weight_decay=${3:0.01})', isSnippet: true, doc: 'Implements AdamW algorithm.' },
    { label: 'SGD', kind: 'Class', insert: 'SGD(${1:model.parameters()}, lr=${2:0.01}, momentum=${3:0.9})', isSnippet: true, doc: 'Implements stochastic gradient descent.' },
    { label: 'RMSprop', kind: 'Class', insert: 'RMSprop(${1:model.parameters()}, lr=${2:0.01})', isSnippet: true, doc: 'Implements RMSprop algorithm.' }
  ],
  'torch.utils.data': [
    { label: 'Dataset', kind: 'Class', doc: 'An abstract class representing a Dataset.' },
    { label: 'TensorDataset', kind: 'Class', insert: 'TensorDataset(${1:X_tensor}, ${2:y_tensor})', isSnippet: true, doc: 'Dataset wrapping tensors.' },
    { label: 'DataLoader', kind: 'Class', insert: 'DataLoader(${1:dataset}, batch_size=${2:32}, shuffle=${3:True})', isSnippet: true, doc: 'Combines a dataset and a sampler, and provides an iterable.' }
  ],
  Tensor: [
    { label: 'shape', kind: 'Property', doc: 'Returns the size of the self tensor.' },
    { label: 'dtype', kind: 'Property', doc: 'Data type of the tensor.' },
    { label: 'device', kind: 'Property', doc: 'Device where this tensor is located.' },
    { label: 'ndim', kind: 'Property', doc: 'Number of dimensions.' },
    { label: 'size', kind: 'Method', insert: 'size(${1})', isSnippet: true, doc: 'Returns the size of the self tensor.' },
    { label: 'numel', kind: 'Method', insert: 'numel()', doc: 'Returns the total number of elements in the input tensor.' },
    { label: 'view', kind: 'Method', insert: 'view(${1:*shape})', isSnippet: true, doc: 'Returns a new tensor with the same data but a different shape.' },
    { label: 'reshape', kind: 'Method', insert: 'reshape(${1:*shape})', isSnippet: true, doc: 'Returns a tensor with the same data and number of elements.' },
    { label: 'squeeze', kind: 'Method', insert: 'squeeze()', doc: 'Returns a tensor with all dimensions of size 1 removed.' },
    { label: 'unsqueeze', kind: 'Method', insert: 'unsqueeze(${1:dim})', isSnippet: true, doc: 'Returns a new tensor with a dimension of size one inserted.' },
    { label: 'permute', kind: 'Method', insert: 'permute(${1:*dims})', isSnippet: true, doc: 'Returns a view of the original tensor with its dimensions permuted.' },
    { label: 'to', kind: 'Method', insert: 'to(${1:device})', isSnippet: true, doc: 'Performs Tensor dtype and/or device conversion.' },
    { label: 'cpu', kind: 'Method', insert: 'cpu()', doc: 'Returns a copy of this object in CPU memory.' },
    { label: 'cuda', kind: 'Method', insert: 'cuda()', doc: 'Returns a copy of this object in CUDA memory.' },
    { label: 'detach', kind: 'Method', insert: 'detach()', doc: 'Returns a new Tensor, detached from the current graph.' },
    { label: 'numpy', kind: 'Method', insert: 'numpy()', doc: 'Returns self tensor as a NumPy ndarray.' },
    { label: 'item', kind: 'Method', insert: 'item()', doc: 'Returns the value of this tensor as a standard Python number.' },
    { label: 'tolist', kind: 'Method', insert: 'tolist()', doc: 'Returns the tensor as a (nested) list.' },
    { label: 'backward', kind: 'Method', insert: 'backward()', doc: 'Computes the gradient of current tensor wrt graph leaves.' },
    { label: 'clone', kind: 'Method', insert: 'clone()', doc: 'Returns a copy of input.' },
    { label: 'mean', kind: 'Method', insert: 'mean()', doc: 'Returns the mean value of all elements.' },
    { label: 'sum', kind: 'Method', insert: 'sum()', doc: 'Returns the sum of all elements.' },
    { label: 'argmax', kind: 'Method', insert: 'argmax(dim=${1:-1})', isSnippet: true, doc: 'Returns the indices of the maximum values along a dimension.' }
  ],
  'nn.Module': [
    { label: 'forward', kind: 'Method', insert: 'forward(${1:x})', isSnippet: true, doc: 'Define the computation performed at every call.' },
    { label: 'parameters', kind: 'Method', insert: 'parameters()', doc: 'Return an iterator over module parameters.' },
    { label: 'named_parameters', kind: 'Method', insert: 'named_parameters()', doc: 'Return an iterator over module parameters, yielding name and param.' },
    { label: 'state_dict', kind: 'Method', insert: 'state_dict()', doc: 'Return a dictionary containing references to the whole state of the module.' },
    { label: 'load_state_dict', kind: 'Method', insert: 'load_state_dict(${1:state_dict})', isSnippet: true, doc: 'Copy parameters and buffers from state_dict into this module.' },
    { label: 'train', kind: 'Method', insert: 'train()', doc: 'Set the module in training mode.' },
    { label: 'eval', kind: 'Method', insert: 'eval()', doc: 'Set the module in evaluation mode.' },
    { label: 'to', kind: 'Method', insert: 'to(${1:device})', isSnippet: true, doc: 'Move and/or cast the parameters and buffers.' },
    { label: 'zero_grad', kind: 'Method', insert: 'zero_grad()', doc: 'Reset gradients of all model parameters.' }
  ],
  tensorflow: [
    { label: 'keras', kind: 'Module', doc: 'Keras high-level API.' },
    { label: 'constant', kind: 'Function', insert: 'constant(${1:value})', isSnippet: true, doc: 'Creates a constant tensor.' },
    { label: 'Variable', kind: 'Class', insert: 'Variable(${1:initial_value})', isSnippet: true, doc: 'A mutable TensorFlow variable.' },
    { label: 'GradientTape', kind: 'Class', insert: 'GradientTape()', doc: 'Record operations for automatic differentiation.' }
  ],
  'tensorflow.keras': [
    { label: 'Sequential', kind: 'Class', insert: 'Sequential([\n    ${1}\n])', isSnippet: true, doc: 'Groups a linear stack of layers into a tf.keras.Model.' },
    { label: 'layers', kind: 'Module', doc: 'Keras layers API.' },
    { label: 'models', kind: 'Module', doc: 'Keras models API.' },
    { label: 'optimizers', kind: 'Module', doc: 'Keras optimizers API.' },
    { label: 'losses', kind: 'Module', doc: 'Keras built-in loss functions.' }
  ],
  cv2: [
    { label: 'imread', kind: 'Function', insert: 'imread("${1:image.png}")', isSnippet: true, doc: 'Loads an image from a file.' },
    { label: 'imwrite', kind: 'Function', insert: 'imwrite("${1:out.png}", ${2:img})', isSnippet: true, doc: 'Saves an image to a specified file.' },
    { label: 'cvtColor', kind: 'Function', insert: 'cvtColor(${1:src}, cv2.${2:COLOR_BGR2RGB})', isSnippet: true, doc: 'Converts an image from one color space to another.' },
    { label: 'resize', kind: 'Function', insert: 'resize(${1:src}, (${2:width}, ${3:height}))', isSnippet: true, doc: 'Resizes an image.' },
    { label: 'GaussianBlur', kind: 'Function', insert: 'GaussianBlur(${1:src}, (${2:5}, ${2:5}), ${3:0})', isSnippet: true, doc: 'Blurs an image using a Gaussian filter.' },
    { label: 'Canny', kind: 'Function', insert: 'Canny(${1:img}, ${2:100}, ${3:200})', isSnippet: true, doc: 'Finds edges in an image using the Canny algorithm.' }
  ],
  math: [
    { label: 'sqrt', kind: 'Function', insert: 'sqrt(${1:x})', isSnippet: true, signature: 'sqrt(x)', doc: 'Return the square root of x.' },
    { label: 'pow', kind: 'Function', insert: 'pow(${1:x}, ${2:y})', isSnippet: true, signature: 'pow(x, y)', doc: 'Return x raised to the power y.' },
    { label: 'floor', kind: 'Function', insert: 'floor(${1:x})', isSnippet: true, doc: 'Return the floor of x as an Integral.' },
    { label: 'ceil', kind: 'Function', insert: 'ceil(${1:x})', isSnippet: true, doc: 'Return the ceiling of x as an Integral.' },
    { label: 'fabs', kind: 'Function', insert: 'fabs(${1:x})', isSnippet: true, doc: 'Return the absolute value of the float x.' },
    { label: 'factorial', kind: 'Function', insert: 'factorial(${1:n})', isSnippet: true, doc: 'Find n!.' },
    { label: 'comb', kind: 'Function', insert: 'comb(${1:n}, ${2:k})', isSnippet: true, doc: 'Number of ways to choose k items from n items without repetition.' },
    { label: 'perm', kind: 'Function', insert: 'perm(${1:n}, ${2:k})', isSnippet: true, doc: 'Number of ways to choose k items from n items with order.' },
    { label: 'gcd', kind: 'Function', insert: 'gcd(${1:a}, ${2:b})', isSnippet: true, signature: 'gcd(*integers)', doc: 'Greatest Common Divisor.' },
    { label: 'lcm', kind: 'Function', insert: 'lcm(${1:a}, ${2:b})', isSnippet: true, signature: 'lcm(*integers)', doc: 'Least Common Multiple.' },
    { label: 'isqrt', kind: 'Function', insert: 'isqrt(${1:n})', isSnippet: true, doc: 'Return the integer part of the square root of n.' },
    { label: 'log', kind: 'Function', insert: 'log(${1:x})', isSnippet: true, signature: 'log(x[, base])', doc: 'Return the logarithm of x to the given base (default e).' },
    { label: 'log2', kind: 'Function', insert: 'log2(${1:x})', isSnippet: true, doc: 'Return the base-2 logarithm of x.' },
    { label: 'log10', kind: 'Function', insert: 'log10(${1:x})', isSnippet: true, doc: 'Return the base-10 logarithm of x.' },
    { label: 'exp', kind: 'Function', insert: 'exp(${1:x})', isSnippet: true, doc: 'Return e raised to the power x.' },
    { label: 'sin', kind: 'Function', insert: 'sin(${1:x})', isSnippet: true, doc: 'Return the sine of x (measured in radians).' },
    { label: 'cos', kind: 'Function', insert: 'cos(${1:x})', isSnippet: true, doc: 'Return the cosine of x (measured in radians).' },
    { label: 'tan', kind: 'Function', insert: 'tan(${1:x})', isSnippet: true, doc: 'Return the tangent of x (measured in radians).' },
    { label: 'radians', kind: 'Function', insert: 'radians(${1:x})', isSnippet: true, doc: 'Convert angle x from degrees to radians.' },
    { label: 'degrees', kind: 'Function', insert: 'degrees(${1:x})', isSnippet: true, doc: 'Convert angle x from radians to degrees.' },
    { label: 'pi', kind: 'Constant', doc: 'The mathematical constant pi = 3.141592653589793.' },
    { label: 'e', kind: 'Constant', doc: 'The mathematical constant e = 2.718281828459045.' },
    { label: 'inf', kind: 'Constant', doc: 'A floating-point positive infinity.' }
  ],
  os: [
    { label: 'path', kind: 'Module', doc: 'Common pathname manipulations.' },
    { label: 'listdir', kind: 'Function', insert: 'listdir(${1:"."})', isSnippet: true, doc: 'Return a list containing the names of the entries in the directory.' },
    { label: 'mkdir', kind: 'Function', insert: 'mkdir(${1:path})', isSnippet: true, doc: 'Create a directory named path.' },
    { label: 'makedirs', kind: 'Function', insert: 'makedirs(${1:path}, exist_ok=True)', isSnippet: true, doc: 'Recursive directory creation function.' },
    { label: 'remove', kind: 'Function', insert: 'remove(${1:path})', isSnippet: true, doc: 'Remove (delete) the file path.' },
    { label: 'rename', kind: 'Function', insert: 'rename(${1:src}, ${2:dst})', isSnippet: true, doc: 'Rename the file or directory src to dst.' },
    { label: 'getcwd', kind: 'Function', insert: 'getcwd()', doc: 'Return a string representing the current working directory.' },
    { label: 'walk', kind: 'Function', insert: 'walk(${1:"."})', isSnippet: true, doc: 'Generate file names in a directory tree.' },
    { label: 'environ', kind: 'Variable', doc: 'A mapping object representing the string environment.' },
    { label: 'environ.get', kind: 'Function', insert: 'environ.get("${1:VAR_NAME}", "${2:default}")', isSnippet: true, doc: 'Get environment variable.' }
  ],
  'os.path': [
    { label: 'join', kind: 'Function', insert: 'join(${1:path1}, ${2:path2})', isSnippet: true, doc: 'Join two or more pathname components intelligently.' },
    { label: 'exists', kind: 'Function', insert: 'exists(${1:path})', isSnippet: true, doc: 'Test whether a path exists.' },
    { label: 'isfile', kind: 'Function', insert: 'isfile(${1:path})', isSnippet: true, doc: 'Return True if path is an existing regular file.' },
    { label: 'isdir', kind: 'Function', insert: 'isdir(${1:path})', isSnippet: true, doc: 'Return True if path is an existing directory.' },
    { label: 'basename', kind: 'Function', insert: 'basename(${1:path})', isSnippet: true, doc: 'Return the base name of pathname path.' },
    { label: 'dirname', kind: 'Function', insert: 'dirname(${1:path})', isSnippet: true, doc: 'Return the directory name of pathname path.' },
    { label: 'splitext', kind: 'Function', insert: 'splitext(${1:path})', isSnippet: true, doc: 'Split the pathname path into a pair (root, ext).' },
    { label: 'abspath', kind: 'Function', insert: 'abspath(${1:path})', isSnippet: true, doc: 'Return a normalized absolutized version of pathname.' }
  ],
  sys: [
    { label: 'argv', kind: 'Variable', doc: 'The list of command line arguments passed to a Python script.' },
    { label: 'stdin', kind: 'Variable', doc: 'Standard input file object.' },
    { label: 'stdout', kind: 'Variable', doc: 'Standard output file object.' },
    { label: 'stderr', kind: 'Variable', doc: 'Standard error file object.' },
    { label: 'stdin.read', kind: 'Function', insert: 'stdin.read()', doc: 'Read all input from standard input.' },
    { label: 'stdin.readline', kind: 'Function', insert: 'stdin.readline()', doc: 'Read one line from standard input.' },
    { label: 'exit', kind: 'Function', insert: 'exit(${1:0})', isSnippet: true, doc: 'Exit the interpreter by raising SystemExit(status).' },
    { label: 'setrecursionlimit', kind: 'Function', insert: 'setrecursionlimit(${1:10000})', isSnippet: true, doc: 'Set the maximum depth of the Python interpreter stack.' },
    { label: 'maxsize', kind: 'Constant', doc: 'Largest positive integer supported by the platform Py_ssize_t.' }
  ],
  json: [
    { label: 'loads', kind: 'Function', insert: 'loads(${1:s})', isSnippet: true, signature: 'loads(s, **kw)', doc: 'Deserialize s (a str, bytes or bytearray instance containing JSON) to a Python object.' },
    { label: 'dumps', kind: 'Function', insert: 'dumps(${1:obj}, indent=${2:2})', isSnippet: true, signature: 'dumps(obj, *, indent=None, sort_keys=False)', doc: 'Serialize obj to a JSON formatted str.' },
    { label: 'load', kind: 'Function', insert: 'load(${1:fp})', isSnippet: true, signature: 'load(fp, **kw)', doc: 'Deserialize fp (a .read()-supporting file-like object) to a Python object.' },
    { label: 'dump', kind: 'Function', insert: 'dump(${1:obj}, ${2:fp}, indent=${3:2})', isSnippet: true, signature: 'dump(obj, fp, *, indent=None)', doc: 'Serialize obj as a JSON formatted stream to fp.' }
  ],
  re: [
    { label: 'match', kind: 'Function', insert: 'match(r"${1:pattern}", ${2:string})', isSnippet: true, signature: 'match(pattern, string, flags=0)', doc: 'Try to apply the pattern at the start of the string.' },
    { label: 'search', kind: 'Function', insert: 'search(r"${1:pattern}", ${2:string})', isSnippet: true, signature: 'search(pattern, string, flags=0)', doc: 'Scan through string looking for a match to the pattern.' },
    { label: 'findall', kind: 'Function', insert: 'findall(r"${1:pattern}", ${2:string})', isSnippet: true, signature: 'findall(pattern, string, flags=0)', doc: 'Return a list of all non-overlapping matches in the string.' },
    { label: 'finditer', kind: 'Function', insert: 'finditer(r"${1:pattern}", ${2:string})', isSnippet: true, doc: 'Return an iterator yielding match objects.' },
    { label: 'sub', kind: 'Function', insert: 'sub(r"${1:pattern}", "${2:repl}", ${3:string})', isSnippet: true, signature: 'sub(pattern, repl, string, count=0, flags=0)', doc: 'Replace occurrences of pattern in string with repl.' },
    { label: 'split', kind: 'Function', insert: 'split(r"${1:pattern}", ${2:string})', isSnippet: true, doc: 'Split string by the occurrences of pattern.' },
    { label: 'compile', kind: 'Function', insert: 'compile(r"${1:pattern}")', isSnippet: true, doc: 'Compile a regular expression pattern into a Pattern object.' },
    { label: 'IGNORECASE', kind: 'Constant', doc: 'Perform case-insensitive matching (re.I).' },
    { label: 'MULTILINE', kind: 'Constant', doc: 'Multiline matching mode (re.M).' }
  ],
  Pattern: [
    { label: 'match', kind: 'Method', insert: 'match(${1:string})', isSnippet: true, doc: 'Match pattern at the start of string.' },
    { label: 'fullmatch', kind: 'Method', insert: 'fullmatch(${1:string})', isSnippet: true, doc: 'Match pattern against the whole string.' },
    { label: 'search', kind: 'Method', insert: 'search(${1:string})', isSnippet: true, doc: 'Scan through string looking for a match.' },
    { label: 'findall', kind: 'Method', insert: 'findall(${1:string})', isSnippet: true, doc: 'Return all non-overlapping matches.' },
    { label: 'finditer', kind: 'Method', insert: 'finditer(${1:string})', isSnippet: true, doc: 'Return iterator of match objects.' },
    { label: 'split', kind: 'Method', insert: 'split(${1:string})', isSnippet: true, doc: 'Split string by pattern.' },
    { label: 'sub', kind: 'Method', insert: 'sub("${1:repl}", ${2:string})', isSnippet: true, doc: 'Substitute matches.' }
  ],
  random: [
    { label: 'randint', kind: 'Function', insert: 'randint(${1:a}, ${2:b})', isSnippet: true, signature: 'randint(a, b)', doc: 'Return random integer in range [a, b], including both end points.' },
    { label: 'randrange', kind: 'Function', insert: 'randrange(${1:start}, ${2:stop})', isSnippet: true, doc: 'Choose a random item from range(start, stop[, step]).' },
    { label: 'random', kind: 'Function', insert: 'random()', doc: 'Return random float in [0.0, 1.0).' },
    { label: 'uniform', kind: 'Function', insert: 'uniform(${1:a}, ${2:b})', isSnippet: true, doc: 'Get a random number in the range [a, b).' },
    { label: 'choice', kind: 'Function', insert: 'choice(${1:seq})', isSnippet: true, doc: 'Choose a random element from a non-empty sequence.' },
    { label: 'choices', kind: 'Function', insert: 'choices(${1:population}, k=${2:1})', isSnippet: true, doc: 'Return a k sized list of population elements chosen with replacement.' },
    { label: 'sample', kind: 'Function', insert: 'sample(${1:population}, ${2:k})', isSnippet: true, doc: 'Chooses k unique random elements from a population sequence.' },
    { label: 'shuffle', kind: 'Function', insert: 'shuffle(${1:x})', isSnippet: true, doc: 'Shuffle list x in place.' },
    { label: 'seed', kind: 'Function', insert: 'seed(${1:42})', isSnippet: true, doc: 'Initialize internal state of the random number generator.' }
  ],
  datetime: [
    { label: 'datetime', kind: 'Class', doc: 'A combination of a date and a time.' },
    { label: 'date', kind: 'Class', doc: 'An idealized naive date (year, month, day).' },
    { label: 'time', kind: 'Class', doc: 'An idealized time, independent of any particular day.' },
    { label: 'timedelta', kind: 'Class', insert: 'timedelta(days=${1:1})', isSnippet: true, doc: 'A duration expressing the difference between two dates/times.' },
    { label: 'timezone', kind: 'Class', doc: 'Fixed offset from UTC.' }
  ],
  collections: [
    { label: 'Counter', kind: 'Class', insert: 'Counter(${1:iterable})', isSnippet: true, doc: 'Dict subclass for counting hashable objects.' },
    { label: 'defaultdict', kind: 'Class', insert: 'defaultdict(${1:list})', isSnippet: true, doc: 'Dict subclass that calls a factory function to supply missing values.' },
    { label: 'deque', kind: 'Class', insert: 'deque(${1:iterable})', isSnippet: true, doc: 'Double-ended queue with O(1) appends and pops from either end.' },
    { label: 'OrderedDict', kind: 'Class', insert: 'OrderedDict()', doc: 'Dictionary that remembers the order entries were added.' },
    { label: 'namedtuple', kind: 'Function', insert: 'namedtuple("${1:Point}", ["${2:x}", "${3:y}"])', isSnippet: true, doc: 'Returns a new subclass of tuple with named fields.' },
    { label: 'ChainMap', kind: 'Class', insert: 'ChainMap(${1:*maps})', isSnippet: true, doc: 'Groups multiple dicts into a single updatable view.' }
  ],
  itertools: [
    { label: 'permutations', kind: 'Function', insert: 'permutations(${1:iterable}, ${2:r})', isSnippet: true, doc: 'Return successive r length permutations of elements.' },
    { label: 'combinations', kind: 'Function', insert: 'combinations(${1:iterable}, ${2:r})', isSnippet: true, doc: 'Return r length subsequences of elements.' },
    { label: 'combinations_with_replacement', kind: 'Function', insert: 'combinations_with_replacement(${1:iterable}, ${2:r})', isSnippet: true, doc: 'Return r length subsequences allowing individual elements to be repeated.' },
    { label: 'product', kind: 'Function', insert: 'product(${1:*iterables})', isSnippet: true, doc: 'Cartesian product of input iterables.' },
    { label: 'accumulate', kind: 'Function', insert: 'accumulate(${1:iterable})', isSnippet: true, doc: 'Make an iterator that returns accumulated sums or binary function results.' },
    { label: 'chain', kind: 'Function', insert: 'chain(${1:*iterables})', isSnippet: true, doc: 'Make an iterator that returns elements from the first iterable until exhausted, then next.' },
    { label: 'groupby', kind: 'Function', insert: 'groupby(${1:iterable}, key=${2:None})', isSnippet: true, doc: 'Make an iterator that returns consecutive keys and groups.' },
    { label: 'islice', kind: 'Function', insert: 'islice(${1:iterable}, ${2:stop})', isSnippet: true, doc: 'Make an iterator that returns selected elements from the iterable.' },
    { label: 'cycle', kind: 'Function', insert: 'cycle(${1:iterable})', isSnippet: true, doc: 'Make an iterator returning elements from the iterable indefinitely.' },
    { label: 'repeat', kind: 'Function', insert: 'repeat(${1:object}, ${2:times})', isSnippet: true, doc: 'Make an iterator that returns object over and over again.' }
  ],
  functools: [
    { label: 'lru_cache', kind: 'Function', insert: 'lru_cache(maxsize=${1:None})', isSnippet: true, doc: 'Decorator to wrap a function with a memoizing callable.' },
    { label: 'cache', kind: 'Function', insert: 'cache', doc: 'Simple lightweight unbounded function cache (memoize).' },
    { label: 'reduce', kind: 'Function', insert: 'reduce(${1:function}, ${2:sequence})', isSnippet: true, doc: 'Apply a function of two arguments cumulatively to the items of an iterable.' },
    { label: 'partial', kind: 'Function', insert: 'partial(${1:func}, ${2:*args})', isSnippet: true, doc: 'Return a new partial object with frozen arguments.' },
    { label: 'cmp_to_key', kind: 'Function', insert: 'cmp_to_key(${1:mycmp})', isSnippet: true, doc: 'Convert an old-style comparison function to a key function.' },
    { label: 'wraps', kind: 'Function', insert: 'wraps(${1:wrapped})', isSnippet: true, doc: 'Decorator factory to update wrapper function metadata.' }
  ],
  heapq: [
    { label: 'heappush', kind: 'Function', insert: 'heappush(${1:heap}, ${2:item})', isSnippet: true, signature: 'heappush(heap, item)', doc: 'Push the value item onto the heap, maintaining the heap invariant.' },
    { label: 'heappop', kind: 'Function', insert: 'heappop(${1:heap})', isSnippet: true, signature: 'heappop(heap)', doc: 'Pop and return the smallest item from the heap.' },
    { label: 'heapify', kind: 'Function', insert: 'heapify(${1:x})', isSnippet: true, signature: 'heapify(x)', doc: 'Transform list x into a heap, in-place, in O(len(x)) time.' },
    { label: 'heappushpop', kind: 'Function', insert: 'heappushpop(${1:heap}, ${2:item})', isSnippet: true, doc: 'Push item on the heap, then pop and return the smallest item.' },
    { label: 'nlargest', kind: 'Function', insert: 'nlargest(${1:n}, ${2:iterable})', isSnippet: true, doc: 'Return a list with the n largest elements.' },
    { label: 'nsmallest', kind: 'Function', insert: 'nsmallest(${1:n}, ${2:iterable})', isSnippet: true, doc: 'Return a list with the n smallest elements.' }
  ],
  bisect: [
    { label: 'bisect_left', kind: 'Function', insert: 'bisect_left(${1:a}, ${2:x})', isSnippet: true, signature: 'bisect_left(a, x, lo=0, hi=len(a))', doc: 'Locate the insertion point for x in a to maintain sorted order (leftmost).' },
    { label: 'bisect_right', kind: 'Function', insert: 'bisect_right(${1:a}, ${2:x})', isSnippet: true, signature: 'bisect_right(a, x, lo=0, hi=len(a))', doc: 'Locate the insertion point for x in a to maintain sorted order (rightmost).' },
    { label: 'insort_left', kind: 'Function', insert: 'insort_left(${1:a}, ${2:x})', isSnippet: true, doc: 'Insert x in a in sorted order.' },
    { label: 'insort_right', kind: 'Function', insert: 'insort_right(${1:a}, ${2:x})', isSnippet: true, doc: 'Insert x in a in sorted order.' }
  ],
  pathlib: [
    { label: 'Path', kind: 'Class', insert: 'Path("${1:.}")', isSnippet: true, doc: 'PurePath subclass that can make system calls.' },
    { label: 'PurePath', kind: 'Class', doc: 'Base class for manipulating paths without I/O.' }
  ],
  Path: [
    { label: 'exists', kind: 'Method', insert: 'exists()', doc: 'Whether this path exists.' },
    { label: 'is_file', kind: 'Method', insert: 'is_file()', doc: 'Whether this path is a regular file.' },
    { label: 'is_dir', kind: 'Method', insert: 'is_dir()', doc: 'Whether this path is a directory.' },
    { label: 'mkdir', kind: 'Method', insert: 'mkdir(parents=True, exist_ok=True)', doc: 'Create a new directory at this given path.' },
    { label: 'read_text', kind: 'Method', insert: 'read_text(encoding="utf-8")', doc: 'Open the file in text mode, read it, and close the file.' },
    { label: 'write_text', kind: 'Method', insert: 'write_text(${1:data}, encoding="utf-8")', isSnippet: true, doc: 'Open the file in text mode, write to it, and close the file.' },
    { label: 'glob', kind: 'Method', insert: 'glob("${1:*}")', isSnippet: true, doc: 'Iterate over this subtree and yield all existing files matching pattern.' },
    { label: 'rglob', kind: 'Method', insert: 'rglob("${1:*}")', isSnippet: true, doc: 'Recursively yield all existing files matching pattern.' },
    { label: 'iterdir', kind: 'Method', insert: 'iterdir()', doc: 'Yield path objects of the directory contents.' },
    { label: 'resolve', kind: 'Method', insert: 'resolve()', doc: 'Make the path absolute, resolving any symlinks.' },
    { label: 'parent', kind: 'Property', doc: 'The logical parent of the path.' },
    { label: 'name', kind: 'Property', doc: 'The final path component, if any.' },
    { label: 'stem', kind: 'Property', doc: 'The final path component, minus its last suffix.' },
    { label: 'suffix', kind: 'Property', doc: 'The final component last suffix, if any.' }
  ],
  csv: [
    { label: 'reader', kind: 'Function', insert: 'reader(${1:csvfile})', isSnippet: true, doc: 'Return a reader object which will iterate over lines in csvfile.' },
    { label: 'writer', kind: 'Function', insert: 'writer(${1:csvfile})', isSnippet: true, doc: 'Return a writer object responsible for converting user data into delimited strings.' },
    { label: 'DictReader', kind: 'Class', insert: 'DictReader(${1:csvfile})', isSnippet: true, doc: 'Create an object that operates like a regular reader but maps rows to dicts.' },
    { label: 'DictWriter', kind: 'Class', insert: 'DictWriter(${1:csvfile}, fieldnames=${2:fieldnames})', isSnippet: true, doc: 'Create an object that maps dictionaries onto output rows.' }
  ],
  time: [
    { label: 'time', kind: 'Function', insert: 'time()', doc: 'Return the time in seconds since the epoch as a floating point number.' },
    { label: 'sleep', kind: 'Function', insert: 'sleep(${1:1})', isSnippet: true, doc: 'Delay execution for a given number of seconds.' },
    { label: 'perf_counter', kind: 'Function', insert: 'perf_counter()', doc: 'Return the value of a performance counter with the highest available resolution.' },
    { label: 'strftime', kind: 'Function', insert: 'strftime("${1:%Y-%m-%d %H:%M:%S}")', isSnippet: true, doc: 'Convert a tuple or struct_time to a string.' }
  ],
  sqlite3: [
    { label: 'connect', kind: 'Function', insert: 'connect("${1:database.db}")', isSnippet: true, signature: 'connect(database, timeout=5.0)', doc: 'Opens a connection to the SQLite database file.' },
    { label: 'Row', kind: 'Class', doc: 'Provides highly optimized row factory for Cursor.' }
  ],
  Connection: [
    { label: 'cursor', kind: 'Method', insert: 'cursor()', doc: 'Return a Cursor for the connection.' },
    { label: 'commit', kind: 'Method', insert: 'commit()', doc: 'Commit any pending transaction to the database.' },
    { label: 'rollback', kind: 'Method', insert: 'rollback()', doc: 'Roll back to the start of any pending transaction.' },
    { label: 'close', kind: 'Method', insert: 'close()', doc: 'Close the database connection.' },
    { label: 'execute', kind: 'Method', insert: 'execute("${1:SELECT * FROM table}")', isSnippet: true, doc: 'Execute a SQL statement directly.' }
  ],
  Cursor: [
    { label: 'execute', kind: 'Method', insert: 'execute("${1:SELECT * FROM table}", (${2:}))', isSnippet: true, doc: 'Execute a SQL statement.' },
    { label: 'executemany', kind: 'Method', insert: 'executemany("${1:INSERT INTO table VALUES (?, ?)}", ${2:seq})', isSnippet: true, doc: 'Prepare and execute a SQL query against all parameter sequences.' },
    { label: 'fetchone', kind: 'Method', insert: 'fetchone()', doc: 'Fetch the next row of a query result set.' },
    { label: 'fetchmany', kind: 'Method', insert: 'fetchmany(${1:size})', isSnippet: true, doc: 'Fetch the next set of rows of a query result.' },
    { label: 'fetchall', kind: 'Method', insert: 'fetchall()', doc: 'Fetch all (remaining) rows of a query result.' },
    { label: 'close', kind: 'Method', insert: 'close()', doc: 'Close the cursor now.' },
    { label: 'description', kind: 'Property', doc: 'Column names of the last query.' },
    { label: 'lastrowid', kind: 'Property', doc: 'Row ID of the last modified row.' },
    { label: 'rowcount', kind: 'Property', doc: 'Number of rows modified by the last execute().' }
  ],
  threading: [
    { label: 'Thread', kind: 'Class', insert: 'Thread(target=${1:fn}, args=(${2:},))', isSnippet: true, doc: 'Class that represents a single thread of control.' },
    { label: 'Lock', kind: 'Class', insert: 'Lock()', doc: 'Primitive lock object.' },
    { label: 'RLock', kind: 'Class', insert: 'RLock()', doc: 'Reentrant lock object.' },
    { label: 'Event', kind: 'Class', insert: 'Event()', doc: 'Simple event object for thread signaling.' },
    { label: 'Semaphore', kind: 'Class', insert: 'Semaphore(${1:1})', isSnippet: true, doc: 'Semaphore synchronization primitive.' }
  ],
  multiprocessing: [
    { label: 'Process', kind: 'Class', insert: 'Process(target=${1:fn}, args=(${2:},))', isSnippet: true, doc: 'Process object representing an activity run in a separate process.' },
    { label: 'Pool', kind: 'Class', insert: 'Pool(processes=${1:4})', isSnippet: true, doc: 'A process pool object which controls a pool of worker processes.' },
    { label: 'Queue', kind: 'Class', insert: 'Queue()', doc: 'Process-safe FIFO queue.' },
    { label: 'cpu_count', kind: 'Function', insert: 'cpu_count()', doc: 'Return the number of CPUs in the system.' }
  ],
  queue: [
    { label: 'Queue', kind: 'Class', insert: 'Queue()', doc: 'Constructor for a FIFO queue.' },
    { label: 'LifoQueue', kind: 'Class', insert: 'LifoQueue()', doc: 'Constructor for a LIFO queue.' },
    { label: 'PriorityQueue', kind: 'Class', insert: 'PriorityQueue()', doc: 'Constructor for a priority queue.' }
  ],
  string: [
    { label: 'ascii_lowercase', kind: 'Constant', doc: 'The lowercase letters "abcdefghijklmnopqrstuvwxyz".' },
    { label: 'ascii_uppercase', kind: 'Constant', doc: 'The uppercase letters "ABCDEFGHIJKLMNOPQRSTUVWXYZ".' },
    { label: 'ascii_letters', kind: 'Constant', doc: 'Concatenation of ascii_lowercase and ascii_uppercase.' },
    { label: 'digits', kind: 'Constant', doc: 'The string "0123456789".' },
    { label: 'punctuation', kind: 'Constant', doc: 'String of ASCII characters considered punctuation.' }
  ],
  statistics: [
    { label: 'mean', kind: 'Function', insert: 'mean(${1:data})', isSnippet: true, doc: 'Return the sample arithmetic mean of data.' },
    { label: 'median', kind: 'Function', insert: 'median(${1:data})', isSnippet: true, doc: 'Return the median (middle value) of numeric data.' },
    { label: 'mode', kind: 'Function', insert: 'mode(${1:data})', isSnippet: true, doc: 'Return the single most common data point.' },
    { label: 'stdev', kind: 'Function', insert: 'stdev(${1:data})', isSnippet: true, doc: 'Return the sample standard deviation.' },
    { label: 'variance', kind: 'Function', insert: 'variance(${1:data})', isSnippet: true, doc: 'Return the sample variance of data.' }
  ],
  fractions: [
    { label: 'Fraction', kind: 'Class', insert: 'Fraction(${1:numerator}, ${2:denominator})', isSnippet: true, doc: 'Rational number class.' }
  ],
  decimal: [
    { label: 'Decimal', kind: 'Class', insert: 'Decimal("${1:0.0}")', isSnippet: true, doc: 'Construct a new Decimal object.' },
    { label: 'getcontext', kind: 'Function', insert: 'getcontext()', doc: 'Return the current context for the active thread.' }
  ],
  hashlib: [
    { label: 'sha256', kind: 'Function', insert: 'sha256(${1:data}.encode()).hexdigest()', isSnippet: true, doc: 'Return a sha256 hash object.' },
    { label: 'md5', kind: 'Function', insert: 'md5(${1:data}.encode()).hexdigest()', isSnippet: true, doc: 'Return an md5 hash object.' }
  ],
  copy: [
    { label: 'copy', kind: 'Function', insert: 'copy(${1:x})', isSnippet: true, doc: 'Shallow copy operation.' },
    { label: 'deepcopy', kind: 'Function', insert: 'deepcopy(${1:x})', isSnippet: true, doc: 'Deep copy operation.' }
  ],
  pprint: [
    { label: 'pprint', kind: 'Function', insert: 'pprint(${1:object})', isSnippet: true, doc: 'Print the formatted representation of object.' },
    { label: 'pformat', kind: 'Function', insert: 'pformat(${1:object})', isSnippet: true, doc: 'Format a Python object into a pretty-printed string.' }
  ],
  io: [
    { label: 'StringIO', kind: 'Class', insert: 'StringIO(${1:""})', isSnippet: true, doc: 'Text I/O implementation using an in-memory buffer.' },
    { label: 'BytesIO', kind: 'Class', insert: 'BytesIO(${1:b""})', isSnippet: true, doc: 'Buffered I/O implementation using an in-memory bytes buffer.' }
  ],
  logging: [
    { label: 'basicConfig', kind: 'Function', insert: 'basicConfig(level=logging.${1:INFO})', isSnippet: true, doc: 'Do basic configuration for the logging system.' },
    { label: 'getLogger', kind: 'Function', insert: 'getLogger(${1:__name__})', isSnippet: true, doc: 'Return a logger with the specified name.' },
    { label: 'info', kind: 'Function', insert: 'info("${1:message}")', isSnippet: true, doc: 'Log a message with severity INFO.' },
    { label: 'warning', kind: 'Function', insert: 'warning("${1:message}")', isSnippet: true, doc: 'Log a message with severity WARNING.' },
    { label: 'error', kind: 'Function', insert: 'error("${1:message}")', isSnippet: true, doc: 'Log a message with severity ERROR.' },
    { label: 'INFO', kind: 'Constant', doc: 'Logging level INFO (20).' },
    { label: 'DEBUG', kind: 'Constant', doc: 'Logging level DEBUG (10).' }
  ],
  argparse: [
    { label: 'ArgumentParser', kind: 'Class', insert: 'ArgumentParser(description="${1:Program description}")', isSnippet: true, doc: 'Object for parsing command line strings into Python objects.' }
  ],
  unittest: [
    { label: 'TestCase', kind: 'Class', doc: 'A class whose instances are single test cases.' },
    { label: 'main', kind: 'Function', insert: 'main()', doc: 'A command-line program that runs a set of tests.' }
  ],
  typing: [
    { label: 'List', kind: 'Type', doc: 'Generic version of list.' },
    { label: 'Dict', kind: 'Type', doc: 'Generic version of dict.' },
    { label: 'Tuple', kind: 'Type', doc: 'Tuple type; Tuple[X, Y] is a 2-tuple.' },
    { label: 'Set', kind: 'Type', doc: 'Generic version of set.' },
    { label: 'Optional', kind: 'Type', insert: 'Optional[${1:Type}]', isSnippet: true, doc: 'Optional[X] is equivalent to Union[X, None].' },
    { label: 'Union', kind: 'Type', insert: 'Union[${1:T1}, ${2:T2}]', isSnippet: true, doc: 'Union type; Union[X, Y] means either X or Y.' },
    { label: 'Any', kind: 'Type', doc: 'Special type indicating an unconstrained type.' },
    { label: 'Callable', kind: 'Type', doc: 'Callable type; Callable[[Arg1, Arg2], ReturnType].' },
    { label: 'Iterable', kind: 'Type', doc: 'Generic version of collections.abc.Iterable.' },
    { label: 'Sequence', kind: 'Type', doc: 'Generic version of collections.abc.Sequence.' }
  ],
  shutil: [
    { label: 'copy', kind: 'Function', insert: 'copy(${1:src}, ${2:dst})', isSnippet: true, doc: 'Copy data and mode bits.' },
    { label: 'copytree', kind: 'Function', insert: 'copytree(${1:src}, ${2:dst})', isSnippet: true, doc: 'Recursively copy a directory tree.' },
    { label: 'rmtree', kind: 'Function', insert: 'rmtree(${1:path})', isSnippet: true, doc: 'Recursively delete a directory tree.' },
    { label: 'move', kind: 'Function', insert: 'move(${1:src}, ${2:dst})', isSnippet: true, doc: 'Recursively move a file or directory to another location.' }
  ],
  requests: [
    { label: 'get', kind: 'Function', insert: 'get("${1:url}")', isSnippet: true, doc: 'Sends a GET request.' },
    { label: 'post', kind: 'Function', insert: 'post("${1:url}", json=${2:payload})', isSnippet: true, doc: 'Sends a POST request.' },
    { label: 'put', kind: 'Function', insert: 'put("${1:url}", json=${2:payload})', isSnippet: true, doc: 'Sends a PUT request.' },
    { label: 'delete', kind: 'Function', insert: 'delete("${1:url}")', isSnippet: true, doc: 'Sends a DELETE request.' }
  ],
  flask: [
    { label: 'Flask', kind: 'Class', insert: 'Flask(__name__)', doc: 'The flask object implements a WSGI application.' },
    { label: 'jsonify', kind: 'Function', insert: 'jsonify(${1:data})', isSnippet: true, doc: 'Serialize given arguments as JSON response.' },
    { label: 'request', kind: 'Variable', doc: 'The current HTTP request context object.' },
    { label: 'render_template', kind: 'Function', insert: 'render_template("${1:index.html}")', isSnippet: true, doc: 'Render a template from the templates folder.' }
  ],
  'urllib.request': [
    { label: 'urlopen', kind: 'Function', insert: 'urlopen("${1:url}")', isSnippet: true, doc: 'Open the URL url, which can be either a string or a Request object.' },
    { label: 'Request', kind: 'Class', insert: 'Request("${1:url}")', isSnippet: true, doc: 'An abstraction of a URL request.' }
  ],
  // Built-in Python type members
  list: [
    { label: 'append', kind: 'Method', insert: 'append(${1:x})', isSnippet: true, signature: 'append(object)', doc: 'Append object to the end of the list.' },
    { label: 'extend', kind: 'Method', insert: 'extend(${1:iterable})', isSnippet: true, signature: 'extend(iterable)', doc: 'Extend list by appending elements from the iterable.' },
    { label: 'insert', kind: 'Method', insert: 'insert(${1:index}, ${2:object})', isSnippet: true, signature: 'insert(index, object)', doc: 'Insert object before index.' },
    { label: 'remove', kind: 'Method', insert: 'remove(${1:value})', isSnippet: true, signature: 'remove(value)', doc: 'Remove first occurrence of value.' },
    { label: 'pop', kind: 'Method', insert: 'pop(${1:-1})', isSnippet: true, signature: 'pop(index=-1)', doc: 'Remove and return item at index (default last).' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Remove all items from list.' },
    { label: 'index', kind: 'Method', insert: 'index(${1:value})', isSnippet: true, doc: 'Return first index of value.' },
    { label: 'count', kind: 'Method', insert: 'count(${1:value})', isSnippet: true, doc: 'Return number of occurrences of value.' },
    { label: 'sort', kind: 'Method', insert: 'sort(key=${1:None}, reverse=${2:False})', isSnippet: true, signature: 'sort(*, key=None, reverse=False)', doc: 'Sort the list in ascending order in-place.' },
    { label: 'reverse', kind: 'Method', insert: 'reverse()', doc: 'Reverse *IN PLACE*.' },
    { label: 'copy', kind: 'Method', insert: 'copy()', doc: 'Return a shallow copy of the list.' }
  ],
  str: [
    { label: 'split', kind: 'Method', insert: 'split(${1:" "})', isSnippet: true, signature: 'split(sep=None, maxsplit=-1)', doc: 'Return a list of the substrings in the string.' },
    { label: 'rsplit', kind: 'Method', insert: 'rsplit(${1:" "})', isSnippet: true, doc: 'Return a list of the substrings, splitting from the right.' },
    { label: 'splitlines', kind: 'Method', insert: 'splitlines()', doc: 'Return a list of the lines in the string.' },
    { label: 'join', kind: 'Method', insert: 'join(${1:iterable})', isSnippet: true, signature: 'join(iterable)', doc: 'Concatenate any number of strings.' },
    { label: 'strip', kind: 'Method', insert: 'strip()', doc: 'Return a copy of the string with leading and trailing whitespace removed.' },
    { label: 'lstrip', kind: 'Method', insert: 'lstrip()', doc: 'Return a copy of the string with leading whitespace removed.' },
    { label: 'rstrip', kind: 'Method', insert: 'rstrip()', doc: 'Return a copy of the string with trailing whitespace removed.' },
    { label: 'replace', kind: 'Method', insert: 'replace("${1:old}", "${2:new}")', isSnippet: true, signature: 'replace(old, new, count=-1)', doc: 'Return a copy with all occurrences of substring old replaced by new.' },
    { label: 'find', kind: 'Method', insert: 'find("${1:sub}")', isSnippet: true, doc: 'Return lowest index in S where substring sub is found, or -1.' },
    { label: 'rfind', kind: 'Method', insert: 'rfind("${1:sub}")', isSnippet: true, doc: 'Return highest index in S where substring sub is found, or -1.' },
    { label: 'index', kind: 'Method', insert: 'index("${1:sub}")', isSnippet: true, doc: 'Return lowest index where sub is found; raises ValueError if not found.' },
    { label: 'count', kind: 'Method', insert: 'count("${1:sub}")', isSnippet: true, doc: 'Return number of non-overlapping occurrences of substring sub.' },
    { label: 'startswith', kind: 'Method', insert: 'startswith("${1:prefix}")', isSnippet: true, doc: 'Return True if S starts with the specified prefix.' },
    { label: 'endswith', kind: 'Method', insert: 'endswith("${1:suffix}")', isSnippet: true, doc: 'Return True if S ends with the specified suffix.' },
    { label: 'lower', kind: 'Method', insert: 'lower()', doc: 'Return a copy of the string converted to lowercase.' },
    { label: 'upper', kind: 'Method', insert: 'upper()', doc: 'Return a copy of the string converted to uppercase.' },
    { label: 'title', kind: 'Method', insert: 'title()', doc: 'Return a version of the string where each word is titlecased.' },
    { label: 'capitalize', kind: 'Method', insert: 'capitalize()', doc: 'Return a capitalized version of the string.' },
    { label: 'isalpha', kind: 'Method', insert: 'isalpha()', doc: 'Return True if all characters in the string are alphabetic.' },
    { label: 'isdigit', kind: 'Method', insert: 'isdigit()', doc: 'Return True if all characters in the string are digits.' },
    { label: 'isalnum', kind: 'Method', insert: 'isalnum()', doc: 'Return True if all characters are alphanumeric.' },
    { label: 'isspace', kind: 'Method', insert: 'isspace()', doc: 'Return True if all characters are whitespace.' },
    { label: 'format', kind: 'Method', insert: 'format(${1:*args})', isSnippet: true, doc: 'Return a formatted version of S.' },
    { label: 'encode', kind: 'Method', insert: 'encode("utf-8")', doc: 'Encode the string using the codec registered for encoding.' },
    { label: 'zfill', kind: 'Method', insert: 'zfill(${1:width})', isSnippet: true, doc: 'Pad a numeric string with zeros on the left.' }
  ],
  dict: [
    { label: 'get', kind: 'Method', insert: 'get(${1:key}, ${2:None})', isSnippet: true, signature: 'get(key, default=None)', doc: 'Return the value for key if key is in the dictionary, else default.' },
    { label: 'keys', kind: 'Method', insert: 'keys()', doc: 'Return a set-like object providing a view on the dict keys.' },
    { label: 'values', kind: 'Method', insert: 'values()', doc: 'Return an object providing a view on the dict values.' },
    { label: 'items', kind: 'Method', insert: 'items()', doc: 'Return a set-like object providing a view on (key, value) pairs.' },
    { label: 'update', kind: 'Method', insert: 'update(${1:other})', isSnippet: true, doc: 'Update the dictionary with the key/value pairs from other.' },
    { label: 'pop', kind: 'Method', insert: 'pop(${1:key}, ${2:None})', isSnippet: true, doc: 'Remove specified key and return the corresponding value.' },
    { label: 'popitem', kind: 'Method', insert: 'popitem()', doc: 'Remove and return a (key, value) pair as a 2-tuple (LIFO).' },
    { label: 'setdefault', kind: 'Method', insert: 'setdefault(${1:key}, ${2:default})', isSnippet: true, doc: 'Insert key with a value of default if key is not in the dictionary.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Remove all items from the dictionary.' },
    { label: 'copy', kind: 'Method', insert: 'copy()', doc: 'Return a shallow copy of the dictionary.' }
  ],
  set: [
    { label: 'add', kind: 'Method', insert: 'add(${1:elem})', isSnippet: true, doc: 'Add an element to a set.' },
    { label: 'remove', kind: 'Method', insert: 'remove(${1:elem})', isSnippet: true, doc: 'Remove an element from a set; must be a member.' },
    { label: 'discard', kind: 'Method', insert: 'discard(${1:elem})', isSnippet: true, doc: 'Remove an element from a set if it is a member.' },
    { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Remove and return an arbitrary set element.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Remove all elements from this set.' },
    { label: 'union', kind: 'Method', insert: 'union(${1:other})', isSnippet: true, doc: 'Return the union of sets as a new set.' },
    { label: 'intersection', kind: 'Method', insert: 'intersection(${1:other})', isSnippet: true, doc: 'Return the intersection of two sets as a new set.' },
    { label: 'difference', kind: 'Method', insert: 'difference(${1:other})', isSnippet: true, doc: 'Return the difference of two or more sets as a new set.' },
    { label: 'symmetric_difference', kind: 'Method', insert: 'symmetric_difference(${1:other})', isSnippet: true, doc: 'Return the symmetric difference of two sets.' },
    { label: 'issubset', kind: 'Method', insert: 'issubset(${1:other})', isSnippet: true, doc: 'Report whether another set contains this set.' },
    { label: 'issuperset', kind: 'Method', insert: 'issuperset(${1:other})', isSnippet: true, doc: 'Report whether this set contains another set.' },
    { label: 'update', kind: 'Method', insert: 'update(${1:other})', isSnippet: true, doc: 'Update a set with the union of itself and others.' },
    { label: 'copy', kind: 'Method', insert: 'copy()', doc: 'Return a shallow copy of a set.' }
  ],
  TextIO: [
    { label: 'read', kind: 'Method', insert: 'read()', doc: 'Read at most size characters from stream (all if omitted).' },
    { label: 'readline', kind: 'Method', insert: 'readline()', doc: 'Read until newline or EOF.' },
    { label: 'readlines', kind: 'Method', insert: 'readlines()', doc: 'Return a list of lines from the stream.' },
    { label: 'write', kind: 'Method', insert: 'write(${1:s})', isSnippet: true, doc: 'Write string s to stream and return number of characters written.' },
    { label: 'writelines', kind: 'Method', insert: 'writelines(${1:lines})', isSnippet: true, doc: 'Write a list of lines to stream.' },
    { label: 'seek', kind: 'Method', insert: 'seek(${1:offset})', isSnippet: true, doc: 'Change stream position.' },
    { label: 'tell', kind: 'Method', insert: 'tell()', doc: 'Return current stream position.' },
    { label: 'flush', kind: 'Method', insert: 'flush()', doc: 'Flush write buffers, if applicable.' },
    { label: 'close', kind: 'Method', insert: 'close()', doc: 'Flush and close the IO object.' }
  ]
};

// Conventional default aliases (used as fallback when variable type isn't explicitly inferred)
PY_MEMBERS.np = PY_MEMBERS.numpy;
PY_MEMBERS.pd = PY_MEMBERS.pandas;
PY_MEMBERS.plt = PY_MEMBERS['matplotlib.pyplot'];
PY_MEMBERS.sns = PY_MEMBERS.seaborn;
PY_MEMBERS.df = PY_MEMBERS.DataFrame;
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
PY_MEMBERS['np.random'] = PY_MEMBERS['numpy.random'];
PY_MEMBERS['np.linalg'] = PY_MEMBERS['numpy.linalg'];
PY_MEMBERS.model = PY_MEMBERS.estimator;
PY_MEMBERS.clf = PY_MEMBERS.estimator;
PY_MEMBERS.reg = PY_MEMBERS.estimator;
PY_MEMBERS.lr = PY_MEMBERS.estimator;
PY_MEMBERS.rf = PY_MEMBERS.estimator;
PY_MEMBERS.scaler = PY_MEMBERS.estimator;

export const PY_BUILTINS = [
  { label: 'True', kind: 'Keyword', insert: 'True', doc: 'Boolean true singleton.' },
  { label: 'False', kind: 'Keyword', insert: 'False', doc: 'Boolean false singleton.' },
  { label: 'None', kind: 'Keyword', insert: 'None', doc: 'The sole value of the type NoneType.' },
  { label: 'print', kind: 'Function', insert: 'print(${1:value})', isSnippet: true, signature: 'print(*values, sep=" ", end="\\n", file=sys.stdout, flush=False)', doc: 'Print objects to the text stream file.' },
  { label: 'len', kind: 'Function', insert: 'len(${1:object})', isSnippet: true, signature: 'len(obj)', doc: 'Return the number of items in a container.' },
  { label: 'range', kind: 'Function', insert: 'range(${1:stop})', isSnippet: true, signature: 'range(start, stop[, step])', doc: 'Return an immutable sequence of numbers.' },
  { label: 'input', kind: 'Function', insert: 'input(${1:"Prompt: "})', isSnippet: true, signature: 'input(prompt="")', doc: 'Read a string from standard input.' },
  { label: 'enumerate', kind: 'Function', insert: 'enumerate(${1:iterable})', isSnippet: true, signature: 'enumerate(iterable, start=0)', doc: 'Return an enumerate object yielding (index, value) pairs.' },
  { label: 'zip', kind: 'Function', insert: 'zip(${1:iter1}, ${2:iter2})', isSnippet: true, signature: 'zip(*iterables, strict=False)', doc: 'Iterate over several iterables in parallel.' },
  { label: 'sum', kind: 'Function', insert: 'sum(${1:iterable})', isSnippet: true, signature: 'sum(iterable, start=0)', doc: 'Sum of start and the items of an iterable.' },
  { label: 'sorted', kind: 'Function', insert: 'sorted(${1:iterable})', isSnippet: true, signature: 'sorted(iterable, /, *, key=None, reverse=False)', doc: 'Return a new sorted list from the items in iterable.' },
  { label: 'reversed', kind: 'Function', insert: 'reversed(${1:seq})', isSnippet: true, signature: 'reversed(seq)', doc: 'Return a reverse iterator.' },
  { label: 'map', kind: 'Function', insert: 'map(${1:func}, ${2:iterable})', isSnippet: true, signature: 'map(func, *iterables)', doc: 'Apply func to every item of iterable.' },
  { label: 'filter', kind: 'Function', insert: 'filter(${1:func}, ${2:iterable})', isSnippet: true, signature: 'filter(function, iterable)', doc: 'Construct an iterator from elements for which function returns true.' },
  { label: 'any', kind: 'Function', insert: 'any(${1:iterable})', isSnippet: true, signature: 'any(iterable)', doc: 'Return True if any element of the iterable is true.' },
  { label: 'all', kind: 'Function', insert: 'all(${1:iterable})', isSnippet: true, signature: 'all(iterable)', doc: 'Return True if all elements of the iterable are true.' },
  { label: 'min', kind: 'Function', insert: 'min(${1:iterable})', isSnippet: true, signature: 'min(iterable, *[, key, default])', doc: 'Return the smallest item in an iterable or smallest of two or more arguments.' },
  { label: 'max', kind: 'Function', insert: 'max(${1:iterable})', isSnippet: true, signature: 'max(iterable, *[, key, default])', doc: 'Return the largest item in an iterable or largest of two or more arguments.' },
  { label: 'abs', kind: 'Function', insert: 'abs(${1:x})', isSnippet: true, signature: 'abs(x)', doc: 'Return the absolute value of a number.' },
  { label: 'round', kind: 'Function', insert: 'round(${1:number}, ${2:ndigits})', isSnippet: true, signature: 'round(number, ndigits=None)', doc: 'Round a number to a given precision in decimal digits.' },
  { label: 'pow', kind: 'Function', insert: 'pow(${1:base}, ${2:exp})', isSnippet: true, signature: 'pow(base, exp, mod=None)', doc: 'Return base to the power exp (optional modulo mod).' },
  { label: 'divmod', kind: 'Function', insert: 'divmod(${1:a}, ${2:b})', isSnippet: true, signature: 'divmod(a, b)', doc: 'Return the tuple (a // b, a % b).' },
  { label: 'ord', kind: 'Function', insert: 'ord(${1:c})', isSnippet: true, signature: 'ord(c)', doc: 'Return the Unicode code point for a one-character string.' },
  { label: 'chr', kind: 'Function', insert: 'chr(${1:i})', isSnippet: true, signature: 'chr(i)', doc: 'Return the string representing a character whose Unicode code point is i.' },
  { label: 'bin', kind: 'Function', insert: 'bin(${1:x})', isSnippet: true, signature: 'bin(x)', doc: 'Convert an integer number to a binary string prefixed with "0b".' },
  { label: 'hex', kind: 'Function', insert: 'hex(${1:x})', isSnippet: true, signature: 'hex(x)', doc: 'Convert an integer number to a lowercase hexadecimal string.' },
  { label: 'oct', kind: 'Function', insert: 'oct(${1:x})', isSnippet: true, signature: 'oct(x)', doc: 'Convert an integer number to an octal string.' },
  { label: 'iter', kind: 'Function', insert: 'iter(${1:object})', isSnippet: true, signature: 'iter(object[, sentinel])', doc: 'Return an iterator object.' },
  { label: 'next', kind: 'Function', insert: 'next(${1:iterator})', isSnippet: true, signature: 'next(iterator[, default])', doc: 'Retrieve the next item from the iterator.' },
  { label: 'open', kind: 'Function', insert: 'open("${1:filename}", "${2:r}", encoding="utf-8")', isSnippet: true, signature: 'open(file, mode="r", buffering=-1, encoding=None)', doc: 'Open file and return a corresponding file object.' },
  { label: 'isinstance', kind: 'Function', insert: 'isinstance(${1:obj}, ${2:class_or_tuple})', isSnippet: true, signature: 'isinstance(obj, class_or_tuple)', doc: 'Return whether an object is an instance of a class or subclass.' },
  { label: 'issubclass', kind: 'Function', insert: 'issubclass(${1:cls}, ${2:class_or_tuple})', isSnippet: true, signature: 'issubclass(cls, class_or_tuple)', doc: 'Return whether cls is a derived from another class.' },
  { label: 'hasattr', kind: 'Function', insert: 'hasattr(${1:obj}, "${2:name}")', isSnippet: true, signature: 'hasattr(obj, name)', doc: 'Return whether the object has an attribute with the given name.' },
  { label: 'getattr', kind: 'Function', insert: 'getattr(${1:obj}, "${2:name}", ${3:None})', isSnippet: true, signature: 'getattr(obj, name[, default])', doc: 'Get a named attribute from an object.' },
  { label: 'setattr', kind: 'Function', insert: 'setattr(${1:obj}, "${2:name}", ${3:value})', isSnippet: true, signature: 'setattr(obj, name, value)', doc: 'Sets the named attribute on the given object to the specified value.' },
  { label: 'dir', kind: 'Function', insert: 'dir(${1:obj})', isSnippet: true, signature: 'dir([object])', doc: 'Return list of attributes of the object.' },
  { label: 'type', kind: 'Function', insert: 'type(${1:object})', isSnippet: true, signature: 'type(object)', doc: 'Return the type of an object.' },
  { label: 'id', kind: 'Function', insert: 'id(${1:object})', isSnippet: true, doc: 'Return the identity of an object.' },
  { label: 'hash', kind: 'Function', insert: 'hash(${1:object})', isSnippet: true, doc: 'Return the hash value of the object.' },
  { label: 'repr', kind: 'Function', insert: 'repr(${1:object})', isSnippet: true, doc: 'Return a string containing a printable representation of an object.' },
  { label: 'callable', kind: 'Function', insert: 'callable(${1:object})', isSnippet: true, doc: 'Return True if the object argument appears callable.' },
  { label: 'super', kind: 'Function', insert: 'super()', doc: 'Return a proxy object that delegates method calls to a parent or sibling class.' },
  { label: 'int', kind: 'Class', insert: 'int(${1:x})', isSnippet: true, signature: 'int(x=0, base=10)', doc: 'Convert a number or string to an integer.' },
  { label: 'float', kind: 'Class', insert: 'float(${1:x})', isSnippet: true, signature: 'float(x=0.0)', doc: 'Convert a string or number to a floating point number.' },
  { label: 'str', kind: 'Class', insert: 'str(${1:object})', isSnippet: true, signature: 'str(object="")', doc: 'Create a new string object from the given object.' },
  { label: 'bool', kind: 'Class', insert: 'bool(${1:x})', isSnippet: true, signature: 'bool(x=False)', doc: 'Return a Boolean value, i.e. one of True or False.' },
  { label: 'list', kind: 'Class', insert: 'list(${1:iterable})', isSnippet: true, signature: 'list(iterable=())', doc: 'Built-in mutable sequence.' },
  { label: 'dict', kind: 'Class', insert: 'dict(${1})', isSnippet: true, signature: 'dict(**kwargs)', doc: 'Built-in associative dictionary.' },
  { label: 'set', kind: 'Class', insert: 'set(${1:iterable})', isSnippet: true, signature: 'set(iterable=())', doc: 'Built-in mutable unordered collection of unique elements.' },
  { label: 'tuple', kind: 'Class', insert: 'tuple(${1:iterable})', isSnippet: true, signature: 'tuple(iterable=())', doc: 'Built-in immutable sequence.' },
  { label: 'bytes', kind: 'Class', insert: 'bytes(${1:source})', isSnippet: true, doc: 'Return a new "bytes" object.' },
  // Built-in Exceptions
  { label: 'Exception', kind: 'Class', doc: 'Common base class for all non-exit exceptions.' },
  { label: 'ValueError', kind: 'Class', doc: 'Inappropriate argument value (of correct type).' },
  { label: 'TypeError', kind: 'Class', doc: 'Inappropriate argument type.' },
  { label: 'KeyError', kind: 'Class', doc: 'Mapping key not found.' },
  { label: 'IndexError', kind: 'Class', doc: 'Sequence index out of range.' },
  { label: 'AttributeError', kind: 'Class', doc: 'Attribute not found.' },
  { label: 'RuntimeError', kind: 'Class', doc: 'Unspecified run-time error.' },
  { label: 'FileNotFoundError', kind: 'Class', doc: 'File or directory not found.' },
  { label: 'ZeroDivisionError', kind: 'Class', doc: 'Second argument to division or modulo operation was zero.' },
  { label: 'StopIteration', kind: 'Class', doc: 'Signal the end from iterator.__next__().' },
  { label: 'NotImplementedError', kind: 'Class', doc: 'Method or function hasn\'t been implemented yet.' },
  { label: 'AssertionError', kind: 'Class', doc: 'Assertion failed.' },
  { label: 'ImportError', kind: 'Class', doc: 'Import can\'t find module, or can\'t find name in module.' }
];

export const PY_KEYWORDS = [
  'def', 'class', 'if', 'elif', 'else', 'for', 'while', 'break', 'continue',
  'return', 'yield', 'try', 'except', 'finally', 'raise', 'with', 'as',
  'import', 'from', 'pass', 'lambda', 'async', 'await', 'global', 'nonlocal',
  'assert', 'del', 'in', 'is', 'not', 'and', 'or'
];

export const PY_SNIPPETS = [
  { label: 'def_func', kind: 'Snippet', insert: 'def ${1:func_name}(${2:args}):\n    ${0:pass}', doc: 'Function definition snippet' },
  { label: 'class_def', kind: 'Snippet', insert: 'class ${1:ClassName}:\n    def __init__(self, ${2:args}):\n        ${0:pass}', doc: 'Class definition snippet' },
  { label: 'for_loop', kind: 'Snippet', insert: 'for ${1:item} in ${2:iterable}:\n    ${0:pass}', doc: 'For loop iteration snippet' },
  { label: 'while_loop', kind: 'Snippet', insert: 'while ${1:condition}:\n    ${0:pass}', doc: 'While loop snippet' },
  { label: 'try_except', kind: 'Snippet', insert: 'try:\n    ${1:pass}\nexcept ${2:Exception} as ${3:e}:\n    ${0:pass}', doc: 'Try / Except error handler' },
  { label: 'with_open', kind: 'Snippet', insert: 'with open("${1:filename.txt}", "${2:r}", encoding="utf-8") as ${3:f}:\n    ${0:content = f.read()}', doc: 'Safe file open context manager' },
  { label: 'if_main', kind: 'Snippet', insert: 'if __name__ == "__main__":\n    ${0:main()}', doc: 'Script execution entry point' },
  { label: 'list_comp', kind: 'Snippet', insert: '[${1:expr} for ${2:item} in ${3:iterable}]', doc: 'List comprehension' },
  { label: 'dict_comp', kind: 'Snippet', insert: '{${1:k}: ${2:v} for ${3:k}, ${4:v} in ${5:iterable}}', doc: 'Dictionary comprehension' },
  { label: 'import_datascience', kind: 'Snippet', insert: 'import numpy as np\nimport pandas as pd\nimport matplotlib.pyplot as plt\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.metrics import accuracy_score\n', doc: 'Import essential Data Science & ML stack' },
  { label: 'torch_model', kind: 'Snippet', insert: 'import torch\nimport torch.nn as nn\n\nclass ${1:NeuralNet}(nn.Module):\n    def __init__(self, in_features, num_classes):\n        super().__init__()\n        self.fc = nn.Sequential(\n            nn.Linear(in_features, 64),\n            nn.ReLU(),\n            nn.Linear(64, num_classes)\n        )\n\n    def forward(self, x):\n        return self.fc(x)\n', doc: 'PyTorch Neural Network Module Template' }
];

export const PY_SIGNATURES = (() => {
  const map = {};
  for (const b of PY_BUILTINS) {
    if (b.signature) {
      map[b.label] = { signature: b.signature, doc: b.doc };
    }
  }
  for (const [mod, items] of Object.entries(PY_MEMBERS)) {
    for (const item of items) {
      if (item.signature) {
        map[`${mod}.${item.label}`] = { signature: item.signature, doc: item.doc };
        if (!map[item.label]) {
          map[item.label] = { signature: item.signature, doc: item.doc };
        }
      }
    }
  }
  return map;
})();
