"""Where a loop can best go back to its start: python3 seam.py file.mp3 seconds -> the moment (s) at which both ends match best"""
import subprocess, sys, numpy as np
SR = 44100
def dec(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
def seam(p, sec, lo=.03, hi=.18):
    b = dec(p); L = int(round(sec * SR)); a, z = int(lo * SR), int(hi * SR); d = ((b[a - 40:z + 40] - b[a - 40 + L:z + 40 + L]) ** 2).sum(1); near = np.convolve(d, np.hanning(49), 'same')[40:-40]; k = int(np.argmin(near)) + a; step = np.abs(b[k] - b[k + L - 1]).max(); usual = np.percentile(np.abs(np.diff(b, axis=0)).max(1), 90); return round(k / SR, 4), float(step), float(usual)
if __name__ == '__main__':
    for p in sys.argv[2:]: print(p.split('/')[-1], seam(p, float(sys.argv[1])))
