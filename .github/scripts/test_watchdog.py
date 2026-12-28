#!/usr/bin/env python3
"""看門狗測試（2026-12-28）：正常不吵、出錯只提醒一次、新版本沒上線會提醒。只印不發。"""
import os
import sys
import tempfile
from pathlib import Path

os.environ["WATCHDOG_DRY_RUN"] = "1"
for k in ("TG_BOT_TOKEN", "TG_ADMIN_CHAT_ID", "CORE_REPO_TOKEN", "GITHUB_STEP_SUMMARY"):
    os.environ.pop(k, None)
sys.path.insert(0, str(Path(__file__).resolve().parent))
os.chdir(tempfile.mkdtemp())
import watchdog as w

FAILS, sent = [], []
core_pending = w.core_pending
w.send_alert = lambda problems, **k: sent.append([label for label, _ in problems]) or True
STEPS_OK = {k: {"outcome": "success"} for k in w.STEP_LABELS}


def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond:
        FAILS.append(name)


def job(state, steps=STEPS_OK, lines=(), pending=()):
    sent.clear()
    w.core_pending = lambda: list(pending)
    w.mode_job(state, steps, list(lines))
    return [x for group in sent for x in group]


st = {}
check("正常執行不提醒", job(st) == [])
bad = {**STEPS_OK, "crawl": {"outcome": "failure"}}
check("爬蟲失敗會提醒", "爬蟲執行失敗" in job(st, bad))
check("同一天同一問題不重複提醒", job(st, bad) == [])
st = {}
check("新版本第一輪還沒上線：先不提醒", job(st, pending=["a"]) == [])
check("第二輪還是沒上線：提醒", job(st, pending=["a"]) == ["爬蟲有新版本沒上線"])
st = {}
job(st, pending=["a"])
check("上線後不提醒", job(st) == [])
check("沒有金鑰時查詢不出錯", core_pending() == [])
sys.exit(1 if FAILS else 0)
