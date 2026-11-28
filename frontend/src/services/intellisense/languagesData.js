/**
 * Offline Polyglot IntelliSense Data:
 * Java, JavaScript/TypeScript (supplemental snippets only), SQL, Go, Rust, PHP, Ruby, R, Shell/Bash
 */

// =============================================================================
// JAVA
// =============================================================================
export const JAVA_IMPORTS = [
  'util.*', 'util.Scanner', 'util.ArrayList', 'util.LinkedList', 'util.List',
  'util.HashMap', 'util.TreeMap', 'util.Map', 'util.HashSet', 'util.TreeSet', 'util.Set',
  'util.Queue', 'util.PriorityQueue', 'util.ArrayDeque', 'util.Stack', 'util.Arrays',
  'util.Collections', 'util.Comparator', 'util.stream.*', 'util.regex.*',
  'io.*', 'io.BufferedReader', 'io.InputStreamReader', 'io.IOException',
  'math.BigInteger', 'math.BigDecimal'
];

export const JAVA_CLASS_MEMBERS = {
  Scanner: [
    { label: 'nextInt', kind: 'Method', insert: 'nextInt()', signature: 'int nextInt()', doc: 'Scans the next token of the input as an int.' },
    { label: 'nextLong', kind: 'Method', insert: 'nextLong()', signature: 'long nextLong()', doc: 'Scans the next token of the input as a long.' },
    { label: 'nextDouble', kind: 'Method', insert: 'nextDouble()', signature: 'double nextDouble()', doc: 'Scans the next token of the input as a double.' },
    { label: 'nextLine', kind: 'Method', insert: 'nextLine()', signature: 'String nextLine()', doc: 'Advances this scanner past the current line.' },
    { label: 'next', kind: 'Method', insert: 'next()', signature: 'String next()', doc: 'Finds and returns the next complete token.' },
    { label: 'hasNext', kind: 'Method', insert: 'hasNext()', signature: 'boolean hasNext()', doc: 'Returns true if this scanner has another token.' },
    { label: 'hasNextInt', kind: 'Method', insert: 'hasNextInt()', signature: 'boolean hasNextInt()', doc: 'Returns true if next token is an integer.' },
    { label: 'hasNextLine', kind: 'Method', insert: 'hasNextLine()', signature: 'boolean hasNextLine()', doc: 'Returns true if there is another line in input.' },
    { label: 'close', kind: 'Method', insert: 'close()', signature: 'void close()', doc: 'Closes this scanner.' }
  ],
  BufferedReader: [
    { label: 'readLine', kind: 'Method', insert: 'readLine()', signature: 'String readLine() throws IOException', doc: 'Reads a line of text.' },
    { label: 'read', kind: 'Method', insert: 'read()', doc: 'Reads a single character.' },
    { label: 'ready', kind: 'Method', insert: 'ready()', doc: 'Tells whether this stream is ready to be read.' },
    { label: 'close', kind: 'Method', insert: 'close()', doc: 'Closes the stream.' }
  ],
  StringTokenizer: [
    { label: 'nextToken', kind: 'Method', insert: 'nextToken()', doc: 'Returns the next token from this string tokenizer.' },
    { label: 'hasMoreTokens', kind: 'Method', insert: 'hasMoreTokens()', doc: 'Tests if there are more tokens available.' },
    { label: 'countTokens', kind: 'Method', insert: 'countTokens()', doc: 'Calculates the number of times nextToken can be called.' }
  ],
  System: [
    { label: 'out.println', kind: 'Method', insert: 'out.println(${1:value});', isSnippet: true, doc: 'Print line to stdout.' },
    { label: 'out.print', kind: 'Method', insert: 'out.print(${1:value});', isSnippet: true, doc: 'Print to stdout without newline.' },
    { label: 'out.printf', kind: 'Method', insert: 'out.printf("${1:%s}\\n", ${2:args});', isSnippet: true, doc: 'Formatted stdout print.' },
    { label: 'in', kind: 'Field', doc: 'Standard input stream.' },
    { label: 'err', kind: 'Field', doc: 'Standard error output stream.' },
    { label: 'currentTimeMillis', kind: 'Method', insert: 'currentTimeMillis()', doc: 'Current time in milliseconds.' },
    { label: 'nanoTime', kind: 'Method', insert: 'nanoTime()', doc: 'High-resolution time source in nanoseconds.' },
    { label: 'arraycopy', kind: 'Method', insert: 'arraycopy(${1:src}, ${2:0}, ${3:dest}, ${4:0}, ${5:len});', isSnippet: true, doc: 'Copies an array from src to dest.' },
    { label: 'exit', kind: 'Method', insert: 'exit(${1:0});', isSnippet: true, doc: 'Terminates the currently running JVM.' }
  ],
  'System.out': [
    { label: 'println', kind: 'Method', insert: 'println(${1:value});', isSnippet: true, signature: 'void println(Object x)', doc: 'Print line to stdout.' },
    { label: 'print', kind: 'Method', insert: 'print(${1:value});', isSnippet: true, signature: 'void print(Object x)', doc: 'Print to stdout without newline.' },
    { label: 'printf', kind: 'Method', insert: 'printf("${1:%s}\\n", ${2:args});', isSnippet: true, signature: 'PrintStream printf(String format, Object... args)', doc: 'Formatted stdout print.' }
  ],
  Math: [
    { label: 'sqrt', kind: 'Method', insert: 'sqrt(${1:a})', isSnippet: true, signature: 'double sqrt(double a)', doc: 'Correctly rounded positive square root.' },
    { label: 'pow', kind: 'Method', insert: 'pow(${1:a}, ${2:b})', isSnippet: true, signature: 'double pow(double a, double b)', doc: 'Value of first argument raised to second argument.' },
    { label: 'abs', kind: 'Method', insert: 'abs(${1:a})', isSnippet: true, signature: 'int/long/double abs(x)', doc: 'Absolute value.' },
    { label: 'max', kind: 'Method', insert: 'max(${1:a}, ${2:b})', isSnippet: true, signature: 'max(a, b)', doc: 'Greater of two values.' },
    { label: 'min', kind: 'Method', insert: 'min(${1:a}, ${2:b})', isSnippet: true, signature: 'min(a, b)', doc: 'Smaller of two values.' },
    { label: 'floor', kind: 'Method', insert: 'floor(${1:a})', isSnippet: true, doc: 'Largest double <= argument that is an integer.' },
    { label: 'ceil', kind: 'Method', insert: 'ceil(${1:a})', isSnippet: true, doc: 'Smallest double >= argument that is an integer.' },
    { label: 'round', kind: 'Method', insert: 'round(${1:a})', isSnippet: true, doc: 'Closest long/int to argument.' },
    { label: 'log', kind: 'Method', insert: 'log(${1:a})', isSnippet: true, doc: 'Natural logarithm (base e).' },
    { label: 'log10', kind: 'Method', insert: 'log10(${1:a})', isSnippet: true, doc: 'Base 10 logarithm.' },
    { label: 'random', kind: 'Method', insert: 'random()', doc: 'Double value >= 0.0 and < 1.0.' },
    { label: 'PI', kind: 'Constant', doc: 'Mathematical constant pi.' }
  ],
  Arrays: [
    { label: 'sort', kind: 'Method', insert: 'sort(${1:arr});', isSnippet: true, signature: 'void sort(T[] a)', doc: 'Sorts the specified array into ascending order.' },
    { label: 'binarySearch', kind: 'Method', insert: 'binarySearch(${1:arr}, ${2:key})', isSnippet: true, signature: 'int binarySearch(T[] a, T key)', doc: 'Searches sorted array for specified value using binary search.' },
    { label: 'fill', kind: 'Method', insert: 'fill(${1:arr}, ${2:val});', isSnippet: true, doc: 'Assigns specified value to each element of array.' },
    { label: 'copyOf', kind: 'Method', insert: 'copyOf(${1:original}, ${2:newLength})', isSnippet: true, doc: 'Copies specified array, truncating or padding.' },
    { label: 'copyOfRange', kind: 'Method', insert: 'copyOfRange(${1:original}, ${2:from}, ${3:to})', isSnippet: true, doc: 'Copies specified range of array into new array.' },
    { label: 'asList', kind: 'Method', insert: 'asList(${1:arr})', isSnippet: true, doc: 'Returns a fixed-size list backed by specified array.' },
    { label: 'toString', kind: 'Method', insert: 'toString(${1:arr})', isSnippet: true, doc: 'Returns string representation of array contents.' },
    { label: 'deepToString', kind: 'Method', insert: 'deepToString(${1:arr})', isSnippet: true, doc: 'Returns string representation of deep contents of nested array.' },
    { label: 'equals', kind: 'Method', insert: 'equals(${1:a}, ${2:a2})', isSnippet: true, doc: 'Returns true if two arrays are equal.' },
    { label: 'stream', kind: 'Method', insert: 'stream(${1:arr})', isSnippet: true, doc: 'Returns a sequential Stream with the specified array as source.' }
  ],
  Collections: [
    { label: 'sort', kind: 'Method', insert: 'sort(${1:list});', isSnippet: true, signature: 'void sort(List<T> list[, Comparator<? super T> c])', doc: 'Sorts the specified list into ascending order.' },
    { label: 'reverse', kind: 'Method', insert: 'reverse(${1:list});', isSnippet: true, doc: 'Reverses the order of elements in the specified list.' },
    { label: 'binarySearch', kind: 'Method', insert: 'binarySearch(${1:list}, ${2:key})', isSnippet: true, doc: 'Binary search on sorted list.' },
    { label: 'min', kind: 'Method', insert: 'min(${1:coll})', isSnippet: true, doc: 'Returns the minimum element of the given collection.' },
    { label: 'max', kind: 'Method', insert: 'max(${1:coll})', isSnippet: true, doc: 'Returns the maximum element of the given collection.' },
    { label: 'frequency', kind: 'Method', insert: 'frequency(${1:coll}, ${2:o})', isSnippet: true, doc: 'Returns number of elements in collection equal to o.' },
    { label: 'swap', kind: 'Method', insert: 'swap(${1:list}, ${2:i}, ${3:j});', isSnippet: true, doc: 'Swaps the elements at the specified positions.' },
    { label: 'shuffle', kind: 'Method', insert: 'shuffle(${1:list});', isSnippet: true, doc: 'Randomly permutes the specified list.' },
    { label: 'reverseOrder', kind: 'Method', insert: 'reverseOrder()', doc: 'Returns a Comparator imposing the reverse of natural ordering.' }
  ],
  String: [
    { label: 'length', kind: 'Method', insert: 'length()', doc: 'Returns the length of this string.' },
    { label: 'charAt', kind: 'Method', insert: 'charAt(${1:index})', isSnippet: true, signature: 'char charAt(int index)', doc: 'Returns the char value at the specified index.' },
    { label: 'substring', kind: 'Method', insert: 'substring(${1:beginIndex}, ${2:endIndex})', isSnippet: true, signature: 'String substring(int beginIndex[, int endIndex])', doc: 'Returns a substring of this string.' },
    { label: 'indexOf', kind: 'Method', insert: 'indexOf(${1:str})', isSnippet: true, doc: 'Returns the index of first occurrence.' },
    { label: 'lastIndexOf', kind: 'Method', insert: 'lastIndexOf(${1:str})', isSnippet: true, doc: 'Returns the index of last occurrence.' },
    { label: 'equals', kind: 'Method', insert: 'equals(${1:anObject})', isSnippet: true, doc: 'Compares this string to the specified object.' },
    { label: 'equalsIgnoreCase', kind: 'Method', insert: 'equalsIgnoreCase(${1:anotherString})', isSnippet: true, doc: 'Compares ignoring case.' },
    { label: 'compareTo', kind: 'Method', insert: 'compareTo(${1:anotherString})', isSnippet: true, doc: 'Compares two strings lexicographically.' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:s})', isSnippet: true, doc: 'Returns true if this string contains sequence s.' },
    { label: 'startsWith', kind: 'Method', insert: 'startsWith("${1:prefix}")', isSnippet: true, doc: 'Tests if this string starts with the specified prefix.' },
    { label: 'endsWith', kind: 'Method', insert: 'endsWith("${1:suffix}")', isSnippet: true, doc: 'Tests if this string ends with the specified suffix.' },
    { label: 'split', kind: 'Method', insert: 'split("${1:\\\\s+}")', isSnippet: true, doc: 'Splits this string around matches of the regex.' },
    { label: 'trim', kind: 'Method', insert: 'trim()', doc: 'Returns a string with leading and trailing whitespace removed.' },
    { label: 'toLowerCase', kind: 'Method', insert: 'toLowerCase()', doc: 'Converts all characters to lower case.' },
    { label: 'toUpperCase', kind: 'Method', insert: 'toUpperCase()', doc: 'Converts all characters to upper case.' },
    { label: 'toCharArray', kind: 'Method', insert: 'toCharArray()', doc: 'Converts this string to a new character array.' },
    { label: 'replace', kind: 'Method', insert: 'replace(${1:target}, ${2:replacement})', isSnippet: true, doc: 'Replaces each substring matching target.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Returns true if length() is 0.' },
    { label: 'valueOf', kind: 'Method', insert: 'valueOf(${1:val})', isSnippet: true, doc: 'Static: returns string representation of argument.' },
    { label: 'join', kind: 'Method', insert: 'join("${1:, }", ${2:elements})', isSnippet: true, doc: 'Static: joins elements with delimiter.' }
  ],
  StringBuilder: [
    { label: 'append', kind: 'Method', insert: 'append(${1:str})', isSnippet: true, doc: 'Appends string representation of argument.' },
    { label: 'insert', kind: 'Method', insert: 'insert(${1:offset}, ${2:str})', isSnippet: true, doc: 'Inserts string at offset.' },
    { label: 'deleteCharAt', kind: 'Method', insert: 'deleteCharAt(${1:index})', isSnippet: true, doc: 'Removes char at specified position.' },
    { label: 'reverse', kind: 'Method', insert: 'reverse()', doc: 'Reverses the character sequence in place.' },
    { label: 'toString', kind: 'Method', insert: 'toString()', doc: 'Returns a String representing the data.' },
    { label: 'length', kind: 'Method', insert: 'length()', doc: 'Returns the length (character count).' },
    { label: 'charAt', kind: 'Method', insert: 'charAt(${1:index})', isSnippet: true, doc: 'Returns char at index.' },
    { label: 'setCharAt', kind: 'Method', insert: 'setCharAt(${1:index}, ${2:ch});', isSnippet: true, doc: 'Sets char at index.' }
  ],
  List: [
    { label: 'add', kind: 'Method', insert: 'add(${1:e})', isSnippet: true, doc: 'Appends element to list.' },
    { label: 'get', kind: 'Method', insert: 'get(${1:index})', isSnippet: true, doc: 'Returns element at specified position.' },
    { label: 'set', kind: 'Method', insert: 'set(${1:index}, ${2:element})', isSnippet: true, doc: 'Replaces element at specified position.' },
    { label: 'remove', kind: 'Method', insert: 'remove(${1:index})', isSnippet: true, doc: 'Removes element at index or first occurrence of object.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements in list.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Returns true if list contains no elements.' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:o})', isSnippet: true, doc: 'Returns true if list contains element.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Removes all elements from list.' },
    { label: 'indexOf', kind: 'Method', insert: 'indexOf(${1:o})', isSnippet: true, doc: 'Returns index of first occurrence.' },
    { label: 'subList', kind: 'Method', insert: 'subList(${1:fromIndex}, ${2:toIndex})', isSnippet: true, doc: 'Returns a view of the portion of this list.' },
    { label: 'toArray', kind: 'Method', insert: 'toArray()', doc: 'Returns an array containing all elements.' },
    { label: 'sort', kind: 'Method', insert: 'sort(${1:Comparator.naturalOrder()})', isSnippet: true, doc: 'Sorts this list according to comparator.' }
  ],
  Map: [
    { label: 'put', kind: 'Method', insert: 'put(${1:key}, ${2:value});', isSnippet: true, doc: 'Associates value with key in map.' },
    { label: 'get', kind: 'Method', insert: 'get(${1:key})', isSnippet: true, doc: 'Returns value for key, or null.' },
    { label: 'getOrDefault', kind: 'Method', insert: 'getOrDefault(${1:key}, ${2:defaultValue})', isSnippet: true, doc: 'Returns value for key, or defaultValue.' },
    { label: 'putIfAbsent', kind: 'Method', insert: 'putIfAbsent(${1:key}, ${2:value})', isSnippet: true, doc: 'Puts value if key is not already mapped.' },
    { label: 'containsKey', kind: 'Method', insert: 'containsKey(${1:key})', isSnippet: true, doc: 'Returns true if map contains key.' },
    { label: 'containsValue', kind: 'Method', insert: 'containsValue(${1:value})', isSnippet: true, doc: 'Returns true if map maps one or more keys to value.' },
    { label: 'remove', kind: 'Method', insert: 'remove(${1:key})', isSnippet: true, doc: 'Removes mapping for key.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of key-value mappings.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Returns true if map has no mappings.' },
    { label: 'keySet', kind: 'Method', insert: 'keySet()', doc: 'Returns a Set view of keys.' },
    { label: 'values', kind: 'Method', insert: 'values()', doc: 'Returns a Collection view of values.' },
    { label: 'entrySet', kind: 'Method', insert: 'entrySet()', doc: 'Returns a Set view of Map.Entry mappings.' },
    { label: 'computeIfAbsent', kind: 'Method', insert: 'computeIfAbsent(${1:key}, k -> ${2:new ArrayList<>()})', isSnippet: true, doc: 'Computes value if key is absent.' },
    { label: 'merge', kind: 'Method', insert: 'merge(${1:key}, ${2:1}, Integer::sum)', isSnippet: true, doc: 'Merges value with remapping function.' }
  ],
  Set: [
    { label: 'add', kind: 'Method', insert: 'add(${1:e})', isSnippet: true, doc: 'Adds element to set if not already present.' },
    { label: 'remove', kind: 'Method', insert: 'remove(${1:o})', isSnippet: true, doc: 'Removes element from set if present.' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:o})', isSnippet: true, doc: 'Returns true if set contains element.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements in set.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Returns true if set contains no elements.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Removes all elements from set.' }
  ],
  Queue: [
    { label: 'offer', kind: 'Method', insert: 'offer(${1:e})', isSnippet: true, doc: 'Inserts element into queue.' },
    { label: 'add', kind: 'Method', insert: 'add(${1:e})', isSnippet: true, doc: 'Inserts element into queue.' },
    { label: 'poll', kind: 'Method', insert: 'poll()', doc: 'Retrieves and removes head of queue, or null if empty.' },
    { label: 'peek', kind: 'Method', insert: 'peek()', doc: 'Retrieves without removing head of queue, or null if empty.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Returns true if empty.' }
  ],
  Stack: [
    { label: 'push', kind: 'Method', insert: 'push(${1:item})', isSnippet: true, doc: 'Pushes an item onto the top of stack.' },
    { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Removes and returns object at top of stack.' },
    { label: 'peek', kind: 'Method', insert: 'peek()', doc: 'Looks at object at top of stack without removing it.' },
    { label: 'isEmpty', kind: 'Method', insert: 'isEmpty()', doc: 'Tests if this stack is empty.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements.' }
  ],
  array: [
    { label: 'length', kind: 'Property', doc: 'Length of the array.' },
    { label: 'clone', kind: 'Method', insert: 'clone()', doc: 'Creates and returns a shallow copy of the array.' }
  ],
  Integer: [
    { label: 'parseInt', kind: 'Method', insert: 'parseInt(${1:s})', isSnippet: true, doc: 'Parses string argument as signed decimal int.' },
    { label: 'valueOf', kind: 'Method', insert: 'valueOf(${1:s})', isSnippet: true, doc: 'Returns Integer object holding value.' },
    { label: 'toString', kind: 'Method', insert: 'toString(${1:i})', isSnippet: true, doc: 'Returns String representing integer.' },
    { label: 'MAX_VALUE', kind: 'Constant', doc: 'Maximum int value (2^31 - 1).' },
    { label: 'MIN_VALUE', kind: 'Constant', doc: 'Minimum int value (-2^31).' }
  ],
  Long: [
    { label: 'parseLong', kind: 'Method', insert: 'parseLong(${1:s})', isSnippet: true, doc: 'Parses string argument as signed decimal long.' },
    { label: 'MAX_VALUE', kind: 'Constant', doc: 'Maximum long value (2^63 - 1).' },
    { label: 'MIN_VALUE', kind: 'Constant', doc: 'Minimum long value (-2^63).' }
  ],
  Character: [
    { label: 'isDigit', kind: 'Method', insert: 'isDigit(${1:ch})', isSnippet: true, doc: 'Determines if specified char is a digit.' },
    { label: 'isLetter', kind: 'Method', insert: 'isLetter(${1:ch})', isSnippet: true, doc: 'Determines if specified char is a letter.' },
    { label: 'isLetterOrDigit', kind: 'Method', insert: 'isLetterOrDigit(${1:ch})', isSnippet: true, doc: 'Determines if char is letter or digit.' },
    { label: 'isWhitespace', kind: 'Method', insert: 'isWhitespace(${1:ch})', isSnippet: true, doc: 'Determines if char is white space.' },
    { label: 'toLowerCase', kind: 'Method', insert: 'toLowerCase(${1:ch})', isSnippet: true, doc: 'Converts char argument to lowercase.' },
    { label: 'toUpperCase', kind: 'Method', insert: 'toUpperCase(${1:ch})', isSnippet: true, doc: 'Converts char argument to uppercase.' }
  ]
};

JAVA_CLASS_MEMBERS.ArrayList = JAVA_CLASS_MEMBERS.List;
JAVA_CLASS_MEMBERS.LinkedList = JAVA_CLASS_MEMBERS.List;
JAVA_CLASS_MEMBERS.HashMap = JAVA_CLASS_MEMBERS.Map;
JAVA_CLASS_MEMBERS.TreeMap = JAVA_CLASS_MEMBERS.Map;
JAVA_CLASS_MEMBERS.HashSet = JAVA_CLASS_MEMBERS.Set;
JAVA_CLASS_MEMBERS.TreeSet = JAVA_CLASS_MEMBERS.Set;
JAVA_CLASS_MEMBERS.PriorityQueue = JAVA_CLASS_MEMBERS.Queue;
JAVA_CLASS_MEMBERS.ArrayDeque = JAVA_CLASS_MEMBERS.Queue;

export const JAVA_BUILTINS = [
  { label: 'System.out.println', kind: 'Method', insert: 'System.out.println(${1:value});', isSnippet: true, doc: 'Print line to stdout' },
  { label: 'System.out.print', kind: 'Method', insert: 'System.out.print(${1:value});', isSnippet: true, doc: 'Print to stdout without newline' },
  { label: 'Scanner', kind: 'Class', insert: 'Scanner ${1:sc} = new Scanner(System.in);', isSnippet: true, doc: 'Scanner for stdin parsing' },
  { label: 'BufferedReader', kind: 'Class', insert: 'BufferedReader ${1:br} = new BufferedReader(new InputStreamReader(System.in));', isSnippet: true, doc: 'Fast line-based stdin reader' },
  { label: 'ArrayList', kind: 'Class', insert: 'ArrayList<${1:Integer}> ${2:list} = new ArrayList<>();', isSnippet: true, doc: 'Resizable-array List implementation' },
  { label: 'HashMap', kind: 'Class', insert: 'HashMap<${1:String}, ${2:Integer}> ${3:map} = new HashMap<>();', isSnippet: true, doc: 'Hash table based Map' },
  { label: 'HashSet', kind: 'Class', insert: 'HashSet<${1:Integer}> ${2:set} = new HashSet<>();', isSnippet: true, doc: 'Hash table based Set' },
  { label: 'PriorityQueue', kind: 'Class', insert: 'PriorityQueue<${1:Integer}> ${2:pq} = new PriorityQueue<>();', isSnippet: true, doc: 'Min-heap PriorityQueue' },
  { label: 'ArrayDeque', kind: 'Class', insert: 'ArrayDeque<${1:Integer}> ${2:dq} = new ArrayDeque<>();', isSnippet: true, doc: 'Resizable-array Deque / Queue / Stack' },
  { label: 'StringBuilder', kind: 'Class', insert: 'StringBuilder ${1:sb} = new StringBuilder();', isSnippet: true, doc: 'Mutable sequence of characters' },
  { label: 'Arrays.sort', kind: 'Method', insert: 'Arrays.sort(${1:arr});', isSnippet: true, doc: 'Sorts specified array into ascending order' },
  { label: 'Collections.sort', kind: 'Method', insert: 'Collections.sort(${1:list});', isSnippet: true, doc: 'Sorts specified list into ascending order' },
  { label: 'Integer.parseInt', kind: 'Method', insert: 'Integer.parseInt(${1:s})', isSnippet: true, doc: 'Parse string as int' }
];

export const JAVA_KEYWORDS = [
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char',
  'class', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum',
  'extends', 'final', 'finally', 'float', 'for', 'if', 'implements', 'import',
  'instanceof', 'int', 'interface', 'long', 'new', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'super', 'switch',
  'synchronized', 'this', 'throw', 'throws', 'try', 'void', 'volatile', 'while',
  'true', 'false', 'null', 'String'
];

export const JAVA_SNIPPETS = [
  { label: 'java_main', kind: 'Snippet', insert: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        ${0}\n    }\n}', doc: 'Java Main Class Boilerplate' },
  { label: 'java_fastio', kind: 'Snippet', insert: 'import java.io.*;\nimport java.util.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        ${0}\n    }\n}', doc: 'Java Fast I/O Boilerplate' },
  { label: 'sysout', kind: 'Snippet', insert: 'System.out.println(${1});', doc: 'Print line to System.out' },
  { label: 'for_i', kind: 'Snippet', insert: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    ${0}\n}', doc: 'Indexed for loop' },
  { label: 'for_each', kind: 'Snippet', insert: 'for (${1:int} ${2:x} : ${3:collection}) {\n    ${0}\n}', doc: 'Enhanced for-each loop' }
];

// =============================================================================
// JAVASCRIPT / TYPESCRIPT (Supplemental snippets; TsWorker handles types/members)
// =============================================================================
export const JS_TS_SUPPLEMENTAL = [
  { label: 'console.log', kind: 'Function', insert: 'console.log(${1:value});', doc: 'Log value to console' },
  { label: 'fetch_api', kind: 'Snippet', insert: 'const res = await fetch("${1:url}");\nconst data = await res.json();', doc: 'Async fetch REST API request' },
  { label: 'react_component', kind: 'Snippet', insert: 'import React, { useState } from "react";\n\nexport default function ${1:App}() {\n    const [count, setCount] = useState(0);\n    return (\n        <div>\n            <h1>{count}</h1>\n            <button onClick={() => setCount((c) => c + 1)}>Increment</button>\n        </div>\n    );\n}', doc: 'React Functional Component with State' },
  { label: 'react_useState', kind: 'Snippet', insert: 'const [${1:state}, set${1/(.*)/${1:/capitalize}/}] = useState(${2:initialValue});', doc: 'React useState Hook' },
  { label: 'react_useEffect', kind: 'Snippet', insert: 'useEffect(() => {\n    ${1}\n    return () => {\n        ${2}\n    };\n}, [${3}]);', doc: 'React useEffect Hook' },
  { label: 'async_fn', kind: 'Snippet', insert: 'async function ${1:fetchData}(${2:params}) {\n    try {\n        ${0}\n    } catch (err) {\n        console.error(err);\n    }\n}', doc: 'Async function with try/catch' },
  { label: 'promise_all', kind: 'Snippet', insert: 'const [${1:a}, ${2:b}] = await Promise.all([${3:p1}, ${4:p2}]);', doc: 'Concurrent Promise.all destructuring' },
  { label: 'express_route', kind: 'Snippet', insert: 'app.${1:get}("/${2:path}", async (req, res) => {\n    ${0}\n    res.json({ ok: true });\n});', doc: 'Express route handler' }
];

// =============================================================================
// SQL
// =============================================================================
export const SQL_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM',
  'CREATE TABLE', 'CREATE INDEX', 'ALTER TABLE', 'DROP TABLE', 'PRIMARY KEY', 'FOREIGN KEY',
  'REFERENCES', 'UNIQUE', 'NOT NULL', 'DEFAULT', 'CHECK', 'AUTO_INCREMENT', 'SERIAL', 'AUTOINCREMENT',
  'JOIN', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL OUTER JOIN', 'CROSS JOIN', 'ON', 'USING',
  'GROUP BY', 'HAVING', 'ORDER BY', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'FETCH FIRST',
  'DISTINCT', 'AS', 'WITH', 'UNION', 'UNION ALL', 'INTERSECT', 'EXCEPT',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'LIKE', 'ILIKE', 'IN', 'EXISTS', 'BETWEEN',
  'AND', 'OR', 'NOT', 'NULL', 'IS NULL', 'IS NOT NULL', 'OVER', 'PARTITION BY', 'ROWS BETWEEN'
];

export const SQL_FUNCTIONS = [
  { label: 'COUNT', insert: 'COUNT(${1:*})', signature: 'COUNT(expression)', doc: 'Returns the number of input rows.' },
  { label: 'SUM', insert: 'SUM(${1:col})', signature: 'SUM(expression)', doc: 'Returns the sum of non-null values.' },
  { label: 'AVG', insert: 'AVG(${1:col})', signature: 'AVG(expression)', doc: 'Returns the average (arithmetic mean) of non-null values.' },
  { label: 'MIN', insert: 'MIN(${1:col})', signature: 'MIN(expression)', doc: 'Returns the minimum non-null value.' },
  { label: 'MAX', insert: 'MAX(${1:col})', signature: 'MAX(expression)', doc: 'Returns the maximum non-null value.' },
  { label: 'COALESCE', insert: 'COALESCE(${1:val1}, ${2:fallback})', signature: 'COALESCE(value1, value2, ...)', doc: 'Returns the first non-null argument.' },
  { label: 'NULLIF', insert: 'NULLIF(${1:a}, ${2:b})', signature: 'NULLIF(a, b)', doc: 'Returns NULL if a equals b, otherwise a.' },
  { label: 'CAST', insert: 'CAST(${1:expr} AS ${2:VARCHAR})', signature: 'CAST(expr AS type)', doc: 'Converts expr to target data type.' },
  { label: 'ROW_NUMBER', insert: 'ROW_NUMBER() OVER (PARTITION BY ${1:col} ORDER BY ${2:col})', signature: 'ROW_NUMBER() OVER (...)', doc: 'Sequential row number within partition.' },
  { label: 'RANK', insert: 'RANK() OVER (PARTITION BY ${1:col} ORDER BY ${2:col} DESC)', signature: 'RANK() OVER (...)', doc: 'Rank within partition with gaps for ties.' },
  { label: 'DENSE_RANK', insert: 'DENSE_RANK() OVER (PARTITION BY ${1:col} ORDER BY ${2:col} DESC)', signature: 'DENSE_RANK() OVER (...)', doc: 'Rank within partition without gaps.' },
  { label: 'LAG', insert: 'LAG(${1:col}, ${2:1}) OVER (ORDER BY ${3:col})', signature: 'LAG(value, offset[, default]) OVER (...)', doc: 'Accesses value from a previous row in the partition.' },
  { label: 'LEAD', insert: 'LEAD(${1:col}, ${2:1}) OVER (ORDER BY ${3:col})', signature: 'LEAD(value, offset[, default]) OVER (...)', doc: 'Accesses value from a subsequent row in the partition.' },
  { label: 'LOWER', insert: 'LOWER(${1:str})', doc: 'Converts string to lowercase.' },
  { label: 'UPPER', insert: 'UPPER(${1:str})', doc: 'Converts string to uppercase.' },
  { label: 'TRIM', insert: 'TRIM(${1:str})', doc: 'Removes leading and trailing spaces.' },
  { label: 'SUBSTRING', insert: 'SUBSTRING(${1:str}, ${2:1}, ${3:5})', doc: 'Extracts substring.' },
  { label: 'CONCAT', insert: 'CONCAT(${1:str1}, ${2:str2})', doc: 'Concatenates two or more strings.' },
  { label: 'ROUND', insert: 'ROUND(${1:num}, ${2:2})', doc: 'Rounds number to specified decimals.' },
  { label: 'DATE_TRUNC', insert: 'DATE_TRUNC(\'${1:month}\', ${2:ts})', doc: 'Truncates date/timestamp to specified precision.' },
  { label: 'EXTRACT', insert: 'EXTRACT(${1:YEAR} FROM ${2:ts})', doc: 'Extracts subfield from date/time.' }
];

export const SQL_SNIPPETS = [
  { label: 'select_all', kind: 'Snippet', insert: 'SELECT *\nFROM ${1:table_name}\nWHERE ${2:condition};', doc: 'Standard SELECT query' },
  { label: 'cte_query', kind: 'Snippet', insert: 'WITH ${1:cte_name} AS (\n    SELECT ${2:*}\n    FROM ${3:table_name}\n    WHERE ${4:condition}\n)\nSELECT *\nFROM ${1:cte_name};', doc: 'Common Table Expression (CTE)' },
  { label: 'create_table', kind: 'Snippet', insert: 'CREATE TABLE ${1:table_name} (\n    id INT PRIMARY KEY,\n    ${2:name} VARCHAR(100) NOT NULL\n);', doc: 'CREATE TABLE DDL snippet' },
  { label: 'window_over', kind: 'Snippet', insert: 'OVER (PARTITION BY ${1:group_col} ORDER BY ${2:sort_col} ${3:DESC})', doc: 'Window function OVER clause' }
];

// =============================================================================
// GO
// =============================================================================
export const GO_PACKAGES = {
  fmt: [
    { label: 'Println', kind: 'Function', insert: 'Println(${1:a})', isSnippet: true, signature: 'func Println(a ...any) (n int, err error)', doc: 'Formats and writes to standard output with newline.' },
    { label: 'Printf', kind: 'Function', insert: 'Printf("${1:%v}\\n", ${2:a})', isSnippet: true, signature: 'func Printf(format string, a ...any) (n int, err error)', doc: 'Formats according to format specifier and writes to stdout.' },
    { label: 'Sprintf', kind: 'Function', insert: 'Sprintf("${1:%v}", ${2:a})', isSnippet: true, signature: 'func Sprintf(format string, a ...any) string', doc: 'Formats according to format specifier and returns string.' },
    { label: 'Scan', kind: 'Function', insert: 'Scan(&${1:a})', isSnippet: true, doc: 'Scans text read from standard input.' },
    { label: 'Scanln', kind: 'Function', insert: 'Scanln(&${1:a})', isSnippet: true, doc: 'Scans text stopping at a newline.' },
    { label: 'Errorf', kind: 'Function', insert: 'Errorf("${1:error: %w}", ${2:err})', isSnippet: true, doc: 'Formats according to format specifier and returns an error.' }
  ],
  strings: [
    { label: 'Split', kind: 'Function', insert: 'Split(${1:s}, "${2:,}")', isSnippet: true, doc: 'Slices s into all substrings separated by sep.' },
    { label: 'Join', kind: 'Function', insert: 'Join(${1:elems}, "${2:,}")', isSnippet: true, doc: 'Concatenates elements of slice into a single string.' },
    { label: 'Contains', kind: 'Function', insert: 'Contains(${1:s}, "${2:substr}")', isSnippet: true, doc: 'Reports whether substr is within s.' },
    { label: 'HasPrefix', kind: 'Function', insert: 'HasPrefix(${1:s}, "${2:prefix}")', isSnippet: true, doc: 'Tests whether s begins with prefix.' },
    { label: 'HasSuffix', kind: 'Function', insert: 'HasSuffix(${1:s}, "${2:suffix}")', isSnippet: true, doc: 'Tests whether s ends with suffix.' },
    { label: 'TrimSpace', kind: 'Function', insert: 'TrimSpace(${1:s})', isSnippet: true, doc: 'Returns a slice of s with all leading and trailing white space removed.' },
    { label: 'ReplaceAll', kind: 'Function', insert: 'ReplaceAll(${1:s}, "${2:old}", "${3:new}")', isSnippet: true, doc: 'Returns a copy of s with all non-overlapping instances of old replaced.' },
    { label: 'ToLower', kind: 'Function', insert: 'ToLower(${1:s})', isSnippet: true, doc: 'Returns s with all Unicode letters mapped to lower case.' },
    { label: 'ToUpper', kind: 'Function', insert: 'ToUpper(${1:s})', isSnippet: true, doc: 'Returns s with all Unicode letters mapped to upper case.' },
    { label: 'Builder', kind: 'Class', doc: 'Efficiently builds strings using Write methods.' }
  ],
  strconv: [
    { label: 'Atoi', kind: 'Function', insert: 'Atoi(${1:s})', isSnippet: true, doc: 'Convert string to int.' },
    { label: 'Itoa', kind: 'Function', insert: 'Itoa(${1:i})', isSnippet: true, doc: 'Convert int to string.' },
    { label: 'ParseInt', kind: 'Function', insert: 'ParseInt(${1:s}, 10, 64)', isSnippet: true, doc: 'Interprets string s in the given base and bit size.' },
    { label: 'ParseFloat', kind: 'Function', insert: 'ParseFloat(${1:s}, 64)', isSnippet: true, doc: 'Converts string s to floating-point number.' }
  ],
  sort: [
    { label: 'Ints', kind: 'Function', insert: 'Ints(${1:x})', isSnippet: true, doc: 'Sorts a slice of ints in increasing order.' },
    { label: 'Strings', kind: 'Function', insert: 'Strings(${1:x})', isSnippet: true, doc: 'Sorts a slice of strings in increasing order.' },
    { label: 'Slice', kind: 'Function', insert: 'Slice(${1:x}, func(i, j int) bool {\n    return ${1:x}[i] < ${1:x}[j]\n})', isSnippet: true, doc: 'Sorts slice x given the provided less function.' },
    { label: 'SearchInts', kind: 'Function', insert: 'SearchInts(${1:a}, ${2:x})', isSnippet: true, doc: 'Searches for x in a sorted slice of ints.' }
  ],
  slices: [
    { label: 'Sort', kind: 'Function', insert: 'Sort(${1:x})', isSnippet: true, doc: 'Sorts a slice of any ordered type in ascending order.' },
    { label: 'SortFunc', kind: 'Function', insert: 'SortFunc(${1:x}, func(a, b ${2:int}) int { return cmp.Compare(a, b) })', isSnippet: true, doc: 'Sorts slice using comparison function.' },
    { label: 'Reverse', kind: 'Function', insert: 'Reverse(${1:s})', isSnippet: true, doc: 'Reverses elements of slice in place.' },
    { label: 'Contains', kind: 'Function', insert: 'Contains(${1:s}, ${2:v})', isSnippet: true, doc: 'Reports whether v is present in s.' }
  ],
  math: [
    { label: 'Max', kind: 'Function', insert: 'Max(${1:x}, ${2:y})', isSnippet: true, doc: 'Returns the larger of x or y (float64).' },
    { label: 'Min', kind: 'Function', insert: 'Min(${1:x}, ${2:y})', isSnippet: true, doc: 'Returns the smaller of x or y (float64).' },
    { label: 'Abs', kind: 'Function', insert: 'Abs(${1:x})', isSnippet: true, doc: 'Returns the absolute value of x (float64).' },
    { label: 'Sqrt', kind: 'Function', insert: 'Sqrt(${1:x})', isSnippet: true, doc: 'Returns the square root of x.' },
    { label: 'Pow', kind: 'Function', insert: 'Pow(${1:x}, ${2:y})', isSnippet: true, doc: 'Returns x**y.' },
    { label: 'MaxInt', kind: 'Constant', doc: 'Maximum value for int.' },
    { label: 'MinInt', kind: 'Constant', doc: 'Minimum value for int.' }
  ],
  os: [
    { label: 'Stdin', kind: 'Variable', doc: 'Standard input file descriptor.' },
    { label: 'Stdout', kind: 'Variable', doc: 'Standard output file descriptor.' },
    { label: 'ReadFile', kind: 'Function', insert: 'ReadFile("${1:filename}")', isSnippet: true, doc: 'Reads the named file and returns its contents.' },
    { label: 'WriteFile', kind: 'Function', insert: 'WriteFile("${1:filename}", ${2:data}, 0644)', isSnippet: true, doc: 'Writes data to the named file.' },
    { label: 'Exit', kind: 'Function', insert: 'Exit(${1:1})', isSnippet: true, doc: 'Causes current program to exit with given status code.' },
    { label: 'Getenv', kind: 'Function', insert: 'Getenv("${1:KEY}")', isSnippet: true, doc: 'Retrieves value of environment variable.' }
  ],
  bufio: [
    { label: 'NewReader', kind: 'Function', insert: 'NewReader(${1:os.Stdin})', isSnippet: true, doc: 'Returns a new Reader whose buffer has default size.' },
    { label: 'NewScanner', kind: 'Function', insert: 'NewScanner(${1:os.Stdin})', isSnippet: true, doc: 'Returns a new Scanner to read from r.' },
    { label: 'NewWriter', kind: 'Function', insert: 'NewWriter(${1:os.Stdout})', isSnippet: true, doc: 'Returns a new Writer whose buffer has default size.' }
  ],
  json: [
    { label: 'Marshal', kind: 'Function', insert: 'Marshal(${1:v})', isSnippet: true, doc: 'Returns the JSON encoding of v.' },
    { label: 'Unmarshal', kind: 'Function', insert: 'Unmarshal(${1:data}, &${2:v})', isSnippet: true, doc: 'Parses the JSON-encoded data and stores in v.' }
  ],
  sync: [
    { label: 'WaitGroup', kind: 'Class', doc: 'Waits for a collection of goroutines to finish.' },
    { label: 'Mutex', kind: 'Class', doc: 'Mutual exclusion lock.' }
  ]
};

export const GO_BUILTINS = [
  { label: 'make', kind: 'Function', insert: 'make(${1:[]int}, ${2:0})', isSnippet: true, signature: 'func make(t Type, size ...IntegerType) Type', doc: 'Allocates and initializes a slice, map, or chan.' },
  { label: 'append', kind: 'Function', insert: 'append(${1:slice}, ${2:elem})', isSnippet: true, signature: 'func append(slice []Type, elems ...Type) []Type', doc: 'Appends elements to the end of a slice.' },
  { label: 'len', kind: 'Function', insert: 'len(${1:v})', isSnippet: true, signature: 'func len(v Type) int', doc: 'Returns the length of v.' },
  { label: 'cap', kind: 'Function', insert: 'cap(${1:v})', isSnippet: true, signature: 'func cap(v Type) int', doc: 'Returns the capacity of v.' },
  { label: 'copy', kind: 'Function', insert: 'copy(${1:dst}, ${2:src})', isSnippet: true, doc: 'Copies elements from src slice into dst slice.' },
  { label: 'delete', kind: 'Function', insert: 'delete(${1:m}, ${2:key})', isSnippet: true, doc: 'Deletes element with specified key from map.' },
  { label: 'min', kind: 'Function', insert: 'min(${1:x}, ${2:y})', isSnippet: true, doc: 'Returns smallest value (Go 1.21+).' },
  { label: 'max', kind: 'Function', insert: 'max(${1:x}, ${2:y})', isSnippet: true, doc: 'Returns largest value (Go 1.21+).' },
  { label: 'clear', kind: 'Function', insert: 'clear(${1:m})', isSnippet: true, doc: 'Deletes all elements from map or zeroes slice (Go 1.21+).' },
  { label: 'panic', kind: 'Function', insert: 'panic(${1:v})', isSnippet: true, doc: 'Stops normal execution of current goroutine.' },
  { label: 'fmt.Println', kind: 'Function', insert: 'fmt.Println(${1:value})', isSnippet: true, doc: 'Formats and writes to stdout with newline.' },
  { label: 'fmt.Printf', kind: 'Function', insert: 'fmt.Printf("${1:%v}\\n", ${2:val})', isSnippet: true, doc: 'Formatted print to stdout.' }
];

export const GO_KEYWORDS = [
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
  'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface',
  'map', 'package', 'range', 'return', 'select', 'struct', 'switch', 'type',
  'var', 'true', 'false', 'nil', 'iota', 'int', 'int64', 'float64', 'string', 'bool', 'byte', 'rune', 'error'
];

export const GO_SNIPPETS = [
  { label: 'go_main', kind: 'Snippet', insert: 'package main\n\nimport (\n    "fmt"\n)\n\nfunc main() {\n    ${0}\n}', doc: 'Go Main Application Boilerplate' },
  { label: 'for_range', kind: 'Snippet', insert: 'for ${1:i}, ${2:v} := range ${3:slice} {\n    ${0}\n}', doc: 'Go range loop' },
  { label: 'if_err', kind: 'Snippet', insert: 'if err != nil {\n    ${0:return err}\n}', doc: 'Idiomatic Go error check' },
  { label: 'func_def', kind: 'Snippet', insert: 'func ${1:name}(${2:params}) ${3:int} {\n    ${0}\n}', doc: 'Go function declaration' },
  { label: 'struct_def', kind: 'Snippet', insert: 'type ${1:Name} struct {\n    ${2:Field} ${3:int}\n}', doc: 'Go struct definition' }
];

// =============================================================================
// RUST
// =============================================================================
export const RUST_METHODS = [
  { label: 'iter', kind: 'Method', insert: 'iter()', doc: 'Returns an iterator over references.' },
  { label: 'into_iter', kind: 'Method', insert: 'into_iter()', doc: 'Consumes collection and returns owned iterator.' },
  { label: 'iter_mut', kind: 'Method', insert: 'iter_mut()', doc: 'Returns an iterator over mutable references.' },
  { label: 'map', kind: 'Method', insert: 'map(|${1:x}| ${2:x})', isSnippet: true, doc: 'Transforms each item in iterator.' },
  { label: 'filter', kind: 'Method', insert: 'filter(|${1:x}| ${2:true})', isSnippet: true, doc: 'Yields items matching predicate.' },
  { label: 'collect', kind: 'Method', insert: 'collect::<Vec<${1:_}>>()', isSnippet: true, doc: 'Transforms iterator into a collection.' },
  { label: 'fold', kind: 'Method', insert: 'fold(${1:0}, |${2:acc}, ${3:x}| ${4:acc + x})', isSnippet: true, doc: 'Folds every element into an accumulator.' },
  { label: 'enumerate', kind: 'Method', insert: 'enumerate()', doc: 'Yields (index, value) pairs.' },
  { label: 'zip', kind: 'Method', insert: 'zip(${1:other})', isSnippet: true, doc: 'Zips up two iterators into pairs.' },
  { label: 'push', kind: 'Method', insert: 'push(${1:val});', isSnippet: true, doc: 'Appends element to Vec or String.' },
  { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Removes and returns last element as Option.' },
  { label: 'len', kind: 'Method', insert: 'len()', doc: 'Returns number of elements.' },
  { label: 'is_empty', kind: 'Method', insert: 'is_empty()', doc: 'Returns true if length is 0.' },
  { label: 'contains', kind: 'Method', insert: 'contains(&${1:val})', isSnippet: true, doc: 'Returns true if collection contains item.' },
  { label: 'insert', kind: 'Method', insert: 'insert(${1:key}, ${2:val})', isSnippet: true, doc: 'Inserts key-value pair or element.' },
  { label: 'get', kind: 'Method', insert: 'get(&${1:key})', isSnippet: true, doc: 'Returns Option reference to value.' },
  { label: 'entry', kind: 'Method', insert: 'entry(${1:key}).or_insert(${2:0})', isSnippet: true, doc: 'Gets entry in HashMap/BTreeMap for in-place manipulation.' },
  { label: 'sort', kind: 'Method', insert: 'sort();', doc: 'Sorts slice in ascending order.' },
  { label: 'sort_unstable', kind: 'Method', insert: 'sort_unstable();', doc: 'Fast unstable sort.' },
  { label: 'reverse', kind: 'Method', insert: 'reverse();', doc: 'Reverses order of elements in slice.' },
  { label: 'unwrap', kind: 'Method', insert: 'unwrap()', doc: 'Returns contained Some/Ok value or panics.' },
  { label: 'unwrap_or', kind: 'Method', insert: 'unwrap_or(${1:default})', isSnippet: true, doc: 'Returns contained value or provided default.' },
  { label: 'expect', kind: 'Method', insert: 'expect("${1:msg}")', isSnippet: true, doc: 'Unwraps with custom panic message.' },
  { label: 'clone', kind: 'Method', insert: 'clone()', doc: 'Returns a duplicate of the value.' },
  { label: 'to_string', kind: 'Method', insert: 'to_string()', doc: 'Converts value to owned String.' },
  { label: 'parse', kind: 'Method', insert: 'parse::<${1:i32}>()', isSnippet: true, doc: 'Parses string slice into another type.' },
  { label: 'trim', kind: 'Method', insert: 'trim()', doc: 'Returns string slice with leading and trailing whitespace removed.' },
  { label: 'split_whitespace', kind: 'Method', insert: 'split_whitespace()', doc: 'Splits string slice by whitespace.' },
  { label: 'chars', kind: 'Method', insert: 'chars()', doc: 'Returns iterator over chars of a string slice.' },
  { label: 'bytes', kind: 'Method', insert: 'bytes()', doc: 'Returns iterator over bytes of a string slice.' }
];

export const RUST_BUILTINS = [
  { label: 'println!', kind: 'Function', insert: 'println!("{}", ${1:val});', isSnippet: true, signature: 'println!(fmt, ...)', doc: 'Prints to standard output, with a newline.' },
  { label: 'print!', kind: 'Function', insert: 'print!("{}", ${1:val});', isSnippet: true, doc: 'Prints to standard output.' },
  { label: 'eprintln!', kind: 'Function', insert: 'eprintln!("{}", ${1:err});', isSnippet: true, doc: 'Prints to standard error, with a newline.' },
  { label: 'format!', kind: 'Function', insert: 'format!("{}", ${1:val})', isSnippet: true, doc: 'Creates a String using interpolation of runtime expressions.' },
  { label: 'vec!', kind: 'Function', insert: 'vec![${1}]', isSnippet: true, doc: 'Creates a Vec containing the arguments.' },
  { label: 'panic!', kind: 'Function', insert: 'panic!("${1:message}");', isSnippet: true, doc: 'Panics the current thread.' },
  { label: 'assert_eq!', kind: 'Function', insert: 'assert_eq!(${1:left}, ${2:right});', isSnippet: true, doc: 'Asserts that two expressions are equal.' },
  { label: 'Vec::new', kind: 'Function', insert: 'Vec::new()', doc: 'Constructs a new, empty Vec<T>.' },
  { label: 'Vec::with_capacity', kind: 'Function', insert: 'Vec::with_capacity(${1:n})', isSnippet: true, doc: 'Constructs a new, empty Vec<T> with at least the specified capacity.' },
  { label: 'String::new', kind: 'Function', insert: 'String::new()', doc: 'Creates a new empty String.' },
  { label: 'String::from', kind: 'Function', insert: 'String::from("${1:text}")', isSnippet: true, doc: 'Converts &str into String.' },
  { label: 'HashMap::new', kind: 'Function', insert: 'HashMap::new()', doc: 'Creates an empty HashMap.' },
  { label: 'HashSet::new', kind: 'Function', insert: 'HashSet::new()', doc: 'Creates an empty HashSet.' },
  { label: 'VecDeque::new', kind: 'Function', insert: 'VecDeque::new()', doc: 'Creates an empty deque.' },
  { label: 'BinaryHeap::new', kind: 'Function', insert: 'BinaryHeap::new()', doc: 'Creates an empty BinaryHeap (max-heap).' }
];

export const RUST_KEYWORDS = [
  'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else',
  'enum', 'extern', 'false', 'fn', 'for', 'if', 'impl', 'in', 'let', 'loop',
  'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self',
  'static', 'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while',
  'i32', 'i64', 'u32', 'u64', 'usize', 'isize', 'f64', 'bool', 'char', 'str', 'String', 'Vec', 'Option', 'Result', 'Some', 'None', 'Ok', 'Err'
];

export const RUST_SNIPPETS = [
  { label: 'rust_main', kind: 'Snippet', insert: 'fn main() {\n    ${0}\n}', doc: 'Rust Main Function Boilerplate' },
  { label: 'rust_fastio', kind: 'Snippet', insert: 'use std::io::{self, Read};\n\nfn main() {\n    let mut input = String::new();\n    io::stdin().read_to_string(&mut input).unwrap();\n    let mut iter = input.split_whitespace();\n    ${0}\n}', doc: 'Rust Stdin Token Reader Boilerplate' },
  { label: 'match_expr', kind: 'Snippet', insert: 'match ${1:expr} {\n    ${2:Some(val)} => ${3:val},\n    ${4:None} => ${0},\n}', doc: 'Rust match pattern block' },
  { label: 'impl_struct', kind: 'Snippet', insert: 'struct ${1:Name} {\n    ${2:field}: ${3:i32},\n}\n\nimpl ${1:Name} {\n    fn new(${2:field}: ${3:i32}) -> Self {\n        Self { ${2:field} }\n    }\n}', doc: 'Rust struct + impl block' }
];

// =============================================================================
// PHP
// =============================================================================
export const PHP_BUILTINS = [
  { label: 'echo', kind: 'Keyword', insert: 'echo ${1:$var} . "\\n";', isSnippet: true, doc: 'Output one or more strings' },
  { label: 'print_r', kind: 'Function', insert: 'print_r(${1:$var});', isSnippet: true, signature: 'print_r(mixed $value, bool $return = false)', doc: 'Prints human-readable information about a variable' },
  { label: 'var_dump', kind: 'Function', insert: 'var_dump(${1:$var});', isSnippet: true, signature: 'var_dump(mixed ...$values)', doc: 'Dumps information about a variable' },
  { label: 'isset', kind: 'Function', insert: 'isset(${1:$var})', isSnippet: true, doc: 'Determine if a variable is declared and is different than null' },
  { label: 'empty', kind: 'Function', insert: 'empty(${1:$var})', isSnippet: true, doc: 'Determine whether a variable is empty' },
  { label: 'count', kind: 'Function', insert: 'count(${1:$array})', isSnippet: true, signature: 'count(Countable|array $value)', doc: 'Counts all elements in an array or Countable object' },
  { label: 'array_push', kind: 'Function', insert: 'array_push(${1:$array}, ${2:$value});', isSnippet: true, doc: 'Push one or more elements onto the end of array' },
  { label: 'array_pop', kind: 'Function', insert: 'array_pop(${1:$array})', isSnippet: true, doc: 'Pop the element off the end of array' },
  { label: 'array_map', kind: 'Function', insert: 'array_map(fn($x) => ${1:$x}, ${2:$array})', isSnippet: true, doc: 'Applies the callback to the elements of the given arrays' },
  { label: 'array_filter', kind: 'Function', insert: 'array_filter(${1:$array}, fn($x) => ${2:true})', isSnippet: true, doc: 'Filters elements of an array using a callback function' },
  { label: 'array_reduce', kind: 'Function', insert: 'array_reduce(${1:$array}, fn($carry, $item) => ${2:$carry + $item}, ${3:0})', isSnippet: true, doc: 'Iteratively reduce array to a single value' },
  { label: 'array_merge', kind: 'Function', insert: 'array_merge(${1:$arr1}, ${2:$arr2})', isSnippet: true, doc: 'Merge one or more arrays' },
  { label: 'array_keys', kind: 'Function', insert: 'array_keys(${1:$array})', isSnippet: true, doc: 'Return all the keys of an array' },
  { label: 'array_values', kind: 'Function', insert: 'array_values(${1:$array})', isSnippet: true, doc: 'Return all the values of an array' },
  { label: 'in_array', kind: 'Function', insert: 'in_array(${1:$needle}, ${2:$haystack}, true)', isSnippet: true, doc: 'Checks if a value exists in an array' },
  { label: 'array_key_exists', kind: 'Function', insert: 'array_key_exists(${1:$key}, ${2:$array})', isSnippet: true, doc: 'Checks if the given key or index exists in the array' },
  { label: 'sort', kind: 'Function', insert: 'sort(${1:$array});', isSnippet: true, doc: 'Sort an array in ascending order' },
  { label: 'usort', kind: 'Function', insert: 'usort(${1:$array}, fn($a, $b) => $a <=> $b);', isSnippet: true, doc: 'Sort an array by values using a user-defined comparison function' },
  { label: 'explode', kind: 'Function', insert: 'explode("${1: }", ${2:$string})', isSnippet: true, doc: 'Split a string by a string' },
  { label: 'implode', kind: 'Function', insert: 'implode("${1:, }", ${2:$array})', isSnippet: true, doc: 'Join array elements with a string' },
  { label: 'strlen', kind: 'Function', insert: 'strlen(${1:$string})', isSnippet: true, doc: 'Get string length' },
  { label: 'substr', kind: 'Function', insert: 'substr(${1:$string}, ${2:0}, ${3:len})', isSnippet: true, doc: 'Return part of a string' },
  { label: 'strpos', kind: 'Function', insert: 'strpos(${1:$haystack}, ${2:$needle})', isSnippet: true, doc: 'Find position of first occurrence of substring' },
  { label: 'str_replace', kind: 'Function', insert: 'str_replace("${1:search}", "${2:replace}", ${3:$subject})', isSnippet: true, doc: 'Replace all occurrences of the search string' },
  { label: 'str_contains', kind: 'Function', insert: 'str_contains(${1:$haystack}, "${2:needle}")', isSnippet: true, doc: 'Determine if a string contains a given substring' },
  { label: 'trim', kind: 'Function', insert: 'trim(${1:$string})', isSnippet: true, doc: 'Strip whitespace from the beginning and end of a string' },
  { label: 'strtolower', kind: 'Function', insert: 'strtolower(${1:$string})', isSnippet: true, doc: 'Make a string lowercase' },
  { label: 'strtoupper', kind: 'Function', insert: 'strtoupper(${1:$string})', isSnippet: true, doc: 'Make a string uppercase' },
  { label: 'json_encode', kind: 'Function', insert: 'json_encode(${1:$value})', isSnippet: true, doc: 'Returns the JSON representation of a value' },
  { label: 'json_decode', kind: 'Function', insert: 'json_decode(${1:$json}, true)', isSnippet: true, doc: 'Decodes a JSON string' },
  { label: 'preg_match', kind: 'Function', insert: 'preg_match("/${1:pattern}/", ${2:$subject}, $matches)', isSnippet: true, doc: 'Perform a regular expression match' }
];

export const PHP_SNIPPETS = [
  { label: 'php_main', kind: 'Snippet', insert: '<?php\n\nfunction main(): void {\n    ${0}\n}\n\nmain();\n', doc: 'PHP Main Script Boilerplate' },
  { label: 'foreach_kv', kind: 'Snippet', insert: 'foreach (${1:$array} as ${2:$key} => ${3:$value}) {\n    ${0}\n}', doc: 'PHP foreach key => value loop' },
  { label: 'class_def', kind: 'Snippet', insert: 'class ${1:MyClass} {\n    public function __construct(${2}) {\n        ${0}\n    }\n}', doc: 'PHP class definition' }
];

// =============================================================================
// RUBY
// =============================================================================
export const RUBY_ITEMS = [
  { label: 'puts', kind: 'Function', insert: 'puts ${1:value}', isSnippet: true, doc: 'Prints string to stdout with newline' },
  { label: 'print', kind: 'Function', insert: 'print ${1:value}', isSnippet: true, doc: 'Prints string to stdout without newline' },
  { label: 'p', kind: 'Function', insert: 'p ${1:obj}', isSnippet: true, doc: 'Inspects and prints object' },
  { label: 'gets.chomp', kind: 'Function', insert: 'gets.chomp', doc: 'Read line from stdin without trailing newline' },
  { label: 'each', kind: 'Method', insert: 'each do |${1:item}|\n    ${2}\nend', isSnippet: true, doc: 'Ruby each iterator block' },
  { label: 'map', kind: 'Method', insert: 'map { |${1:x}| ${2:x} }', isSnippet: true, doc: 'Transform elements into new array' },
  { label: 'select', kind: 'Method', insert: 'select { |${1:x}| ${2:true} }', isSnippet: true, doc: 'Filter elements matching block' },
  { label: 'reject', kind: 'Method', insert: 'reject { |${1:x}| ${2:false} }', isSnippet: true, doc: 'Filter elements not matching block' },
  { label: 'reduce', kind: 'Method', insert: 'reduce(${1:0}) { |${2:acc}, ${3:x}| ${4:acc + x} }', isSnippet: true, doc: 'Reduce collection using accumulator' },
  { label: 'each_with_index', kind: 'Method', insert: 'each_with_index do |${1:item}, ${2:idx}|\n    ${3}\nend', isSnippet: true, doc: 'Iterate with element and index' },
  { label: 'sort_by', kind: 'Method', insert: 'sort_by { |${1:x}| ${2:x} }', isSnippet: true, doc: 'Sort by key expression' },
  { label: 'group_by', kind: 'Method', insert: 'group_by { |${1:x}| ${2:x} }', isSnippet: true, doc: 'Group into Hash by block result' },
  { label: 'any?', kind: 'Method', insert: 'any? { |${1:x}| ${2:true} }', isSnippet: true, doc: 'Check if any element satisfies condition' },
  { label: 'all?', kind: 'Method', insert: 'all? { |${1:x}| ${2:true} }', isSnippet: true, doc: 'Check if all elements satisfy condition' },
  { label: 'include?', kind: 'Method', insert: 'include?(${1:val})', isSnippet: true, doc: 'Check membership' },
  { label: 'empty?', kind: 'Method', insert: 'empty?', doc: 'Check if empty' },
  { label: 'length', kind: 'Method', insert: 'length', doc: 'Length of string or collection' },
  { label: 'split', kind: 'Method', insert: 'split("${1: }")', isSnippet: true, doc: 'Split string into array' },
  { label: 'join', kind: 'Method', insert: 'join("${1:, }")', isSnippet: true, doc: 'Join array elements into string' },
  { label: 'to_i', kind: 'Method', insert: 'to_i', doc: 'Convert to Integer' },
  { label: 'to_f', kind: 'Method', insert: 'to_f', doc: 'Convert to Float' },
  { label: 'to_s', kind: 'Method', insert: 'to_s', doc: 'Convert to String' },
  { label: 'ruby_main', kind: 'Snippet', insert: 'def main\n    ${0}\nend\n\nmain\n', isSnippet: true, doc: 'Ruby Main Script Boilerplate' },
  { label: 'class_def', kind: 'Snippet', insert: 'class ${1:MyClass}\n    def initialize(${2:args})\n        ${0}\n    end\nend', isSnippet: true, doc: 'Ruby class definition' }
];

// =============================================================================
// R
// =============================================================================
export const R_ITEMS = [
  { label: 'c', kind: 'Function', insert: 'c(${1})', isSnippet: true, signature: 'c(...)', doc: 'Combine values into a vector or list' },
  { label: 'list', kind: 'Function', insert: 'list(${1})', isSnippet: true, doc: 'Construct a list' },
  { label: 'data.frame', kind: 'Function', insert: 'data.frame(${1})', isSnippet: true, signature: 'data.frame(..., row.names = NULL)', doc: 'Create data frame' },
  { label: 'matrix', kind: 'Function', insert: 'matrix(${1:data}, nrow = ${2:2}, ncol = ${3:2})', isSnippet: true, doc: 'Create a matrix from data' },
  { label: 'factor', kind: 'Function', insert: 'factor(${1:x})', isSnippet: true, doc: 'Encode vector as a factor (category)' },
  { label: 'seq', kind: 'Function', insert: 'seq(${1:1}, ${2:10}, by = ${3:1})', isSnippet: true, doc: 'Sequence generation' },
  { label: 'rep', kind: 'Function', insert: 'rep(${1:x}, times = ${2:3})', isSnippet: true, doc: 'Replicate elements of vectors and lists' },
  { label: 'length', kind: 'Function', insert: 'length(${1:x})', isSnippet: true, doc: 'Length of an object' },
  { label: 'nrow', kind: 'Function', insert: 'nrow(${1:df})', isSnippet: true, doc: 'Number of rows' },
  { label: 'ncol', kind: 'Function', insert: 'ncol(${1:df})', isSnippet: true, doc: 'Number of columns' },
  { label: 'dim', kind: 'Function', insert: 'dim(${1:x})', isSnippet: true, doc: 'Dimensions of an object' },
  { label: 'head', kind: 'Function', insert: 'head(${1:df}, ${2:6})', isSnippet: true, doc: 'Return first parts of an object' },
  { label: 'tail', kind: 'Function', insert: 'tail(${1:df}, ${2:6})', isSnippet: true, doc: 'Return last parts of an object' },
  { label: 'str', kind: 'Function', insert: 'str(${1:obj})', isSnippet: true, doc: 'Compactly display structure of an R object' },
  { label: 'summary', kind: 'Function', insert: 'summary(${1:df})', isSnippet: true, signature: 'summary(object)', doc: 'Object summaries' },
  { label: 'mean', kind: 'Function', insert: 'mean(${1:x}, na.rm = TRUE)', isSnippet: true, signature: 'mean(x, trim = 0, na.rm = FALSE)', doc: 'Arithmetic mean' },
  { label: 'median', kind: 'Function', insert: 'median(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Median value' },
  { label: 'sd', kind: 'Function', insert: 'sd(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Standard deviation' },
  { label: 'var', kind: 'Function', insert: 'var(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Variance' },
  { label: 'sum', kind: 'Function', insert: 'sum(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Sum of vector elements' },
  { label: 'min', kind: 'Function', insert: 'min(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Minimum value' },
  { label: 'max', kind: 'Function', insert: 'max(${1:x}, na.rm = TRUE)', isSnippet: true, doc: 'Maximum value' },
  { label: 'cor', kind: 'Function', insert: 'cor(${1:x}, ${2:y})', isSnippet: true, doc: 'Correlation between x and y' },
  { label: 'read.csv', kind: 'Function', insert: 'read.csv("${1:data.csv}")', isSnippet: true, signature: 'read.csv(file, header = TRUE, sep = ",")', doc: 'Read CSV into data frame' },
  { label: 'write.csv', kind: 'Function', insert: 'write.csv(${1:df}, "${2:out.csv}", row.names = FALSE)', isSnippet: true, doc: 'Write data frame to CSV' },
  { label: 'subset', kind: 'Function', insert: 'subset(${1:df}, ${2:condition})', isSnippet: true, doc: 'Subsetting vectors, matrices and data frames' },
  { label: 'apply', kind: 'Function', insert: 'apply(${1:X}, ${2:1}, ${3:mean})', isSnippet: true, doc: 'Apply functions over array margins' },
  { label: 'lapply', kind: 'Function', insert: 'lapply(${1:X}, ${2:func})', isSnippet: true, doc: 'Apply a function over a list or vector (returns list)' },
  { label: 'sapply', kind: 'Function', insert: 'sapply(${1:X}, ${2:func})', isSnippet: true, doc: 'Apply a function over a list or vector (simplified)' },
  { label: 'ifelse', kind: 'Function', insert: 'ifelse(${1:test}, ${2:yes}, ${3:no})', isSnippet: true, doc: 'Conditional element selection' },
  { label: 'na.omit', kind: 'Function', insert: 'na.omit(${1:df})', isSnippet: true, doc: 'Handle missing values by omitting NAs' },
  { label: 'table', kind: 'Function', insert: 'table(${1:x})', isSnippet: true, doc: 'Cross tabulation and table creation' },
  { label: 'plot', kind: 'Function', insert: 'plot(${1:x}, ${2:y})', isSnippet: true, signature: 'plot(x, y, ...)', doc: 'Generic X-Y plotting' },
  { label: 'hist', kind: 'Function', insert: 'hist(${1:x})', isSnippet: true, doc: 'Histogram' },
  { label: 'boxplot', kind: 'Function', insert: 'boxplot(${1:x})', isSnippet: true, doc: 'Box plots' },
  { label: 'lm', kind: 'Function', insert: 'lm(${1:y} ~ ${2:x}, data = ${3:df})', isSnippet: true, signature: 'lm(formula, data)', doc: 'Fit linear models' },
  { label: 'glm', kind: 'Function', insert: 'glm(${1:y} ~ ${2:x}, data = ${3:df}, family = binomial())', isSnippet: true, doc: 'Fit generalized linear models' },
  { label: 'predict', kind: 'Function', insert: 'predict(${1:model}, newdata = ${2:test_df})', isSnippet: true, doc: 'Model predictions' },
  { label: 't.test', kind: 'Function', insert: 't.test(${1:x}, ${2:y})', isSnippet: true, doc: 'Student t-test' },
  { label: 'library', kind: 'Function', insert: 'library(${1:ggplot2})', isSnippet: true, doc: 'Load and attach add-on package' },
  { label: 'ggplot', kind: 'Function', insert: 'ggplot(${1:df}, aes(x = ${2:x}, y = ${3:y})) + geom_point()', isSnippet: true, doc: 'Create a new ggplot' },
  { label: 'r_func', kind: 'Snippet', insert: '${1:my_func} <- function(${2:x}) {\n    ${0}\n}', isSnippet: true, doc: 'R function definition' },
  { label: 'r_for', kind: 'Snippet', insert: 'for (${1:i} in ${2:1:n}) {\n    ${0}\n}', isSnippet: true, doc: 'R for loop' }
];

// =============================================================================
// SHELL / BASH
// =============================================================================
export const SHELL_ITEMS = [
  { label: 'echo', kind: 'Function', insert: 'echo "${1:message}"', isSnippet: true, doc: 'Print message to stdout' },
  { label: 'printf', kind: 'Function', insert: 'printf "${1:%s\\n}" "${2:$var}"', isSnippet: true, doc: 'Format and print data' },
  { label: 'read', kind: 'Function', insert: 'read -r ${1:VAR_NAME}', isSnippet: true, doc: 'Read line from stdin' },
  { label: 'grep', kind: 'Function', insert: 'grep -E "${1:pattern}" ${2:file}', isSnippet: true, doc: 'Search file for lines matching regex' },
  { label: 'awk', kind: 'Function', insert: "awk '{print $1}' ${1:file}", isSnippet: true, doc: 'Pattern scanning and processing language' },
  { label: 'sed', kind: 'Function', insert: 'sed "s/${1:find}/${2:replace}/g" ${3:file}', isSnippet: true, doc: 'Stream editor for filtering and transforming text' },
  { label: 'cut', kind: 'Function', insert: 'cut -d"${1:,}" -f${2:1} ${3:file}', isSnippet: true, doc: 'Remove sections from each line of files' },
  { label: 'sort', kind: 'Function', insert: 'sort ${1:-u} ${2:file}', isSnippet: true, doc: 'Sort lines of text files' },
  { label: 'uniq', kind: 'Function', insert: 'uniq -c', doc: 'Report or omit repeated lines' },
  { label: 'wc', kind: 'Function', insert: 'wc -l ${1:file}', isSnippet: true, doc: 'Print newline, word, and byte counts' },
  { label: 'tr', kind: 'Function', insert: "tr '${1:a-z}' '${2:A-Z}'", isSnippet: true, doc: 'Translate or delete characters' },
  { label: 'find', kind: 'Function', insert: 'find ${1:.} -name "${2:*.txt}"', isSnippet: true, doc: 'Search for files in a directory hierarchy' },
  { label: 'xargs', kind: 'Function', insert: 'xargs -n1 ${1:cmd}', isSnippet: true, doc: 'Build and execute command lines from standard input' },
  { label: 'head', kind: 'Function', insert: 'head -n ${1:10} ${2:file}', isSnippet: true, doc: 'Output the first part of files' },
  { label: 'tail', kind: 'Function', insert: 'tail -n ${1:10} ${2:file}', isSnippet: true, doc: 'Output the last part of files' },
  { label: 'cat', kind: 'Function', insert: 'cat ${1:file}', isSnippet: true, doc: 'Concatenate files and print on stdout' },
  { label: 'mkdir', kind: 'Function', insert: 'mkdir -p ${1:dir}', isSnippet: true, doc: 'Make directories' },
  { label: 'chmod', kind: 'Function', insert: 'chmod +x ${1:script.sh}', isSnippet: true, doc: 'Change file mode bits' },
  { label: 'export', kind: 'Keyword', insert: 'export ${1:VAR}="${2:value}"', isSnippet: true, doc: 'Set environment variable' },
  { label: 'local', kind: 'Keyword', insert: 'local ${1:var}="${2:val}"', isSnippet: true, doc: 'Declare local variable inside function' },
  { label: 'bash_boilerplate', kind: 'Snippet', insert: '#!/usr/bin/env bash\nset -euo pipefail\n\n${0}\n', isSnippet: true, doc: 'Robust Bash Script Boilerplate' },
  { label: 'bash_if', kind: 'Snippet', insert: 'if [[ ${1:-f "$file"} ]]; then\n    ${0}\nfi', isSnippet: true, doc: 'Bash conditional block' },
  { label: 'bash_for', kind: 'Snippet', insert: 'for ${1:item} in ${2:"${arr[@]}"}; do\n    ${0}\ndone', isSnippet: true, doc: 'Bash for loop' },
  { label: 'bash_while', kind: 'Snippet', insert: 'while IFS= read -r ${1:line}; do\n    ${0}\ndone < "${2:file}"', isSnippet: true, doc: 'Bash line-by-line file reader' },
  { label: 'bash_func', kind: 'Snippet', insert: '${1:my_func}() {\n    local ${2:arg}="$1"\n    ${0}\n}', isSnippet: true, doc: 'Bash function definition' }
];

// =============================================================================
// SIGNATURES LOOKUP FOR NON-PYTHON/C/CPP LANGUAGES
// =============================================================================
export const OTHER_LANG_SIGNATURES = (() => {
  const map = {
    java: {},
    sql: {},
    go: {},
    rust: {},
    php: {},
    r: {}
  };
  for (const [cls, members] of Object.entries(JAVA_CLASS_MEMBERS)) {
    for (const m of members) {
      if (m.signature) {
        map.java[`${cls}.${m.label}`] = { signature: m.signature, doc: m.doc };
        if (!map.java[m.label]) map.java[m.label] = { signature: m.signature, doc: m.doc };
      }
    }
  }
  for (const f of SQL_FUNCTIONS) {
    if (f.signature) map.sql[f.label] = { signature: f.signature, doc: f.doc };
  }
  for (const [pkg, items] of Object.entries(GO_PACKAGES)) {
    for (const item of items) {
      if (item.signature) {
        map.go[`${pkg}.${item.label}`] = { signature: item.signature, doc: item.doc };
        if (!map.go[item.label]) map.go[item.label] = { signature: item.signature, doc: item.doc };
      }
    }
  }
  for (const b of GO_BUILTINS) {
    if (b.signature) map.go[b.label] = { signature: b.signature, doc: b.doc };
  }
  for (const b of RUST_BUILTINS) {
    if (b.signature) map.rust[b.label] = { signature: b.signature, doc: b.doc };
  }
  for (const b of PHP_BUILTINS) {
    if (b.signature) map.php[b.label] = { signature: b.signature, doc: b.doc };
  }
  for (const item of R_ITEMS) {
    if (item.signature) map.r[item.label] = { signature: item.signature, doc: item.doc };
  }
  return map;
})();
