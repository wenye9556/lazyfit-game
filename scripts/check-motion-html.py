import re
html = open('motion-test.html', encoding='utf-8').read()
m = re.search(r'<script type="module">(.*?)</script>', html, re.S)
open('.screenshots/_check-motion.mjs', 'w', encoding='utf-8').write(m.group(1))
print('extracted', len(m.group(1)), 'chars')
