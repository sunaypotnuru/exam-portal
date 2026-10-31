#!/usr/bin/env python3
import sys
import asyncio
sys.path.insert(0, '/app/backend')
import polyglot_sandbox as ps

async def test_c():
    code = '''#include <stdio.h>
int main() {
    printf("42\\n");
    return 0;
}'''
    files = [{
        'file_path': 'test.c',
        'file_content': code,
        'is_directory': False
    }]
    result = await ps.execute('test-slot', 'TEST001', files, 'test.c', '', None, 5, None)
    return result

result = asyncio.run(test_c())
print('Exit code:', result.get('exit_code'))
print('Success:', result.get('success'))
print('Stdout:', repr(result.get('stdout')))
print('Stderr:', repr(result.get('stderr')[:300]))
print('Phase:', result.get('phase'))
print('Language:', result.get('language'))
