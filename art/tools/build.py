import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import students
parts=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['yize','maiqi','islands']
if 'yize' in parts: students.build(False)
if 'maiqi' in parts: students.build(True)
if 'islands' in parts:
    import campus
    campus.build()
