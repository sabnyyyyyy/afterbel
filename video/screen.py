"""Records the Afterbell tab of the Edge window on this screen into public/clips/<name>.

    python video/screen.py NAME          record until the file logs/stop-screen appears (30 minutes at most)
    python video/screen.py NAME --check  save one picture and stop

Only the page area is saved, without tabs, address bar or taskbar, and only while Afterbell or
MetaMask is the window in front. Nothing is saved while any other tab or program is in front.
"""
import ctypes, json, os, sys, time
import win32api, win32gui
from PIL import ImageGrab

ctypes.windll.shcore.SetProcessDpiAwareness(2)
HERE = os.path.dirname(os.path.abspath(__file__))
STOP = os.path.join(HERE, '..', 'logs', 'stop-screen')
FPS, LONGEST = 20, 1800
TOOLBAR = 101  # Edge's tabs and address bar at this screen's scale
PAGE = 1440  # width the video uses for a page
name, check = sys.argv[1], '--check' in sys.argv
folder = os.path.join(HERE, 'public', 'clips', name)


def edge():
    found = []
    def look(window, _):
        if win32gui.IsWindowVisible(window) and win32gui.GetWindowText(window).startswith('Afterbell'):
            found.append(window)
    win32gui.EnumWindows(look, None)
    return found[0] if found else None


def page(window):
    """The rectangle of the web page: the window without its tabs and address bar."""
    _, _, width, height = win32gui.GetClientRect(window)
    x, y = win32gui.ClientToScreen(window, (0, 0))
    x, y, right, bottom = max(x, 0), max(y, 0), x + width, y + height
    return x, y + TOOLBAR, min(right, 1920), min(bottom, 1020)


def allowed():
    title = win32gui.GetWindowText(win32gui.GetForegroundWindow())
    return title.startswith('Afterbell') or title.startswith('MetaMask')


window = edge()
if not window:
    sys.exit('No Edge window shows the Afterbell tab.')
left, top, right, bottom = page(window)
right, bottom = left + (right - left) // 2 * 2, top + (bottom - top) // 2 * 2
print('area', left, top, right, bottom, flush=True)
if not check and os.path.exists(os.path.join(folder, 'clip.json')):
    sys.exit(f'{name} exists already.')
os.makedirs(folder, exist_ok=True)
if os.path.exists(STOP):
    os.remove(STOP)

unit = PAGE / (right - left)
clock, frames, pointer, last, was_down, before = 0.0, [], [], None, False, None
begun = time.time()
while time.time() - begun < LONGEST and not os.path.exists(STOP):
    tick = time.time()
    if allowed():
        picture = ImageGrab.grab((left, top, right, bottom), all_screens=True)
        x, y = win32api.GetCursorPos()
        down = win32api.GetAsyncKeyState(1) < 0
        if allowed():
            clock += min(tick - before, 0.5) if before else 0  # time spent in other windows is left out
            before = tick
            raw = picture.tobytes()
            if raw != last:
                file = f'{len(frames):05d}.jpg'
                picture.save(os.path.join(folder, file), quality=93, subsampling=0)
                frames.append({'t': round(clock, 3), 'file': file})
                if len(frames) == 1:
                    print('recording', flush=True)
                last = raw
            spot = {'t': round(clock, 3), 'x': round((x - left) * unit, 1), 'y': round((y - top) * unit, 1)}
            if down and not was_down:
                spot['click'] = True
            pointer.append(spot)
            was_down = down
            if check:
                break
    elif check:
        sys.exit('Another window is in front: nothing saved.')
    else:
        before = None
    time.sleep(max(0, 1 / FPS - (time.time() - tick)))

with open(os.path.join(folder, 'clip.json'), 'w') as out:
    json.dump({
        'scene': 'screen', 'recorded': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(begun)),
        'height': round((bottom - top) * unit, 1), 'frames': frames, 'pointer': pointer, 'marks': [],
    }, out)
print(len(frames), 'pictures,', round(clock), 's', flush=True)
