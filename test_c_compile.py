#!/usr/bin/env python3
import sys
sys.path.insert(0, '/app/backend')
import polyglot_sandbox as ps

code = '#include <stdio.h>\nint main() { printf("42\\n"); return 0; }'
result = ps.run_code('test.c', code, '', 5)
print('Exit code:', result['exit_code'])
print('Stdout:', repr(result['stdout']))
print('Stderr:', repr(result['stderr'][:500]))
print('Diagnostics:', repr(result['diagnostics'][:500] if result['diagnostics'] else 'none'))
