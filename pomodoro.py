# -*- coding: utf-8 -*-
import tkinter as tk
from tkinter import ttk
import winsound

# ── 默认配置 ──────────────────────────────────────────
DEFAULT = {"work": 25, "short": 5, "long": 15, "long_after": 4}

# 快速专注预设（分钟）
QUICK_PRESETS = [1, 3, 5, 25]

COLORS = {
    "work":  {"accent": "#e94560"},
    "short": {"accent": "#4ecdc4"},
    "long":  {"accent": "#a8dadc"},
}
BG      = "#16213e"
BG_CARD = "#1a1a2e"
BTN_BG  = "#2a2a4a"
BTN_HOV = "#3a3a6a"
FG      = "#eaeaea"
FG_DIM  = "#666"

CANVAS_SIZE = 300
RING_R = 120
RING_W = 14
CX = CY = CANVAS_SIZE // 2


class PomodoroApp:
    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title("番茄钟")
        self.root.resizable(False, False)
        self.root.configure(bg=BG)

        # 运行时配置（可由设置修改）
        self.cfg = dict(DEFAULT)

        self._running   = False
        self._paused    = False
        self._job       = None
        self._mode      = "work"
        self._sessions  = 0
        self._remaining = self.cfg["work"] * 60
        self._total     = self.cfg["work"] * 60
        self._accent    = COLORS["work"]["accent"]

        self._build_ui()
        self._update_display()

    # ── UI ────────────────────────────────────────────
    def _build_ui(self):
        root = self.root

        self.lbl_mode = tk.Label(root, text="专注", font=("微软雅黑", 18, "bold"),
                                 bg=BG, fg=self._accent)
        self.lbl_mode.pack(pady=(18, 0))

        self.canvas = tk.Canvas(root, width=CANVAS_SIZE, height=CANVAS_SIZE,
                                bg=BG, highlightthickness=0)
        self.canvas.pack()

        self.lbl_count = tk.Label(root, text="🍅 × 0", font=("微软雅黑", 13),
                                  bg=BG, fg=FG_DIM)
        self.lbl_count.pack(pady=(0, 6))

        # ── 快速预设行 ──
        preset_frame = tk.Frame(root, bg=BG)
        preset_frame.pack(pady=(0, 8))

        tk.Label(preset_frame, text="快速专注：", font=("微软雅黑", 10),
                 bg=BG, fg=FG_DIM).pack(side="left", padx=(0, 4))

        self._preset_btns = []
        for m in QUICK_PRESETS:
            b = tk.Button(preset_frame, text=f"{m}分钟",
                          font=("微软雅黑", 10), relief="flat", cursor="hand2",
                          bg=BTN_BG, fg=FG,
                          activebackground=BTN_HOV, activeforeground=FG,
                          command=lambda minutes=m: self._apply_quick_preset(minutes))
            b.pack(side="left", padx=3, ipadx=4, ipady=3)
            self._preset_btns.append((m, b))

        # ── 主控按钮 ──
        btn_frame = tk.Frame(root, bg=BG)
        btn_frame.pack(pady=(0, 16))

        btn_cfg = dict(font=("微软雅黑", 13), width=6, relief="flat", cursor="hand2",
                       bg=BTN_BG, fg=FG,
                       activebackground=BTN_HOV, activeforeground=FG)

        self.btn_start = tk.Button(btn_frame, text="开始", command=self._start_pause, **btn_cfg)
        self.btn_start.grid(row=0, column=0, padx=6, ipadx=6, ipady=6)

        self.btn_reset = tk.Button(btn_frame, text="重置", command=self._reset, **btn_cfg)
        self.btn_reset.grid(row=0, column=1, padx=6, ipadx=6, ipady=6)

        self.btn_skip = tk.Button(btn_frame, text="跳过", command=self._skip, **btn_cfg)
        self.btn_skip.grid(row=0, column=2, padx=6, ipadx=6, ipady=6)

        self.btn_cfg = tk.Button(btn_frame, text="设置", command=self._open_settings, **btn_cfg)
        self.btn_cfg.grid(row=0, column=3, padx=6, ipadx=6, ipady=6)

    # ── 快速预设 ──────────────────────────────────────
    def _apply_quick_preset(self, minutes: int):
        self._stop_timer()
        self._mode = "work"
        secs = minutes * 60
        self._remaining = secs
        self._total     = secs
        self._accent    = COLORS["work"]["accent"]
        mode_names = {"work": "专注", "short": "短休息", "long": "长休息"}
        self.lbl_mode.configure(text=f"{minutes}分钟专注", fg=self._accent)
        self._update_display()

    # ── 设置弹窗 ──────────────────────────────────────
    def _open_settings(self):
        if hasattr(self, "_settings_win") and self._settings_win.winfo_exists():
            self._settings_win.lift()
            return

        win = tk.Toplevel(self.root)
        win.title("时长设置")
        win.resizable(False, False)
        win.configure(bg=BG)
        win.grab_set()
        self._settings_win = win

        # 居中于主窗口
        self.root.update_idletasks()
        rx = self.root.winfo_x() + self.root.winfo_width()  // 2
        ry = self.root.winfo_y() + self.root.winfo_height() // 2
        sw, sh = 280, 260
        win.geometry(f"{sw}x{sh}+{rx - sw//2}+{ry - sh//2}")

        pad = dict(padx=20, pady=6, sticky="w")
        lbl_cfg = dict(bg=BG, fg=FG, font=("微软雅黑", 12))
        spn_cfg = dict(width=5, font=("微软雅黑", 12),
                       bg=BTN_BG, fg=FG, insertbackground=FG,
                       buttonbackground=BTN_BG, relief="flat")

        fields = [
            ("专注时长（分钟）",   "work",       1,  90),
            ("短休息时长（分钟）", "short",      1,  30),
            ("长休息时长（分钟）", "long",       5,  60),
            ("每N个番茄长休息",    "long_after", 2,  10),
        ]
        vars_ = {}
        for i, (label, key, lo, hi) in enumerate(fields):
            tk.Label(win, text=label, **lbl_cfg).grid(row=i, column=0, **pad)
            v = tk.IntVar(value=self.cfg[key])
            spn = tk.Spinbox(win, from_=lo, to=hi, textvariable=v, **spn_cfg)
            spn.grid(row=i, column=1, padx=(0, 20), pady=6)
            vars_[key] = v

        def _save():
            for key, v in vars_.items():
                self.cfg[key] = v.get()
            # 如果当前未运行，刷新当前阶段时长
            if not self._running:
                durations = {"work": self.cfg["work"],
                             "short": self.cfg["short"],
                             "long": self.cfg["long"]}
                secs = durations.get(self._mode, self.cfg["work"]) * 60
                self._remaining = secs
                self._total     = secs
                self._update_display()
            win.destroy()

        btn_row = tk.Frame(win, bg=BG)
        btn_row.grid(row=len(fields), column=0, columnspan=2, pady=14)

        b_cfg = dict(font=("微软雅黑", 12), relief="flat", cursor="hand2",
                     bg=BTN_BG, fg=FG,
                     activebackground=BTN_HOV, activeforeground=FG)
        tk.Button(btn_row, text="保存", width=7, command=_save, **b_cfg).pack(side="left", padx=10, ipadx=4, ipady=4)
        tk.Button(btn_row, text="取消", width=7, command=win.destroy, **b_cfg).pack(side="left", padx=10, ipadx=4, ipady=4)

    # ── 主题 ─────────────────────────────────────────
    def _apply_theme(self):
        self._accent = COLORS[self._mode]["accent"]
        names = {"work": "专注", "short": "短休息", "long": "长休息"}
        self.lbl_mode.configure(text=names[self._mode], fg=self._accent)

    # ── 圆环 ──────────────────────────────────────────
    def _draw_ring(self, fraction: float):
        self.canvas.delete("all")
        self.canvas.create_oval(
            CX - RING_R, CY - RING_R, CX + RING_R, CY + RING_R,
            outline="#2a2a4a", width=RING_W
        )
        extent = -360 * fraction
        if abs(extent) > 0.5:
            self.canvas.create_arc(
                CX - RING_R, CY - RING_R, CX + RING_R, CY + RING_R,
                start=90, extent=extent,
                outline=self._accent, width=RING_W, style="arc"
            )
        mins, secs = divmod(self._remaining, 60)
        self.canvas.create_text(CX, CY - 12,
                                text=f"{mins:02d}:{secs:02d}",
                                font=("Consolas", 46, "bold"), fill=FG)
        sub = {"work": "保持专注", "short": "休息一下", "long": "好好放松"}.get(self._mode, "")
        self.canvas.create_text(CX, CY + 36, text=sub,
                                font=("微软雅黑", 11), fill=FG_DIM)

    # ── 刷新 ─────────────────────────────────────────
    def _update_display(self):
        fraction = self._remaining / self._total if self._total > 0 else 1.0
        self._draw_ring(fraction)
        self.lbl_count.configure(text=f"🍅 × {self._sessions}")
        self.btn_start.configure(
            text="暂停" if (self._running and not self._paused) else "开始")

    # ── 计时 ─────────────────────────────────────────
    def _tick(self):
        if not self._running or self._paused:
            return
        if self._remaining > 0:
            self._remaining -= 1
            self._update_display()
            self._job = self.root.after(1000, self._tick)
        else:
            self._on_phase_done()

    def _on_phase_done(self):
        self._running = False
        self._beep_done()
        if self._mode == "work":
            self._sessions += 1
            if self._sessions % self.cfg["long_after"] == 0:
                self._switch_mode("long")
            else:
                self._switch_mode("short")
        else:
            self._switch_mode("work")
        self._update_display()

    def _beep_done(self):
        try:
            for _ in range(3):
                winsound.Beep(880, 200)
                winsound.Beep(1100, 200)
        except Exception:
            pass

    def _switch_mode(self, mode: str):
        self._mode = mode
        secs = self.cfg[mode] * 60
        self._remaining = secs
        self._total     = secs
        self._apply_theme()

    def _stop_timer(self):
        if self._job:
            self.root.after_cancel(self._job)
            self._job = None
        self._running = False
        self._paused  = False

    # ── 按钮 ─────────────────────────────────────────
    def _start_pause(self):
        if not self._running:
            self._running = True
            self._paused  = False
            self._tick()
        else:
            self._paused = not self._paused
            if not self._paused:
                self._tick()
        self._update_display()

    def _reset(self):
        self._stop_timer()
        durations = {"work": self.cfg["work"],
                     "short": self.cfg["short"],
                     "long": self.cfg["long"]}
        secs = durations.get(self._mode, self.cfg["work"]) * 60
        self._remaining = secs
        self._total     = secs
        self._update_display()

    def _skip(self):
        self._stop_timer()
        self._on_phase_done()


# ── 入口 ─────────────────────────────────────────────
def main():
    root = tk.Tk()
    root.update_idletasks()
    w, h = 370, 560
    sx = (root.winfo_screenwidth()  - w) // 2
    sy = (root.winfo_screenheight() - h) // 2
    root.geometry(f"{w}x{h}+{sx}+{sy}")
    root.configure(bg=BG)
    PomodoroApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
