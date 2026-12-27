"""What does it sound like? python3 ears.py file... : the classes a sound recognizer (YAMNet) hears, second by second."""
import sys, csv, subprocess, numpy as np
from ai_edge_litert.interpreter import Interpreter
NAMES = [r[2] for r in list(csv.reader(open('/home/claude/yam/classes.csv')))[1:]]
_i = Interpreter('/home/claude/yam/yamnet.tflite'); _i.allocate_tensors(); _in = _i.get_input_details()[0]['index']; _out = _i.get_output_details()[0]['index']
def load(path, sr=16000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32)
def hear(x, hop=7800):
    out = []
    for i in range(0, max(1, len(x) - 15599), hop):
        w = np.zeros(15600, np.float32); s = x[i:i + 15600]; w[:len(s)] = s; _i.set_tensor(_in, w[None]); _i.invoke(); out.append(_i.get_tensor(_out)[0].copy())
    return np.array(out)
def top(x, n=8):
    s = hear(x); m = s.mean(0); return [(NAMES[i], round(float(m[i]), 2), round(float(s[:, i].max()), 2)) for i in np.argsort(-m)[:n]]
if __name__ == '__main__':
    for f in sys.argv[1:]:
        x = load(f); p = np.abs(x).max(); x = x * (.5 / p) if p > 0 else x; print(f'{f.split("/")[-1]} ({len(x) / 16000:.1f} s): ' + ', '.join(f'{a} {b:.2f}/{c:.2f}' for a, b, c in top(x)))
