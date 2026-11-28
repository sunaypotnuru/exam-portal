/**
 * Offline C & C++ IntelliSense Data (100% Separated):
 * - C Standard Library Headers, Functions, Types, Macros, Keywords, Snippets
 * - C++ Standard Library Headers (38+), Container-Specific Members, std:: Namespace, Keywords, Snippets
 * - Signature & Header Lookup Maps for SignatureHelp, Hover, and Diagnostics
 */

// =============================================================================
// C STANDARD LIBRARY (Zero C++ STL contamination)
// =============================================================================
export const C_HEADERS = [
  { name: 'stdio.h', doc: 'Standard Input/Output functions (printf, scanf, fopen, FILE)' },
  { name: 'stdlib.h', doc: 'General utilities (malloc, calloc, realloc, free, atoi, qsort, rand, exit)' },
  { name: 'string.h', doc: 'String and memory manipulation (strlen, strcpy, strcmp, memcpy, memset)' },
  { name: 'math.h', doc: 'Mathematical functions (sqrt, pow, sin, cos, log, floor, ceil, fabs)' },
  { name: 'ctype.h', doc: 'Character classification and conversion (isalpha, isdigit, tolower, toupper)' },
  { name: 'stdbool.h', doc: 'Boolean type and values (bool, true, false)' },
  { name: 'stdint.h', doc: 'Fixed-width integer types (int32_t, int64_t, uint8_t, uint64_t)' },
  { name: 'limits.h', doc: 'Sizes of integral types (INT_MAX, INT_MIN, LLONG_MAX, CHAR_BIT)' },
  { name: 'float.h', doc: 'Characteristics of floating-point types (FLT_MAX, DBL_MAX, DBL_EPSILON)' },
  { name: 'time.h', doc: 'Date and time utilities (time, clock, difftime, localtime, strftime)' },
  { name: 'errno.h', doc: 'Macros reporting error conditions (errno, EINVAL, ENOMEM)' },
  { name: 'assert.h', doc: 'Diagnostics assertion macro (assert)' },
  { name: 'stddef.h', doc: 'Common macro definitions and types (NULL, size_t, ptrdiff_t, offsetof)' },
  { name: 'stdarg.h', doc: 'Variable arguments handling (va_list, va_start, va_arg, va_end)' },
  { name: 'signal.h', doc: 'Signal handling (signal, raise, SIGINT, SIGTERM)' },
  { name: 'unistd.h', doc: 'POSIX operating system API (read, write, close, fork, sleep, usleep)' },
  { name: 'fcntl.h', doc: 'File control options (open, O_RDONLY, O_WRONLY, O_CREAT)' },
  { name: 'pthread.h', doc: 'POSIX threads (pthread_create, pthread_join, pthread_mutex_lock)' }
];

export const C_FUNCTIONS = [
  // <stdio.h>
  { label: 'printf', header: 'stdio.h', kind: 'Function', insert: 'printf("${1:%s}\\n", ${2:args});', isSnippet: true, signature: 'int printf(const char *format, ...)', doc: 'Write formatted output to stdout.' },
  { label: 'fprintf', header: 'stdio.h', kind: 'Function', insert: 'fprintf(${1:stream}, "${2:%s}\\n", ${3:args});', isSnippet: true, signature: 'int fprintf(FILE *stream, const char *format, ...)', doc: 'Write formatted output to a FILE stream.' },
  { label: 'sprintf', header: 'stdio.h', kind: 'Function', insert: 'sprintf(${1:str}, "${2:%s}", ${3:args});', isSnippet: true, signature: 'int sprintf(char *str, const char *format, ...)', doc: 'Write formatted output to string buffer.' },
  { label: 'snprintf', header: 'stdio.h', kind: 'Function', insert: 'snprintf(${1:str}, ${2:size}, "${3:%s}", ${4:args});', isSnippet: true, signature: 'int snprintf(char *str, size_t size, const char *format, ...)', doc: 'Safely write formatted output of at most size bytes to str.' },
  { label: 'scanf', header: 'stdio.h', kind: 'Function', insert: 'scanf("${1:%d}", &${2:val});', isSnippet: true, signature: 'int scanf(const char *format, ...)', doc: 'Read formatted input from stdin.' },
  { label: 'fscanf', header: 'stdio.h', kind: 'Function', insert: 'fscanf(${1:stream}, "${2:%d}", &${3:val});', isSnippet: true, signature: 'int fscanf(FILE *stream, const char *format, ...)', doc: 'Read formatted input from FILE stream.' },
  { label: 'sscanf', header: 'stdio.h', kind: 'Function', insert: 'sscanf(${1:str}, "${2:%d}", &${3:val});', isSnippet: true, signature: 'int sscanf(const char *str, const char *format, ...)', doc: 'Read formatted input from a string.' },
  { label: 'fgets', header: 'stdio.h', kind: 'Function', insert: 'fgets(${1:buf}, sizeof(${1:buf}), ${2:stdin})', isSnippet: true, signature: 'char *fgets(char *s, int size, FILE *stream)', doc: 'Safely read a line from stream into s.' },
  { label: 'fputs', header: 'stdio.h', kind: 'Function', insert: 'fputs(${1:s}, ${2:stream});', isSnippet: true, signature: 'int fputs(const char *s, FILE *stream)', doc: 'Write string s to stream without trailing newline.' },
  { label: 'puts', header: 'stdio.h', kind: 'Function', insert: 'puts(${1:s});', isSnippet: true, signature: 'int puts(const char *s)', doc: 'Write string s and trailing newline to stdout.' },
  { label: 'getchar', header: 'stdio.h', kind: 'Function', insert: 'getchar()', signature: 'int getchar(void)', doc: 'Read next character from stdin.' },
  { label: 'putchar', header: 'stdio.h', kind: 'Function', insert: 'putchar(${1:c});', isSnippet: true, signature: 'int putchar(int c)', doc: 'Write character c to stdout.' },
  { label: 'fopen', header: 'stdio.h', kind: 'Function', insert: 'fopen("${1:filename.txt}", "${2:r}")', isSnippet: true, signature: 'FILE *fopen(const char *pathname, const char *mode)', doc: 'Open a file and return a FILE stream pointer.' },
  { label: 'fclose', header: 'stdio.h', kind: 'Function', insert: 'fclose(${1:fp});', isSnippet: true, signature: 'int fclose(FILE *stream)', doc: 'Flush and close a FILE stream.' },
  { label: 'fread', header: 'stdio.h', kind: 'Function', insert: 'fread(${1:ptr}, sizeof(${2:type}), ${3:nmemb}, ${4:fp})', isSnippet: true, signature: 'size_t fread(void *ptr, size_t size, size_t nmemb, FILE *stream)', doc: 'Read binary data from stream.' },
  { label: 'fwrite', header: 'stdio.h', kind: 'Function', insert: 'fwrite(${1:ptr}, sizeof(${2:type}), ${3:nmemb}, ${4:fp})', isSnippet: true, signature: 'size_t fwrite(const void *ptr, size_t size, size_t nmemb, FILE *stream)', doc: 'Write binary data to stream.' },
  { label: 'fseek', header: 'stdio.h', kind: 'Function', insert: 'fseek(${1:fp}, ${2:0}, SEEK_SET);', isSnippet: true, signature: 'int fseek(FILE *stream, long offset, int whence)', doc: 'Reposition stream file position indicator.' },
  { label: 'ftell', header: 'stdio.h', kind: 'Function', insert: 'ftell(${1:fp})', isSnippet: true, signature: 'long ftell(FILE *stream)', doc: 'Obtain current value of file position indicator.' },
  { label: 'feof', header: 'stdio.h', kind: 'Function', insert: 'feof(${1:fp})', isSnippet: true, signature: 'int feof(FILE *stream)', doc: 'Test end-of-file indicator on stream.' },
  { label: 'fflush', header: 'stdio.h', kind: 'Function', insert: 'fflush(${1:stdout});', isSnippet: true, signature: 'int fflush(FILE *stream)', doc: 'Flush a stream.' },
  { label: 'perror', header: 'stdio.h', kind: 'Function', insert: 'perror("${1:error}");', isSnippet: true, signature: 'void perror(const char *s)', doc: 'Print system error message to stderr.' },
  // <stdlib.h>
  { label: 'malloc', header: 'stdlib.h', kind: 'Function', insert: '(${1:int} *)malloc(${2:n} * sizeof(${1:int}));', isSnippet: true, signature: 'void *malloc(size_t size)', doc: 'Allocate size bytes of uninitialized dynamic memory.' },
  { label: 'calloc', header: 'stdlib.h', kind: 'Function', insert: '(${1:int} *)calloc(${2:n}, sizeof(${1:int}));', isSnippet: true, signature: 'void *calloc(size_t nmemb, size_t size)', doc: 'Allocate zero-initialized memory for an array of nmemb elements.' },
  { label: 'realloc', header: 'stdlib.h', kind: 'Function', insert: '(${1:int} *)realloc(${2:ptr}, ${3:new_size} * sizeof(${1:int}));', isSnippet: true, signature: 'void *realloc(void *ptr, size_t size)', doc: 'Resize previously allocated memory block.' },
  { label: 'free', header: 'stdlib.h', kind: 'Function', insert: 'free(${1:ptr});', isSnippet: true, signature: 'void free(void *ptr)', doc: 'Deallocate dynamic memory block.' },
  { label: 'atoi', header: 'stdlib.h', kind: 'Function', insert: 'atoi(${1:str})', isSnippet: true, signature: 'int atoi(const char *nptr)', doc: 'Convert string to int.' },
  { label: 'atol', header: 'stdlib.h', kind: 'Function', insert: 'atol(${1:str})', isSnippet: true, signature: 'long atol(const char *nptr)', doc: 'Convert string to long.' },
  { label: 'atof', header: 'stdlib.h', kind: 'Function', insert: 'atof(${1:str})', isSnippet: true, signature: 'double atof(const char *nptr)', doc: 'Convert string to double.' },
  { label: 'strtol', header: 'stdlib.h', kind: 'Function', insert: 'strtol(${1:str}, ${2:NULL}, ${3:10})', isSnippet: true, signature: 'long strtol(const char *nptr, char **endptr, int base)', doc: 'Convert string to long integer with base and error checking.' },
  { label: 'strtod', header: 'stdlib.h', kind: 'Function', insert: 'strtod(${1:str}, ${2:NULL})', isSnippet: true, signature: 'double strtod(const char *nptr, char **endptr)', doc: 'Convert string to double.' },
  { label: 'qsort', header: 'stdlib.h', kind: 'Function', insert: 'qsort(${1:base}, ${2:nmemb}, sizeof(${3:int}), ${4:cmp});', isSnippet: true, signature: 'void qsort(void *base, size_t nmemb, size_t size, int (*compar)(const void *, const void *))', doc: 'Sort an array using Quicksort.' },
  { label: 'bsearch', header: 'stdlib.h', kind: 'Function', insert: 'bsearch(&${1:key}, ${2:base}, ${3:nmemb}, sizeof(${4:int}), ${5:cmp})', isSnippet: true, signature: 'void *bsearch(const void *key, const void *base, size_t nmemb, size_t size, int (*compar)(const void *, const void *))', doc: 'Binary search of a sorted array.' },
  { label: 'abs', header: 'stdlib.h', kind: 'Function', insert: 'abs(${1:x})', isSnippet: true, signature: 'int abs(int j)', doc: 'Compute absolute value of integer.' },
  { label: 'rand', header: 'stdlib.h', kind: 'Function', insert: 'rand()', signature: 'int rand(void)', doc: 'Generate pseudo-random integer in [0, RAND_MAX].' },
  { label: 'srand', header: 'stdlib.h', kind: 'Function', insert: 'srand((unsigned int)time(NULL));', signature: 'void srand(unsigned int seed)', doc: 'Seed the pseudo-random number generator.' },
  { label: 'exit', header: 'stdlib.h', kind: 'Function', insert: 'exit(${1:EXIT_FAILURE});', isSnippet: true, signature: 'void exit(int status)', doc: 'Terminate the calling process normally.' },
  // <string.h>
  { label: 'strlen', header: 'string.h', kind: 'Function', insert: 'strlen(${1:s})', isSnippet: true, signature: 'size_t strlen(const char *s)', doc: 'Calculate the length of a string (excluding null byte).' },
  { label: 'strcpy', header: 'string.h', kind: 'Function', insert: 'strcpy(${1:dest}, ${2:src});', isSnippet: true, signature: 'char *strcpy(char *dest, const char *src)', doc: 'Copy string src to dest.' },
  { label: 'strncpy', header: 'string.h', kind: 'Function', insert: 'strncpy(${1:dest}, ${2:src}, ${3:n});', isSnippet: true, signature: 'char *strncpy(char *dest, const char *src, size_t n)', doc: 'Copy up to n bytes of string src to dest.' },
  { label: 'strcat', header: 'string.h', kind: 'Function', insert: 'strcat(${1:dest}, ${2:src});', isSnippet: true, signature: 'char *strcat(char *dest, const char *src)', doc: 'Concatenate two strings.' },
  { label: 'strncat', header: 'string.h', kind: 'Function', insert: 'strncat(${1:dest}, ${2:src}, ${3:n});', isSnippet: true, signature: 'char *strncat(char *dest, const char *src, size_t n)', doc: 'Concatenate at most n bytes from src to dest.' },
  { label: 'strcmp', header: 'string.h', kind: 'Function', insert: 'strcmp(${1:s1}, ${2:s2})', isSnippet: true, signature: 'int strcmp(const char *s1, const char *s2)', doc: 'Compare two strings lexicographically.' },
  { label: 'strncmp', header: 'string.h', kind: 'Function', insert: 'strncmp(${1:s1}, ${2:s2}, ${3:n})', isSnippet: true, signature: 'int strncmp(const char *s1, const char *s2, size_t n)', doc: 'Compare at most n bytes of two strings.' },
  { label: 'strchr', header: 'string.h', kind: 'Function', insert: 'strchr(${1:s}, ${2:\'c\'})', isSnippet: true, signature: 'char *strchr(const char *s, int c)', doc: 'Locate first occurrence of character c in string s.' },
  { label: 'strrchr', header: 'string.h', kind: 'Function', insert: 'strrchr(${1:s}, ${2:\'c\'})', isSnippet: true, signature: 'char *strrchr(const char *s, int c)', doc: 'Locate last occurrence of character c in string s.' },
  { label: 'strstr', header: 'string.h', kind: 'Function', insert: 'strstr(${1:haystack}, ${2:needle})', isSnippet: true, signature: 'char *strstr(const char *haystack, const char *needle)', doc: 'Locate substring needle in haystack.' },
  { label: 'strtok', header: 'string.h', kind: 'Function', insert: 'strtok(${1:str}, "${2: }")', isSnippet: true, signature: 'char *strtok(char *str, const char *delim)', doc: 'Extract tokens from strings.' },
  { label: 'memcpy', header: 'string.h', kind: 'Function', insert: 'memcpy(${1:dest}, ${2:src}, ${3:n});', isSnippet: true, signature: 'void *memcpy(void *dest, const void *src, size_t n)', doc: 'Copy n bytes from memory area src to dest (non-overlapping).' },
  { label: 'memmove', header: 'string.h', kind: 'Function', insert: 'memmove(${1:dest}, ${2:src}, ${3:n});', isSnippet: true, signature: 'void *memmove(void *dest, const void *src, size_t n)', doc: 'Copy n bytes from src to dest (handles overlapping memory).' },
  { label: 'memset', header: 'string.h', kind: 'Function', insert: 'memset(${1:s}, ${2:0}, ${3:sizeof(s)});', isSnippet: true, signature: 'void *memset(void *s, int c, size_t n)', doc: 'Fill memory with a constant byte.' },
  { label: 'memcmp', header: 'string.h', kind: 'Function', insert: 'memcmp(${1:s1}, ${2:s2}, ${3:n})', isSnippet: true, signature: 'int memcmp(const void *s1, const void *s2, size_t n)', doc: 'Compare memory areas.' },
  // <math.h>
  { label: 'sqrt', header: 'math.h', kind: 'Function', insert: 'sqrt(${1:x})', isSnippet: true, signature: 'double sqrt(double x)', doc: 'Non-negative square root of x.' },
  { label: 'cbrt', header: 'math.h', kind: 'Function', insert: 'cbrt(${1:x})', isSnippet: true, signature: 'double cbrt(double x)', doc: 'Cube root of x.' },
  { label: 'pow', header: 'math.h', kind: 'Function', insert: 'pow(${1:base}, ${2:exp})', isSnippet: true, signature: 'double pow(double x, double y)', doc: 'Return x raised to the power y.' },
  { label: 'exp', header: 'math.h', kind: 'Function', insert: 'exp(${1:x})', isSnippet: true, signature: 'double exp(double x)', doc: 'Base-e exponential function.' },
  { label: 'log', header: 'math.h', kind: 'Function', insert: 'log(${1:x})', isSnippet: true, signature: 'double log(double x)', doc: 'Natural logarithm of x.' },
  { label: 'log10', header: 'math.h', kind: 'Function', insert: 'log10(${1:x})', isSnippet: true, signature: 'double log10(double x)', doc: 'Base-10 logarithm of x.' },
  { label: 'log2', header: 'math.h', kind: 'Function', insert: 'log2(${1:x})', isSnippet: true, signature: 'double log2(double x)', doc: 'Base-2 logarithm of x.' },
  { label: 'sin', header: 'math.h', kind: 'Function', insert: 'sin(${1:x})', isSnippet: true, signature: 'double sin(double x)', doc: 'Sine of x (radians).' },
  { label: 'cos', header: 'math.h', kind: 'Function', insert: 'cos(${1:x})', isSnippet: true, signature: 'double cos(double x)', doc: 'Cosine of x (radians).' },
  { label: 'tan', header: 'math.h', kind: 'Function', insert: 'tan(${1:x})', isSnippet: true, signature: 'double tan(double x)', doc: 'Tangent of x (radians).' },
  { label: 'atan2', header: 'math.h', kind: 'Function', insert: 'atan2(${1:y}, ${2:x})', isSnippet: true, signature: 'double atan2(double y, double x)', doc: 'Arc tangent of y/x.' },
  { label: 'floor', header: 'math.h', kind: 'Function', insert: 'floor(${1:x})', isSnippet: true, signature: 'double floor(double x)', doc: 'Largest integral value not greater than x.' },
  { label: 'ceil', header: 'math.h', kind: 'Function', insert: 'ceil(${1:x})', isSnippet: true, signature: 'double ceil(double x)', doc: 'Smallest integral value not less than x.' },
  { label: 'round', header: 'math.h', kind: 'Function', insert: 'round(${1:x})', isSnippet: true, signature: 'double round(double x)', doc: 'Round to nearest integer, away from zero.' },
  { label: 'fabs', header: 'math.h', kind: 'Function', insert: 'fabs(${1:x})', isSnippet: true, signature: 'double fabs(double x)', doc: 'Absolute value of floating-point number.' },
  { label: 'fmod', header: 'math.h', kind: 'Function', insert: 'fmod(${1:x}, ${2:y})', isSnippet: true, signature: 'double fmod(double x, double y)', doc: 'Floating-point remainder function.' },
  // <ctype.h>
  { label: 'isalpha', header: 'ctype.h', kind: 'Function', insert: 'isalpha(${1:c})', isSnippet: true, signature: 'int isalpha(int c)', doc: 'Check if character is alphabetic.' },
  { label: 'isdigit', header: 'ctype.h', kind: 'Function', insert: 'isdigit(${1:c})', isSnippet: true, signature: 'int isdigit(int c)', doc: 'Check if character is a decimal digit.' },
  { label: 'isalnum', header: 'ctype.h', kind: 'Function', insert: 'isalnum(${1:c})', isSnippet: true, signature: 'int isalnum(int c)', doc: 'Check if character is alphanumeric.' },
  { label: 'isspace', header: 'ctype.h', kind: 'Function', insert: 'isspace(${1:c})', isSnippet: true, signature: 'int isspace(int c)', doc: 'Check if character is whitespace.' },
  { label: 'isupper', header: 'ctype.h', kind: 'Function', insert: 'isupper(${1:c})', isSnippet: true, signature: 'int isupper(int c)', doc: 'Check if character is uppercase.' },
  { label: 'islower', header: 'ctype.h', kind: 'Function', insert: 'islower(${1:c})', isSnippet: true, signature: 'int islower(int c)', doc: 'Check if character is lowercase.' },
  { label: 'toupper', header: 'ctype.h', kind: 'Function', insert: 'toupper(${1:c})', isSnippet: true, signature: 'int toupper(int c)', doc: 'Convert character to uppercase.' },
  { label: 'tolower', header: 'ctype.h', kind: 'Function', insert: 'tolower(${1:c})', isSnippet: true, signature: 'int tolower(int c)', doc: 'Convert character to lowercase.' },
  // <time.h>, <assert.h>, <unistd.h>, <pthread.h>
  { label: 'time', header: 'time.h', kind: 'Function', insert: 'time(${1:NULL})', isSnippet: true, signature: 'time_t time(time_t *tloc)', doc: 'Get time in seconds since Epoch.' },
  { label: 'clock', header: 'time.h', kind: 'Function', insert: 'clock()', signature: 'clock_t clock(void)', doc: 'Determine processor time used.' },
  { label: 'difftime', header: 'time.h', kind: 'Function', insert: 'difftime(${1:time1}, ${2:time0})', isSnippet: true, signature: 'double difftime(time_t time1, time_t time0)', doc: 'Calculate time difference in seconds.' },
  { label: 'assert', header: 'assert.h', kind: 'Function', insert: 'assert(${1:expression});', isSnippet: true, signature: 'void assert(scalar expression)', doc: 'Abort program if expression is false.' },
  { label: 'sleep', header: 'unistd.h', kind: 'Function', insert: 'sleep(${1:seconds});', isSnippet: true, signature: 'unsigned int sleep(unsigned int seconds)', doc: 'Sleep for a specified number of seconds.' },
  { label: 'fork', header: 'unistd.h', kind: 'Function', insert: 'fork()', signature: 'pid_t fork(void)', doc: 'Create a child process.' },
  { label: 'pthread_create', header: 'pthread.h', kind: 'Function', insert: 'pthread_create(&${1:tid}, NULL, ${2:func}, ${3:arg});', isSnippet: true, signature: 'int pthread_create(pthread_t *thread, const pthread_attr_t *attr, void *(*start_routine)(void *), void *arg)', doc: 'Start a new POSIX thread.' },
  { label: 'pthread_join', header: 'pthread.h', kind: 'Function', insert: 'pthread_join(${1:tid}, NULL);', isSnippet: true, signature: 'int pthread_join(pthread_t thread, void **retval)', doc: 'Wait for thread termination.' }
];

export const C_TYPES_AND_MACROS = [
  { label: 'FILE', kind: 'Struct', doc: 'Object type identifying a stream (stdio.h).' },
  { label: 'NULL', kind: 'Constant', doc: 'Null pointer constant (stddef.h / stdio.h).' },
  { label: 'EOF', kind: 'Constant', doc: 'End-of-file negative integer constant (stdio.h).' },
  { label: 'size_t', kind: 'Type', doc: 'Unsigned integer type of the result of sizeof.' },
  { label: 'ssize_t', kind: 'Type', doc: 'Signed size type for POSIX I/O functions.' },
  { label: 'ptrdiff_t', kind: 'Type', doc: 'Signed integer type of the result of subtracting two pointers.' },
  { label: 'int8_t', kind: 'Type', doc: 'Signed 8-bit integer (stdint.h).' },
  { label: 'int16_t', kind: 'Type', doc: 'Signed 16-bit integer (stdint.h).' },
  { label: 'int32_t', kind: 'Type', doc: 'Signed 32-bit integer (stdint.h).' },
  { label: 'int64_t', kind: 'Type', doc: 'Signed 64-bit integer (stdint.h).' },
  { label: 'uint8_t', kind: 'Type', doc: 'Unsigned 8-bit integer (stdint.h).' },
  { label: 'uint16_t', kind: 'Type', doc: 'Unsigned 16-bit integer (stdint.h).' },
  { label: 'uint32_t', kind: 'Type', doc: 'Unsigned 32-bit integer (stdint.h).' },
  { label: 'uint64_t', kind: 'Type', doc: 'Unsigned 64-bit integer (stdint.h).' },
  { label: 'bool', kind: 'Type', doc: 'Boolean type (stdbool.h).' },
  { label: 'true', kind: 'Constant', doc: 'Boolean true (stdbool.h).' },
  { label: 'false', kind: 'Constant', doc: 'Boolean false (stdbool.h).' },
  { label: 'INT_MAX', kind: 'Constant', doc: 'Maximum value for an object of type int (limits.h).' },
  { label: 'INT_MIN', kind: 'Constant', doc: 'Minimum value for an object of type int (limits.h).' },
  { label: 'LLONG_MAX', kind: 'Constant', doc: 'Maximum value for long long int (limits.h).' },
  { label: 'LLONG_MIN', kind: 'Constant', doc: 'Minimum value for long long int (limits.h).' },
  { label: 'UINT_MAX', kind: 'Constant', doc: 'Maximum value for unsigned int (limits.h).' },
  { label: 'FLT_MAX', kind: 'Constant', doc: 'Maximum finite representable float (float.h).' },
  { label: 'DBL_MAX', kind: 'Constant', doc: 'Maximum finite representable double (float.h).' },
  { label: 'RAND_MAX', kind: 'Constant', doc: 'Maximum value returned by rand() (stdlib.h).' },
  { label: 'EXIT_SUCCESS', kind: 'Constant', doc: 'Successful termination status (0) (stdlib.h).' },
  { label: 'EXIT_FAILURE', kind: 'Constant', doc: 'Unsuccessful termination status (1) (stdlib.h).' },
  { label: 'SEEK_SET', kind: 'Constant', doc: 'Seek from beginning of file.' },
  { label: 'SEEK_CUR', kind: 'Constant', doc: 'Seek from current position.' },
  { label: 'SEEK_END', kind: 'Constant', doc: 'Seek from end of file.' },
  { label: 'stdin', kind: 'Variable', doc: 'Standard input stream.' },
  { label: 'stdout', kind: 'Variable', doc: 'Standard output stream.' },
  { label: 'stderr', kind: 'Variable', doc: 'Standard error stream.' },
  { label: 'errno', kind: 'Variable', doc: 'Last error number (errno.h).' }
];

export const C_KEYWORDS = [
  'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do',
  'double', 'else', 'enum', 'extern', 'float', 'for', 'goto', 'if', 'inline',
  'int', 'long', 'register', 'restrict', 'return', 'short', 'signed', 'sizeof',
  'static', 'struct', 'switch', 'typedef', 'union', 'unsigned', 'void',
  'volatile', 'while'
];

export const C_SNIPPETS = [
  { label: 'c_main', kind: 'Snippet', insert: '#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    ${0}\n    return 0;\n}', doc: 'Standard C Main Function Boilerplate' },
  { label: 'struct', kind: 'Snippet', insert: 'struct ${1:Name} {\n    ${2:int data;}\n};', doc: 'C struct definition' },
  { label: 'typedef_struct', kind: 'Snippet', insert: 'typedef struct ${1:Node} {\n    ${2:int data;}\n    struct ${1:Node} *next;\n} ${1:Node};', doc: 'C typedef struct definition' },
  { label: 'for', kind: 'Snippet', insert: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    ${0}\n}', doc: 'C for loop' },
  { label: 'while', kind: 'Snippet', insert: 'while (${1:condition}) {\n    ${0}\n}', doc: 'C while loop' },
  { label: 'switch', kind: 'Snippet', insert: 'switch (${1:expr}) {\n    case ${2:1}:\n        ${3:break;}\n    default:\n        break;\n}', doc: 'C switch statement' },
  { label: 'malloc_arr', kind: 'Snippet', insert: '${1:int} *${2:arr} = (${1:int} *)malloc(${3:n} * sizeof(${1:int}));\nif (!${2:arr}) {\n    perror("malloc");\n    return 1;\n}', doc: 'Safe dynamic array allocation with NULL check' },
  { label: 'file_open', kind: 'Snippet', insert: 'FILE *${1:fp} = fopen("${2:input.txt}", "${3:r}");\nif (!${1:fp}) {\n    perror("fopen");\n    return 1;\n}\n${0}\nfclose(${1:fp});', doc: 'Safe FILE open and close pattern' }
];

// =============================================================================
// C++ STANDARD LIBRARY
// =============================================================================
export const CPP_HEADERS = [
  'iostream', 'vector', 'string', 'algorithm', 'map', 'unordered_map',
  'set', 'unordered_set', 'queue', 'stack', 'deque', 'list', 'array',
  'tuple', 'utility', 'memory', 'functional', 'numeric', 'cmath', 'iomanip',
  'sstream', 'fstream', 'bitset', 'climits', 'cctype', 'cstdint', 'cstring',
  'cstdlib', 'cstdio', 'cassert', 'chrono', 'thread', 'mutex', 'random',
  'optional', 'variant', 'string_view', 'iterator', 'stdexcept'
];

export const CPP_CONTAINER_MEMBERS = {
  vector: [
    { label: 'push_back', kind: 'Method', insert: 'push_back(${1:val})', isSnippet: true, signature: 'void push_back(const T& value)', doc: 'Appends the given element value to the end of the vector.' },
    { label: 'emplace_back', kind: 'Method', insert: 'emplace_back(${1:args})', isSnippet: true, signature: 'reference emplace_back(Args&&... args)', doc: 'Constructs element in-place at the end.' },
    { label: 'pop_back', kind: 'Method', insert: 'pop_back()', doc: 'Removes the last element of the container.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements in the container.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the container has no elements.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Erases all elements from the container.' },
    { label: 'resize', kind: 'Method', insert: 'resize(${1:count})', isSnippet: true, doc: 'Resizes the container to contain count elements.' },
    { label: 'assign', kind: 'Method', insert: 'assign(${1:count}, ${2:value})', isSnippet: true, doc: 'Replaces the contents with count copies of value.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns an iterator to the first element.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns an iterator to the element following the last element.' },
    { label: 'rbegin', kind: 'Method', insert: 'rbegin()', doc: 'Returns a reverse iterator to the first element of the reversed vector.' },
    { label: 'rend', kind: 'Method', insert: 'rend()', doc: 'Returns a reverse iterator to the element following the last element of the reversed vector.' },
    { label: 'front', kind: 'Method', insert: 'front()', doc: 'Returns a reference to the first element.' },
    { label: 'back', kind: 'Method', insert: 'back()', doc: 'Returns a reference to the last element.' },
    { label: 'at', kind: 'Method', insert: 'at(${1:pos})', isSnippet: true, doc: 'Returns a reference to element at pos with bounds checking.' },
    { label: 'insert', kind: 'Method', insert: 'insert(${1:pos}, ${2:val})', isSnippet: true, doc: 'Inserts elements at the specified location.' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:pos})', isSnippet: true, doc: 'Erases the specified elements from the container.' },
    { label: 'reserve', kind: 'Method', insert: 'reserve(${1:new_cap})', isSnippet: true, doc: 'Increase the capacity of the vector.' },
    { label: 'capacity', kind: 'Method', insert: 'capacity()', doc: 'Returns the number of elements that can be held in currently allocated storage.' },
    { label: 'shrink_to_fit', kind: 'Method', insert: 'shrink_to_fit()', doc: 'Requests the removal of unused capacity.' },
    { label: 'data', kind: 'Method', insert: 'data()', doc: 'Direct access to the underlying contiguous storage.' }
  ],
  string: [
    { label: 'length', kind: 'Method', insert: 'length()', doc: 'Returns the number of CharT elements in the string.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of CharT elements in the string.' },
    { label: 'substr', kind: 'Method', insert: 'substr(${1:pos}, ${2:count})', isSnippet: true, signature: 'string substr(size_t pos = 0, size_t count = npos) const', doc: 'Returns a substring [pos, pos+count).' },
    { label: 'find', kind: 'Method', insert: 'find(${1:str})', isSnippet: true, signature: 'size_t find(const string& str, size_t pos = 0) const', doc: 'Finds the first occurrence of the given substring.' },
    { label: 'rfind', kind: 'Method', insert: 'rfind(${1:str})', isSnippet: true, doc: 'Finds the last occurrence of the given substring.' },
    { label: 'find_first_of', kind: 'Method', insert: 'find_first_of(${1:chars})', isSnippet: true, doc: 'Finds the first character equal to any of the characters in the given sequence.' },
    { label: 'c_str', kind: 'Method', insert: 'c_str()', doc: 'Returns a pointer to a null-terminated character array.' },
    { label: 'data', kind: 'Method', insert: 'data()', doc: 'Returns a pointer to the first character of a string.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the string is empty.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Removes all characters from the string.' },
    { label: 'append', kind: 'Method', insert: 'append(${1:str})', isSnippet: true, doc: 'Appends additional characters to the string.' },
    { label: 'push_back', kind: 'Method', insert: 'push_back(${1:ch})', isSnippet: true, doc: 'Appends the given character to the end of the string.' },
    { label: 'pop_back', kind: 'Method', insert: 'pop_back()', doc: 'Removes the last character from the string.' },
    { label: 'replace', kind: 'Method', insert: 'replace(${1:pos}, ${2:count}, ${3:str})', isSnippet: true, doc: 'Replaces the part of the string indicated by [pos, pos+count).' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:pos}, ${2:count})', isSnippet: true, doc: 'Removes specified characters from the string.' },
    { label: 'insert', kind: 'Method', insert: 'insert(${1:pos}, ${2:str})', isSnippet: true, doc: 'Inserts characters into the string.' },
    { label: 'compare', kind: 'Method', insert: 'compare(${1:str})', isSnippet: true, doc: 'Compares two character sequences.' },
    { label: 'starts_with', kind: 'Method', insert: 'starts_with(${1:sv})', isSnippet: true, doc: 'Checks if the string begins with the given prefix (C++20).' },
    { label: 'ends_with', kind: 'Method', insert: 'ends_with(${1:sv})', isSnippet: true, doc: 'Checks if the string ends with the given suffix (C++20).' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns an iterator to the beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns an iterator to the end.' }
  ],
  map: [
    { label: 'insert', kind: 'Method', insert: 'insert({${1:key}, ${2:val}})', isSnippet: true, doc: 'Inserts element(s) into the container.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:key}, ${2:val})', isSnippet: true, doc: 'Inserts a new element constructed in-place.' },
    { label: 'try_emplace', kind: 'Method', insert: 'try_emplace(${1:key}, ${2:val})', isSnippet: true, doc: 'Inserts in-place if the key does not exist.' },
    { label: 'find', kind: 'Method', insert: 'find(${1:key})', isSnippet: true, doc: 'Finds an element with specific key (returns iterator).' },
    { label: 'count', kind: 'Method', insert: 'count(${1:key})', isSnippet: true, doc: 'Returns the number of elements matching specific key (0 or 1).' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:key})', isSnippet: true, doc: 'Checks if the container contains element with specific key (C++20).' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:key})', isSnippet: true, doc: 'Removes specified elements from the container.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Erases all elements from the container.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the container is empty.' },
    { label: 'at', kind: 'Method', insert: 'at(${1:key})', isSnippet: true, doc: 'Access specified element with bounds checking.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns an iterator to the beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns an iterator to the end.' },
    { label: 'lower_bound', kind: 'Method', insert: 'lower_bound(${1:key})', isSnippet: true, doc: 'Returns an iterator to the first element not less than the given key.' },
    { label: 'upper_bound', kind: 'Method', insert: 'upper_bound(${1:key})', isSnippet: true, doc: 'Returns an iterator to the first element greater than the given key.' }
  ],
  unordered_map: [
    { label: 'insert', kind: 'Method', insert: 'insert({${1:key}, ${2:val}})', isSnippet: true, doc: 'Inserts element(s) into the hash map.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:key}, ${2:val})', isSnippet: true, doc: 'Inserts element constructed in-place.' },
    { label: 'try_emplace', kind: 'Method', insert: 'try_emplace(${1:key}, ${2:val})', isSnippet: true, doc: 'Inserts in-place if key does not exist.' },
    { label: 'find', kind: 'Method', insert: 'find(${1:key})', isSnippet: true, doc: 'Finds an element with specific key in O(1) average.' },
    { label: 'count', kind: 'Method', insert: 'count(${1:key})', isSnippet: true, doc: 'Returns 1 if key exists, 0 otherwise.' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:key})', isSnippet: true, doc: 'Checks if key exists (C++20).' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:key})', isSnippet: true, doc: 'Removes element with key.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Erases all elements.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether container is empty.' },
    { label: 'at', kind: 'Method', insert: 'at(${1:key})', isSnippet: true, doc: 'Access specified element with bounds checking.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns an iterator to the beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns an iterator to the end.' },
    { label: 'reserve', kind: 'Method', insert: 'reserve(${1:count})', isSnippet: true, doc: 'Reserves space for at least count elements.' },
    { label: 'bucket_count', kind: 'Method', insert: 'bucket_count()', doc: 'Returns the number of buckets.' }
  ],
  set: [
    { label: 'insert', kind: 'Method', insert: 'insert(${1:val})', isSnippet: true, doc: 'Inserts element into the set.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:args})', isSnippet: true, doc: 'Constructs element in-place.' },
    { label: 'find', kind: 'Method', insert: 'find(${1:key})', isSnippet: true, doc: 'Finds element with specific key.' },
    { label: 'count', kind: 'Method', insert: 'count(${1:key})', isSnippet: true, doc: 'Returns number of elements matching specific key.' },
    { label: 'contains', kind: 'Method', insert: 'contains(${1:key})', isSnippet: true, doc: 'Checks if element exists (C++20).' },
    { label: 'erase', kind: 'Method', insert: 'erase(${1:key})', isSnippet: true, doc: 'Erases element from set.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Erases all elements.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether set is empty.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns iterator to beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns iterator to end.' },
    { label: 'lower_bound', kind: 'Method', insert: 'lower_bound(${1:key})', isSnippet: true, doc: 'Returns iterator to first element >= key.' },
    { label: 'upper_bound', kind: 'Method', insert: 'upper_bound(${1:key})', isSnippet: true, doc: 'Returns iterator to first element > key.' },
    { label: 'extract', kind: 'Method', insert: 'extract(${1:key})', isSnippet: true, doc: 'Extracts a node from the container.' }
  ],
  queue: [
    { label: 'push', kind: 'Method', insert: 'push(${1:val})', isSnippet: true, doc: 'Inserts element at the back of the queue.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:args})', isSnippet: true, doc: 'Constructs element in-place at the back.' },
    { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Removes the front element.' },
    { label: 'front', kind: 'Method', insert: 'front()', doc: 'Access the first element.' },
    { label: 'back', kind: 'Method', insert: 'back()', doc: 'Access the last element.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the underlying container is empty.' }
  ],
  priority_queue: [
    { label: 'push', kind: 'Method', insert: 'push(${1:val})', isSnippet: true, doc: 'Inserts element and sorts the underlying heap.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:args})', isSnippet: true, doc: 'Constructs element in-place and sorts heap.' },
    { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Removes the top element.' },
    { label: 'top', kind: 'Method', insert: 'top()', doc: 'Accesses the top element (largest by default).' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the underlying container is empty.' }
  ],
  stack: [
    { label: 'push', kind: 'Method', insert: 'push(${1:val})', isSnippet: true, doc: 'Inserts element at the top of the stack.' },
    { label: 'emplace', kind: 'Method', insert: 'emplace(${1:args})', isSnippet: true, doc: 'Constructs element in-place at the top.' },
    { label: 'pop', kind: 'Method', insert: 'pop()', doc: 'Removes the top element.' },
    { label: 'top', kind: 'Method', insert: 'top()', doc: 'Accesses the top element.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the underlying container is empty.' }
  ],
  deque: [
    { label: 'push_back', kind: 'Method', insert: 'push_back(${1:val})', isSnippet: true, doc: 'Adds an element to the end.' },
    { label: 'push_front', kind: 'Method', insert: 'push_front(${1:val})', isSnippet: true, doc: 'Inserts an element to the beginning.' },
    { label: 'pop_back', kind: 'Method', insert: 'pop_back()', doc: 'Removes the last element.' },
    { label: 'pop_front', kind: 'Method', insert: 'pop_front()', doc: 'Removes the first element.' },
    { label: 'front', kind: 'Method', insert: 'front()', doc: 'Access the first element.' },
    { label: 'back', kind: 'Method', insert: 'back()', doc: 'Access the last element.' },
    { label: 'at', kind: 'Method', insert: 'at(${1:pos})', isSnippet: true, doc: 'Access specified element with bounds checking.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the container is empty.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Erases all elements.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns iterator to beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns iterator to end.' }
  ],
  pair: [
    { label: 'first', kind: 'Field', doc: 'First element of the pair.' },
    { label: 'second', kind: 'Field', doc: 'Second element of the pair.' }
  ],
  smart_ptr: [
    { label: 'get', kind: 'Method', insert: 'get()', doc: 'Returns a pointer to the managed object.' },
    { label: 'reset', kind: 'Method', insert: 'reset(${1:ptr})', isSnippet: true, doc: 'Replaces the managed object.' },
    { label: 'release', kind: 'Method', insert: 'release()', doc: 'Releases ownership of the managed object.' },
    { label: 'swap', kind: 'Method', insert: 'swap(${1:other})', isSnippet: true, doc: 'Swaps the managed objects.' }
  ],
  stream: [
    { label: 'str', kind: 'Method', insert: 'str()', doc: 'Gets or sets the contents of underlying string device.' },
    { label: 'open', kind: 'Method', insert: 'open("${1:file.txt}")', isSnippet: true, doc: 'Opens a file and associates it with the stream.' },
    { label: 'close', kind: 'Method', insert: 'close()', doc: 'Closes the associated file.' },
    { label: 'is_open', kind: 'Method', insert: 'is_open()', doc: 'Checks if the stream has an associated file.' },
    { label: 'eof', kind: 'Method', insert: 'eof()', doc: 'Checks if end-of-file has been reached.' },
    { label: 'good', kind: 'Method', insert: 'good()', doc: 'Checks if no error has occurred.' },
    { label: 'fail', kind: 'Method', insert: 'fail()', doc: 'Checks if an error has occurred.' },
    { label: 'getline', kind: 'Method', insert: 'getline(${1:buf}, ${2:size})', isSnippet: true, doc: 'Extracts characters until delimiter.' },
    { label: 'clear', kind: 'Method', insert: 'clear()', doc: 'Modifies state flags (resets error flags).' }
  ],
  bitset: [
    { label: 'count', kind: 'Method', insert: 'count()', doc: 'Returns the number of bits set to true.' },
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of bits.' },
    { label: 'test', kind: 'Method', insert: 'test(${1:pos})', isSnippet: true, doc: 'Accesses specific bit.' },
    { label: 'set', kind: 'Method', insert: 'set(${1:pos})', isSnippet: true, doc: 'Sets bits to true.' },
    { label: 'reset', kind: 'Method', insert: 'reset(${1:pos})', isSnippet: true, doc: 'Sets bits to false.' },
    { label: 'flip', kind: 'Method', insert: 'flip(${1:pos})', isSnippet: true, doc: 'Toggles the values of bits.' },
    { label: 'any', kind: 'Method', insert: 'any()', doc: 'Checks if any bit is set to true.' },
    { label: 'none', kind: 'Method', insert: 'none()', doc: 'Checks if none of the bits are set to true.' },
    { label: 'to_ulong', kind: 'Method', insert: 'to_ulong()', doc: 'Converts the contents to unsigned long.' },
    { label: 'to_string', kind: 'Method', insert: 'to_string()', doc: 'Converts the contents to a string.' }
  ],
  optional: [
    { label: 'has_value', kind: 'Method', insert: 'has_value()', doc: 'Checks whether *this contains a value.' },
    { label: 'value', kind: 'Method', insert: 'value()', doc: 'Returns the contained value.' },
    { label: 'value_or', kind: 'Method', insert: 'value_or(${1:default_val})', isSnippet: true, doc: 'Returns the contained value if available, another value otherwise.' },
    { label: 'reset', kind: 'Method', insert: 'reset()', doc: 'Destroys any contained value.' }
  ],
  array: [
    { label: 'size', kind: 'Method', insert: 'size()', doc: 'Returns the number of elements.' },
    { label: 'empty', kind: 'Method', insert: 'empty()', doc: 'Checks whether the container is empty.' },
    { label: 'fill', kind: 'Method', insert: 'fill(${1:val})', isSnippet: true, doc: 'Fill the container with specified value.' },
    { label: 'front', kind: 'Method', insert: 'front()', doc: 'Access the first element.' },
    { label: 'back', kind: 'Method', insert: 'back()', doc: 'Access the last element.' },
    { label: 'at', kind: 'Method', insert: 'at(${1:pos})', isSnippet: true, doc: 'Access element with bounds checking.' },
    { label: 'begin', kind: 'Method', insert: 'begin()', doc: 'Returns iterator to beginning.' },
    { label: 'end', kind: 'Method', insert: 'end()', doc: 'Returns iterator to end.' },
    { label: 'data', kind: 'Method', insert: 'data()', doc: 'Direct access to underlying array.' }
  ]
};

CPP_CONTAINER_MEMBERS.string_view = CPP_CONTAINER_MEMBERS.string;
CPP_CONTAINER_MEMBERS.unordered_set = CPP_CONTAINER_MEMBERS.set;
CPP_CONTAINER_MEMBERS.multiset = CPP_CONTAINER_MEMBERS.set;
CPP_CONTAINER_MEMBERS.multimap = CPP_CONTAINER_MEMBERS.map;
CPP_CONTAINER_MEMBERS.list = CPP_CONTAINER_MEMBERS.deque;

export const CPP_STD_ITEMS = [
  { label: 'cout', kind: 'Variable', insert: 'cout << ${1:value} << "\\n";', isSnippet: true, doc: 'std::cout standard character output stream' },
  { label: 'cin', kind: 'Variable', insert: 'cin >> ${1:variable};', isSnippet: true, doc: 'std::cin standard character input stream' },
  { label: 'cerr', kind: 'Variable', insert: 'cerr << ${1:error} << "\\n";', isSnippet: true, doc: 'std::cerr standard error output stream' },
  { label: 'endl', kind: 'Variable', insert: 'endl', doc: 'Insert newline and flush output stream' },
  { label: 'vector', kind: 'Class', insert: 'vector<${1:int}>', isSnippet: true, doc: 'std::vector<T> contiguous dynamic array' },
  { label: 'string', kind: 'Class', insert: 'string', doc: 'std::string character string class' },
  { label: 'string_view', kind: 'Class', insert: 'string_view', doc: 'std::string_view non-owning string view (C++17)' },
  { label: 'map', kind: 'Class', insert: 'map<${1:int}, ${2:int}>', isSnippet: true, doc: 'std::map<K, V> ordered key-value map (Red-Black Tree)' },
  { label: 'unordered_map', kind: 'Class', insert: 'unordered_map<${1:int}, ${2:int}>', isSnippet: true, doc: 'std::unordered_map<K, V> hash table map' },
  { label: 'multimap', kind: 'Class', insert: 'multimap<${1:int}, ${2:int}>', isSnippet: true, doc: 'std::multimap<K, V> ordered map allowing duplicate keys' },
  { label: 'set', kind: 'Class', insert: 'set<${1:int}>', isSnippet: true, doc: 'std::set<T> ordered unique set' },
  { label: 'unordered_set', kind: 'Class', insert: 'unordered_set<${1:int}>', isSnippet: true, doc: 'std::unordered_set<T> hash set' },
  { label: 'multiset', kind: 'Class', insert: 'multiset<${1:int}>', isSnippet: true, doc: 'std::multiset<T> ordered multiset allowing duplicates' },
  { label: 'queue', kind: 'Class', insert: 'queue<${1:int}>', isSnippet: true, doc: 'std::queue<T> FIFO queue adapter' },
  { label: 'priority_queue', kind: 'Class', insert: 'priority_queue<${1:int}>', isSnippet: true, doc: 'std::priority_queue<T> max-heap priority queue' },
  { label: 'stack', kind: 'Class', insert: 'stack<${1:int}>', isSnippet: true, doc: 'std::stack<T> LIFO stack adapter' },
  { label: 'deque', kind: 'Class', insert: 'deque<${1:int}>', isSnippet: true, doc: 'std::deque<T> double-ended queue' },
  { label: 'list', kind: 'Class', insert: 'list<${1:int}>', isSnippet: true, doc: 'std::list<T> doubly-linked list' },
  { label: 'array', kind: 'Class', insert: 'array<${1:int}, ${2:N}>', isSnippet: true, doc: 'std::array<T, N> fixed-size array container' },
  { label: 'pair', kind: 'Class', insert: 'pair<${1:int}, ${2:int}>', isSnippet: true, doc: 'std::pair<T1, T2> two-element tuple' },
  { label: 'tuple', kind: 'Class', insert: 'tuple<${1:int}, ${2:int}>', isSnippet: true, doc: 'std::tuple<Types...> fixed-size heterogeneous collection' },
  { label: 'bitset', kind: 'Class', insert: 'bitset<${1:64}>', isSnippet: true, doc: 'std::bitset<N> fixed-size sequence of N bits' },
  { label: 'optional', kind: 'Class', insert: 'optional<${1:int}>', isSnippet: true, doc: 'std::optional<T> optional contained value (C++17)' },
  { label: 'variant', kind: 'Class', insert: 'variant<${1:int}, ${2:string}>', isSnippet: true, doc: 'std::variant<Types...> type-safe union (C++17)' },
  { label: 'unique_ptr', kind: 'Class', insert: 'unique_ptr<${1:T}>', isSnippet: true, doc: 'std::unique_ptr<T> exclusive-ownership smart pointer' },
  { label: 'shared_ptr', kind: 'Class', insert: 'shared_ptr<${1:T}>', isSnippet: true, doc: 'std::shared_ptr<T> reference-counted smart pointer' },
  { label: 'stringstream', kind: 'Class', insert: 'stringstream', doc: 'std::stringstream input/output string stream' },
  { label: 'ifstream', kind: 'Class', insert: 'ifstream', doc: 'std::ifstream input file stream' },
  { label: 'ofstream', kind: 'Class', insert: 'ofstream', doc: 'std::ofstream output file stream' },
  { label: 'function', kind: 'Class', insert: 'function<${1:void()}>', isSnippet: true, doc: 'std::function polymorphic function wrapper' },
  { label: 'make_pair', kind: 'Function', insert: 'make_pair(${1:a}, ${2:b})', isSnippet: true, doc: 'Creates a std::pair deducing the target types.' },
  { label: 'make_tuple', kind: 'Function', insert: 'make_tuple(${1:args})', isSnippet: true, doc: 'Creates a std::tuple deducing types.' },
  { label: 'make_unique', kind: 'Function', insert: 'make_unique<${1:T}>(${2:args})', isSnippet: true, doc: 'Creates a unique_ptr managing a new object.' },
  { label: 'make_shared', kind: 'Function', insert: 'make_shared<${1:T}>(${2:args})', isSnippet: true, doc: 'Creates a shared_ptr managing a new object.' },
  { label: 'sort', kind: 'Function', insert: 'sort(${1:v}.begin(), ${1:v}.end())', isSnippet: true, signature: 'void sort(RandomIt first, RandomIt last[, Compare comp])', doc: 'Sorts elements in range [first, last) in ascending order.' },
  { label: 'stable_sort', kind: 'Function', insert: 'stable_sort(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Sorts range while preserving relative order of equivalent elements.' },
  { label: 'reverse', kind: 'Function', insert: 'reverse(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Reverses the order of elements in range [first, last).' },
  { label: 'lower_bound', kind: 'Function', insert: 'lower_bound(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, signature: 'ForwardIt lower_bound(ForwardIt first, ForwardIt last, const T& value)', doc: 'Returns iterator to first element >= value.' },
  { label: 'upper_bound', kind: 'Function', insert: 'upper_bound(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, signature: 'ForwardIt upper_bound(ForwardIt first, ForwardIt last, const T& value)', doc: 'Returns iterator to first element > value.' },
  { label: 'binary_search', kind: 'Function', insert: 'binary_search(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, doc: 'Checks if an element equivalent to value appears in sorted range.' },
  { label: 'accumulate', kind: 'Function', insert: 'accumulate(${1:v}.begin(), ${1:v}.end(), ${2:0LL})', isSnippet: true, signature: 'T accumulate(InputIt first, InputIt last, T init)', doc: 'Computes sum of init and elements in [first, last) (<numeric>).' },
  { label: 'iota', kind: 'Function', insert: 'iota(${1:v}.begin(), ${1:v}.end(), ${2:0})', isSnippet: true, doc: 'Fills range with sequentially increasing values (<numeric>).' },
  { label: 'max_element', kind: 'Function', insert: 'max_element(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Returns iterator to the largest element in range.' },
  { label: 'min_element', kind: 'Function', insert: 'min_element(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Returns iterator to the smallest element in range.' },
  { label: 'next_permutation', kind: 'Function', insert: 'next_permutation(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Transforms range into next lexicographical permutation.' },
  { label: 'find', kind: 'Function', insert: 'find(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, doc: 'Returns iterator to first element equal to value.' },
  { label: 'count', kind: 'Function', insert: 'count(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, doc: 'Returns number of elements satisfying value.' },
  { label: 'fill', kind: 'Function', insert: 'fill(${1:v}.begin(), ${1:v}.end(), ${2:val})', isSnippet: true, doc: 'Assigns given value to elements in [first, last).' },
  { label: 'unique', kind: 'Function', insert: 'unique(${1:v}.begin(), ${1:v}.end())', isSnippet: true, doc: 'Removes consecutive duplicate elements from range.' },
  { label: 'min', kind: 'Function', insert: 'min(${1:a}, ${2:b})', isSnippet: true, doc: 'Returns the smaller of a and b.' },
  { label: 'max', kind: 'Function', insert: 'max(${1:a}, ${2:b})', isSnippet: true, doc: 'Returns the greater of a and b.' },
  { label: 'swap', kind: 'Function', insert: 'swap(${1:a}, ${2:b})', isSnippet: true, doc: 'Swaps the values of a and b.' },
  { label: 'gcd', kind: 'Function', insert: 'gcd(${1:a}, ${2:b})', isSnippet: true, doc: 'Computes greatest common divisor of a and b (<numeric>, C++17).' },
  { label: 'lcm', kind: 'Function', insert: 'lcm(${1:a}, ${2:b})', isSnippet: true, doc: 'Computes least common multiple of a and b (<numeric>, C++17).' },
  { label: 'getline', kind: 'Function', insert: 'getline(${1:cin}, ${2:line})', isSnippet: true, signature: 'istream& getline(istream& input, string& str)', doc: 'Extracts characters from input into str until newline.' },
  { label: 'to_string', kind: 'Function', insert: 'to_string(${1:val})', isSnippet: true, signature: 'string to_string(int/long/double value)', doc: 'Converts a numeric value to std::string.' },
  { label: 'stoi', kind: 'Function', insert: 'stoi(${1:str})', isSnippet: true, doc: 'Converts string to signed int.' },
  { label: 'stoll', kind: 'Function', insert: 'stoll(${1:str})', isSnippet: true, doc: 'Converts string to signed long long.' },
  { label: 'stod', kind: 'Function', insert: 'stod(${1:str})', isSnippet: true, doc: 'Converts string to double.' },
  { label: 'fixed', kind: 'Variable', insert: 'fixed', doc: 'Use fixed floating-point notation (<iomanip>).' },
  { label: 'setprecision', kind: 'Function', insert: 'setprecision(${1:6})', isSnippet: true, doc: 'Sets decimal precision for floating-point output (<iomanip>).' },
  { label: 'setw', kind: 'Function', insert: 'setw(${1:width})', isSnippet: true, doc: 'Sets field width (<iomanip>).' },
  { label: 'move', kind: 'Function', insert: 'move(${1:x})', isSnippet: true, doc: 'Obtains an rvalue reference to its argument (<utility>).' },
  { label: 'numeric_limits', kind: 'Class', insert: 'numeric_limits<${1:int}>::max()', isSnippet: true, doc: 'Provides standardized way to query properties of arithmetic types (<limits>).' }
];

export const CPP_KEYWORDS = [
  'alignas', 'alignof', 'auto', 'bool', 'break', 'case', 'catch', 'char',
  'class', 'const', 'constexpr', 'continue', 'decltype', 'default', 'delete',
  'do', 'double', 'else', 'enum', 'explicit', 'export', 'extern', 'false',
  'float', 'for', 'friend', 'goto', 'if', 'inline', 'int', 'long', 'mutable',
  'namespace', 'new', 'noexcept', 'nullptr', 'operator', 'override', 'private',
  'protected', 'public', 'return', 'short', 'signed', 'sizeof', 'static',
  'static_cast', 'struct', 'switch', 'template', 'this', 'throw', 'true',
  'try', 'typedef', 'typename', 'union', 'unsigned', 'using', 'virtual',
  'void', 'volatile', 'while', 'size_t', 'int64_t', 'uint64_t'
];

export const CPP_SNIPPETS = [
  { label: 'cpp_boilerplate', kind: 'Snippet', insert: '#include <iostream>\n#include <vector>\n#include <string>\n#include <algorithm>\nusing namespace std;\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    ${0}\n    return 0;\n}', doc: 'C++ Competitive / Solution Boilerplate' },
  { label: 'for_range', kind: 'Snippet', insert: 'for (const auto& ${1:item} : ${2:container}) {\n    ${0}\n}', doc: 'Range-based for loop' },
  { label: 'for_idx', kind: 'Snippet', insert: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ++${1:i}) {\n    ${0}\n}', doc: 'Indexed for loop' },
  { label: 'class_def', kind: 'Snippet', insert: 'class ${1:ClassName} {\npublic:\n    ${1:ClassName}() {}\n    ${0}\nprivate:\n};', doc: 'C++ Class definition' },
  { label: 'struct_def', kind: 'Snippet', insert: 'struct ${1:Node} {\n    ${2:int val;}\n    ${0}\n};', doc: 'C++ Struct definition' },
  { label: 'lambda', kind: 'Snippet', insert: '[${1:&}](${2:auto a, auto b}) {\n    ${0}\n}', doc: 'C++ Lambda expression' },
  { label: 'sort_vec', kind: 'Snippet', insert: 'sort(${1:vec}.begin(), ${1:vec}.end());', doc: 'Sort container ascending' }
];

// Header requirements mapping for diagnostics & quick fixes
export const C_REQUIRED_HEADER_MAP = (() => {
  const m = {};
  for (const fn of C_FUNCTIONS) {
    m[fn.label] = fn.header;
  }
  m.FILE = 'stdio.h';
  m.stdin = 'stdio.h';
  m.stdout = 'stdio.h';
  m.stderr = 'stdio.h';
  m.EOF = 'stdio.h';
  m.INT_MAX = 'limits.h';
  m.INT_MIN = 'limits.h';
  m.LLONG_MAX = 'limits.h';
  m.int64_t = 'stdint.h';
  m.uint64_t = 'stdint.h';
  m.int32_t = 'stdint.h';
  m.uint8_t = 'stdint.h';
  m.bool = 'stdbool.h';
  return m;
})();

export const CPP_REQUIRED_HEADER_MAP = {
  cout: 'iostream',
  cin: 'iostream',
  cerr: 'iostream',
  endl: 'iostream',
  vector: 'vector',
  string: 'string',
  getline: 'string',
  to_string: 'string',
  stoi: 'string',
  stoll: 'string',
  stod: 'string',
  string_view: 'string_view',
  map: 'map',
  multimap: 'map',
  unordered_map: 'unordered_map',
  set: 'set',
  multiset: 'set',
  unordered_set: 'unordered_set',
  queue: 'queue',
  priority_queue: 'queue',
  stack: 'stack',
  deque: 'deque',
  list: 'list',
  array: 'array',
  pair: 'utility',
  make_pair: 'utility',
  move: 'utility',
  tuple: 'tuple',
  make_tuple: 'tuple',
  sort: 'algorithm',
  stable_sort: 'algorithm',
  reverse: 'algorithm',
  lower_bound: 'algorithm',
  upper_bound: 'algorithm',
  binary_search: 'algorithm',
  max_element: 'algorithm',
  min_element: 'algorithm',
  next_permutation: 'algorithm',
  accumulate: 'numeric',
  iota: 'numeric',
  gcd: 'numeric',
  lcm: 'numeric',
  unique_ptr: 'memory',
  shared_ptr: 'memory',
  make_unique: 'memory',
  make_shared: 'memory',
  stringstream: 'sstream',
  istringstream: 'sstream',
  ostringstream: 'sstream',
  ifstream: 'fstream',
  ofstream: 'fstream',
  bitset: 'bitset',
  setprecision: 'iomanip',
  setw: 'iomanip',
  fixed: 'iomanip',
  numeric_limits: 'limits',
  optional: 'optional',
  variant: 'variant',
  function: 'functional',
  sqrt: 'cmath',
  pow: 'cmath',
  abs: 'cmath',
  floor: 'cmath',
  ceil: 'cmath',
  printf: 'cstdio',
  scanf: 'cstdio',
  malloc: 'cstdlib',
  free: 'cstdlib',
  strlen: 'cstring',
  memset: 'cstring',
  memcpy: 'cstring'
};

export const C_SIGNATURES = (() => {
  const m = {};
  for (const fn of C_FUNCTIONS) {
    m[fn.label] = { signature: fn.signature, doc: `${fn.doc} (<${fn.header}>)` };
  }
  return m;
})();

export const CPP_SIGNATURES = (() => {
  const m = { ...C_SIGNATURES };
  for (const item of CPP_STD_ITEMS) {
    if (item.signature) {
      m[item.label] = { signature: item.signature, doc: item.doc };
      m[`std::${item.label}`] = { signature: item.signature, doc: item.doc };
    }
  }
  for (const members of Object.values(CPP_CONTAINER_MEMBERS)) {
    for (const mem of members) {
      if (mem.signature && !m[mem.label]) {
        m[mem.label] = { signature: mem.signature, doc: mem.doc };
      }
    }
  }
  return m;
})();
