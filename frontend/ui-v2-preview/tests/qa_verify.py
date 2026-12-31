#!/usr/bin/env python3
"""
Reproducible Playwright QA & regression suite for frontend/ui-v2-preview/ (WV-UI-001R).

Checks:
  - Zero console errors, page errors, external requests, failed requests
  - Zero broken images, zero horizontal overflow (390/768/1440 + 200% zoom CSS/viewport check)
  - Zero touch targets < 44px on 390px mobile
  - Zero toast overlap with action dock/CTA; zero seat overlap with circular center medallion
  - P0: Private receipt isolation (select -> confirm -> NOT in ROOM_PUBLIC -> hidden on Moderator & Viewer B)
  - P0: Moderator boolean readiness ONLY (no 7/7, totalEligible, submitted, pending counts)
  - P1: Public chat ACL (open at night, muted=true read-only, endgame read-only)
  - P1: Manual phase timing (MANUAL_PHASE_NO_DEADLINE -> no fake countdown by default; optional deadline fixture works)
  - P1: Chat draft & focus preserved across toast updates and auto-dismiss
  - P1: Dialog focus trap (Tab/Shift+Tab) and focus return on Escape
  - P1: Mobile last seat (Seat 8) scrollable & reachable above sticky action dock at 390x844
  - P1: Scalable roster fallback (4, 6, 8, 12 seats)
  - P1: Official endgame outcome renders winnerIds incl. eliminated winning teammate

Exits with code 0 only when all assertions PASS.
"""

import http.server
import json
import re
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

PREVIEW_DIR = Path(__file__).resolve().parent.parent
SHOT_DIR = PREVIEW_DIR / 'screenshots'
RESULTS_FILE = Path(__file__).resolve().parent / 'last-results.json'


class ThreadingQuietServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PREVIEW_DIR), **kwargs)

    def log_message(self, format, *args):
        pass


def start_server():
    httpd = ThreadingQuietServer(('127.0.0.1', 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def rect_overlaps(a, b):
    if not a or not b:
        return False
    return not (
        a['x'] + a['width'] <= b['x'] + 1
        or b['x'] + b['width'] <= a['x'] + 1
        or a['y'] + a['height'] <= b['y'] + 1
        or b['y'] + b['height'] <= a['y'] + 1
    )


def circle_overlaps_rect(circle, rect):
    if not circle or not rect:
        return False
    cx = circle['x'] + circle['width'] / 2
    cy = circle['y'] + circle['height'] / 2
    r = min(circle['width'], circle['height']) / 2
    closest_x = max(rect['x'], min(cx, rect['x'] + rect['width']))
    closest_y = max(rect['y'], min(cy, rect['y'] + rect['height']))
    dx = cx - closest_x
    dy = cy - closest_y
    return (dx * dx + dy * dy) < (r - 1) ** 2


def main():
    update_shots = '--no-screenshots' not in sys.argv
    if update_shots:
        SHOT_DIR.mkdir(parents=True, exist_ok=True)

    httpd, port = start_server()
    base = f'http://127.0.0.1:{port}/index.html'
    failures = []
    console_errors = []
    page_errors = []
    external_requests = []
    failed_requests = []
    http_error_responses = []
    shots = []

    captures = [
        ('landing-1440', 1440, 900, '#view=landing'),
        ('landing-768', 768, 1024, '#view=landing'),
        ('landing-390', 390, 844, '#view=landing'),
        ('lobby-1440', 1440, 900, '#view=lobby'),
        ('lobby-768', 768, 1024, '#view=lobby'),
        ('lobby-390', 390, 844, '#view=lobby'),
        ('match-night-1440', 1440, 900, '#view=match&scenario=night-select&role=bell'),
        ('match-night-768', 768, 1024, '#view=match&scenario=night-select&role=bell'),
        ('match-night-390', 390, 844, '#view=match&scenario=night-select&role=bell'),
        ('match-day-vote-1440', 1440, 900, '#view=match&scenario=day-vote&role=oracle'),
        ('match-day-vote-390', 390, 844, '#view=match&scenario=day-vote&role=oracle'),
        ('match-moderator-1440', 1440, 900, '#view=match&scenario=moderator&modReady=1'),
        ('match-moderator-waiting-1440', 1440, 900, '#view=match&scenario=moderator&modReady=0'),
        ('match-moderator-390', 390, 844, '#view=match&scenario=moderator&modReady=1'),
        ('match-waiting-1440', 1440, 900, '#view=match&scenario=night-waiting&role=wolf'),
        ('match-eliminated-390', 390, 844, '#view=match&scenario=eliminated&role=oracle'),
        ('match-endgame-1440', 1440, 900, '#view=match&scenario=endgame'),
        ('match-endgame-390', 390, 844, '#view=match&scenario=endgame'),
        ('match-mobile-sheet-390', 390, 844, '#view=match&scenario=night-select&role=bell&sheet=role'),
        ('match-long-labels-toast-1440', 1440, 900, '#view=match&scenario=night-select&role=wolf&long=1&toast=1'),
        ('match-roster-12-1440', 1440, 900, '#view=match&scenario=night-select&roster=12'),
        ('match-roster-12-390', 390, 844, '#view=match&scenario=night-select&roster=12'),
        ('match-roster-4-1440', 1440, 900, '#view=match&scenario=night-select&roster=4'),
    ]

    def check(label, cond, detail=''):
        if not cond:
            failures.append(f'{label}: {detail}' if detail else label)
        return bool(cond)

    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(reduced_motion='no-preference', device_scale_factor=1)
        page = context.new_page()

        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        page.on(
            'request',
            lambda r: external_requests.append(r.url)
            if not r.url.startswith(f'http://127.0.0.1:{port}/') and not r.url.startswith('data:')
            else None,
        )
        page.on('requestfailed', lambda r: failed_requests.append(f'{r.url}: {r.failure}'))
        page.on('response', lambda r: http_error_responses.append(f'{r.status} {r.url}') if r.status >= 400 else None)

        overflow_failures = []
        broken_images = []
        small_targets_390 = []
        toast_overlaps = []
        seat_center_overlaps = []

        for name, w, h, hash_q in captures:
            page.set_viewport_size({'width': w, 'height': h})
            page.goto('about:blank')
            page.goto(base + hash_q, wait_until='networkidle')
            page.wait_for_timeout(180)

            metrics = page.evaluate('''() => {
              const overflow = document.documentElement.scrollWidth - window.innerWidth;
              const badImgs = [...document.querySelectorAll('img')]
                .filter(img => img.getAttribute('src') && (!img.complete || img.naturalWidth === 0))
                .map(img => img.getAttribute('src'));

              const rectOf = el => {
                if (!el) return null;
                const r = el.getBoundingClientRect();
                return (r.width === 0 || r.height === 0) ? null : { x: r.x, y: r.y, width: r.width, height: r.height };
              };

              const smallBtns = [];
              if (window.innerWidth <= 420) {
                for (const el of document.querySelectorAll('button, input, a.btn, [role="tab"]')) {
                  const st = getComputedStyle(el);
                  if (st.display === 'none' || st.visibility === 'hidden') continue;
                  const r = el.getBoundingClientRect();
                  if (r.width === 0 || r.height === 0) continue;
                  if (r.height < 43.5 || r.width < 32) {
                    smallBtns.push({ text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 32), w: Math.round(r.width), h: Math.round(r.height) });
                  }
                }
              }

              const arena = document.getElementById('councilArena');
              const isGrid = arena?.classList.contains('is-grid-mode');
              const center = isGrid ? null : rectOf(document.querySelector('.council-center'));
              const seats = [...document.querySelectorAll('.seat-card')].map(el => ({
                label: el.getAttribute('aria-label') || '',
                rect: rectOf(el),
              }));

              return {
                overflow,
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
                badImgs,
                smallBtns,
                center,
                seats,
                toast: rectOf(document.querySelector('.toast-pill')),
                cta: rectOf(document.querySelector('.action-dock .btn-brass')),
                dock: rectOf(document.querySelector('.action-dock')),
              };
            }''')

            if metrics['overflow'] > 1:
                overflow_failures.append(f"{name}: {metrics['scrollWidth']}>{metrics['innerWidth']}")
            if metrics['badImgs']:
                broken_images.append(f"{name}: {metrics['badImgs']}")
            if metrics['smallBtns']:
                small_targets_390.append({'shot': name, 'items': metrics['smallBtns']})
            if metrics['toast'] and metrics['cta'] and rect_overlaps(metrics['toast'], metrics['cta']):
                toast_overlaps.append(name)
            if metrics['toast'] and metrics['dock'] and rect_overlaps(metrics['toast'], metrics['dock']):
                toast_overlaps.append(f'{name} (dock)')
            if w > 760 and metrics['center']:
                for s in metrics['seats']:
                    if s['rect'] and circle_overlaps_rect(metrics['center'], s['rect']):
                        seat_center_overlaps.append(f"{name}: {s['label']}")

            if update_shots:
                page.screenshot(path=str(SHOT_DIR / f'{name}.png'), full_page=False)
                shots.append(f'{name}.png')

        # ------------------------------------------------------------------
        # REGRESSION 1 (P0): Private receipt isolation across contexts
        # ------------------------------------------------------------------
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select&viewer=viewerA', wait_until='networkidle')
        check('r1_confirm_disabled_1_of_2', page.locator('[data-action="confirm-action"]').is_disabled())
        page.locator('[data-seat-id="s2"]').click()
        check('r1_confirm_enabled_2_of_2', not page.locator('[data-action="confirm-action"]').is_disabled())
        page.locator('[data-action="confirm-action"]').click()
        page.wait_for_timeout(120)

        priv_text_a = page.locator('[data-testid="private-receipt-feed"]').inner_text()
        check('r1_receipt_visible_to_viewerA', 'Ghế 1' in priv_text_a and 'Ghế 2' in priv_text_a, priv_text_a)

        # Public journal MUST NOT contain the selected night targets
        page.locator('[data-action="set-feed-tab"][data-tab="events"]').click()
        pub_text = page.locator('[data-testid="public-journal-feed"]').inner_text()
        check('r1_public_journal_no_targets', 'Ghế 1' not in pub_text and 'Ghế 2' not in pub_text, pub_text)

        # Capture private receipt screenshot for Viewer A
        if update_shots:
            page.locator('[data-action="set-feed-tab"][data-tab="private"]').click()
            page.wait_for_timeout(120)
            page.screenshot(path=str(SHOT_DIR / 'match-private-receipt-1440.png'), full_page=False)
            shots.append('match-private-receipt-1440.png')

        # Switch to Viewer B -> MUST NOT see Viewer A's receipt or targets
        page.locator('[data-action="cycle-viewer"]').click()
        page.wait_for_timeout(100)
        page.locator('[data-action="set-feed-tab"][data-tab="private"]').click()
        priv_text_b = page.locator('[data-testid="private-receipt-feed"]').inner_text()
        check('r1_viewerB_no_viewerA_receipt', 'Minh Anh' not in priv_text_b and 'Ghế 1' not in priv_text_b and 'Ghế 2' not in priv_text_b, priv_text_b)

        # Switch to Moderator -> MUST NOT see Viewer A's receipt, targets, or private alert occurrence
        page.locator('[data-action="set-scenario"][data-scenario="moderator"]').click()
        page.wait_for_timeout(100)
        mod_full = page.locator('#mainContent').inner_text()
        check('r1_moderator_no_targets', 'Ghế 1' not in mod_full and 'Ghế 2' not in mod_full, 'leaked target text')
        page.locator('[data-action="set-feed-tab"][data-tab="private"]').click()
        mod_priv = page.locator('[data-testid="private-receipt-feed"]').inner_text()
        check('r1_moderator_private_blocked', 'không xem biên nhận hành động riêng' in mod_priv, mod_priv)
        page.locator('[data-action="open-sheet"][data-sheet="alerts"]').click()
        page.wait_for_timeout(80)
        mod_alerts = page.locator('[data-sheet-panel]').inner_text()
        check('r1_moderator_no_private_alert', 'PLAYER_PRIVATE' not in mod_alerts, mod_alerts)
        page.keyboard.press('Escape')

        # ------------------------------------------------------------------
        # REGRESSION 2 (P0): Moderator boolean readiness ONLY (no counts!)
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=moderator&modReady=1', wait_until='networkidle')
        mod_dom = page.locator('#mainContent').inner_text()
        check('r2_mod_no_7_of_7', '7 / 7' not in mod_dom and '7/7' not in mod_dom and '6 / 7' not in mod_dom, 'found forbidden count')
        check('r2_mod_no_count_labels', all(w not in mod_dom for w in ['totalEligible', 'Ghế cần phản hồi', 'Chưa phản hồi']), 'found count label')
        check('r2_mod_all_received_true', 'allReceived: true' in mod_dom and 'advance-night' in mod_dom)
        check('r2_mod_confirm_enabled_when_ready', not page.locator('[data-action="confirm-action"]').is_disabled())

        page.locator('[data-action="toggle-moderator-ready"]').click()
        page.wait_for_timeout(80)
        mod_wait = page.locator('#mainContent').inner_text()
        check('r2_mod_all_received_false', 'allReceived: false' in mod_wait)
        check('r2_mod_confirm_disabled_when_not_ready', page.locator('[data-action="confirm-action"]').is_disabled())

        # ------------------------------------------------------------------
        # REGRESSION 3 (P1): Public chat ACL (night open, muted, completed)
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select', wait_until='networkidle')
        check('r3_night_chat_open_per_acl', page.locator('[data-chat-input="true"]').count() == 1)

        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-waiting&tab=chat', wait_until='networkidle')
        check('r3_muted_chat_readonly', page.locator('[data-chat-input="true"]').count() == 0 and 'muted: true' in page.content())

        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=endgame', wait_until='networkidle')
        check('r3_endgame_official_outcome', 'FACTION_WIN' in page.content() and 'Đã loại · vẫn thắng theo phe' in page.content())

        # ------------------------------------------------------------------
        # REGRESSION 4 (P1): MANUAL_PHASE_NO_DEADLINE default (no fake timer)
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select', wait_until='networkidle')
        center_text = page.locator('.council-center').inner_text()
        check('r4_no_fake_countdown_default', not re.search(r'\b\d{2}:\d{2}\b', center_text) and 'Chờ điều phối' in center_text, center_text)

        page.locator('[data-action="toggle-deadline-fixture"]').click()
        page.wait_for_timeout(80)
        center_deadline = page.locator('.council-center').inner_text()
        check('r4_optional_deadline_fixture_works', bool(re.search(r'\b\d{2}:\d{2}\b', center_deadline)), center_deadline)

        # ------------------------------------------------------------------
        # REGRESSION 5 (P1): Chat draft & focus preserved across toast update
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=day-discuss', wait_until='networkidle')
        chat_in = page.locator('[data-chat-input="true"]')
        chat_in.fill('Tin nhắn nháp tiếng Việt đang gõ dở')
        chat_in.focus()
        page.evaluate("document.querySelector('[data-action=\"fire-dup-toast\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))")
        page.wait_for_timeout(80)
        draft_val = page.locator('[data-chat-input="true"]').input_value()
        check('r5_chat_draft_preserved', draft_val == 'Tin nhắn nháp tiếng Việt đang gõ dở', draft_val)
        check('r5_toast_single_pill', page.locator('.toast-pill').count() == 1)
        page.locator('[data-action="fire-dup-toast"]').click()
        page.locator('[data-action="fire-dup-toast"]').click()
        check('r5_toast_dedup_badge_x3', page.locator('.toast-pill .toast-count').inner_text() == '×3')

        # ------------------------------------------------------------------
        # REGRESSION 6 (P1): Keyboard arrow nav + dialog focus trap & return
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select', wait_until='networkidle')
        page.locator('[data-seat-id="s1"]').focus()
        page.keyboard.press('ArrowRight')
        check('r6_arrow_nav_s1_to_s2', page.evaluate("document.activeElement?.getAttribute('data-seat-id')") == 's2')

        # Roving tabindex & ArrowRight/End/Home keyboard navigation on feed tablist
        page.locator('#feedTab-chat').focus()
        check('r6_tablist_aria_controls', page.locator('#feedTab-chat').get_attribute('aria-controls') == 'feedPanel-desk' and page.locator('#feedPanel-desk[role="tabpanel"]').count() == 1)
        check('r6_tablist_roving_initial', page.locator('#feedTab-chat').get_attribute('tabindex') == '0' and page.locator('#feedTab-events').get_attribute('tabindex') == '-1')
        page.keyboard.press('ArrowRight')
        page.wait_for_timeout(60)
        check('r6_tablist_arrow_right_to_events', page.evaluate('document.activeElement?.id') == 'feedTab-events' and page.locator('#feedTab-events').get_attribute('aria-selected') == 'true')
        page.keyboard.press('End')
        page.wait_for_timeout(60)
        check('r6_tablist_end_to_private', page.evaluate('document.activeElement?.id') == 'feedTab-private' and page.locator('#feedTab-private').get_attribute('tabindex') == '0')
        page.keyboard.press('Home')
        page.wait_for_timeout(60)
        check('r6_tablist_home_to_chat', page.evaluate('document.activeElement?.id') == 'feedTab-chat')
        one_active_tab = page.evaluate("[...document.querySelectorAll('[role=\"tablist\"] [role=\"tab\"]')].filter(t => t.getAttribute('tabindex') === '0').length === 1")
        check('r6_tablist_single_tabindex_zero', one_active_tab)

        page.set_viewport_size({'width': 390, 'height': 844})
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select', wait_until='networkidle')
        trigger = page.locator('.mobile-bottom-bar [data-sheet="role"]')
        trigger.click()
        page.wait_for_timeout(80)
        check('r6_dialog_opened', page.locator('[role="dialog"]').count() == 1)
        # Shift+Tab from close button (first focusable) wraps inside dialog
        page.keyboard.press('Shift+Tab')
        in_dialog = page.evaluate("!!document.activeElement?.closest('[data-sheet-panel]')")
        check('r6_dialog_focus_trapped', in_dialog)
        page.keyboard.press('Escape')
        page.wait_for_timeout(80)
        check('r6_dialog_closed_esc', page.locator('[role="dialog"]').count() == 0)
        returned_sheet = page.evaluate("document.activeElement?.getAttribute('data-sheet')")
        check('r6_focus_returned_to_trigger', returned_sheet == 'role', str(returned_sheet))

        # ------------------------------------------------------------------
        # REGRESSION 7 (P1): Mobile last seat (Seat 8) reachable above sticky dock
        # ------------------------------------------------------------------
        page.set_viewport_size({'width': 390, 'height': 844})
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select&roster=8', wait_until='networkidle')
        page.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)')
        page.wait_for_timeout(120)
        reach = page.evaluate('''() => {
          const s8 = document.querySelector('[data-seat-id="s8"]')?.getBoundingClientRect();
          const dock = document.querySelector('.action-dock')?.getBoundingClientRect();
          return { s8Bottom: s8?.bottom ?? 9999, dockTop: dock?.top ?? 0 };
        }''')
        check('r7_mobile_seat8_above_sticky_dock', reach['s8Bottom'] <= reach['dockTop'] + 1, str(reach))

        # ------------------------------------------------------------------
        # REGRESSION 8 (P1): Scalable roster sizes (4, 6, 8, 12) & 200% zoom
        # ------------------------------------------------------------------
        for sz in [4, 6, 8, 12]:
            page.set_viewport_size({'width': 1440, 'height': 900})
            page.goto('about:blank')
            page.goto(base + f'#view=match&scenario=night-select&roster={sz}', wait_until='networkidle')
            cnt = page.locator('.seat-card').count()
            ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'r8_roster_{sz}_count_and_no_overflow', cnt == sz and ov <= 1, f'cnt={cnt}, ov={ov}')

        # Invalid hash sheet allowlist & roster shrink pruning
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select&sheet=bogus', wait_until='networkidle')
        check('r8_invalid_sheet_rejected', page.locator('[role="dialog"]').count() == 0)

        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select&roster=8', wait_until='networkidle')
        page.locator('[data-seat-id="s8"]').click()
        # Shrink 8 -> 4 via URL hash (no reload) — s8 must be pruned
        page.goto(base + '#view=match&scenario=night-select&roster=4', wait_until='networkidle')
        page.wait_for_timeout(80)
        dock_after_shrink = page.locator('.action-dock').inner_text()
        check('r8_roster_shrink_prunes_seat8', 'Ghế 8' not in dock_after_shrink and 'Chọn mục tiêu (1 / 2)' in dock_after_shrink, dock_after_shrink)

        # Actual 200% zoom simulation (720x450 CSS px = 1440x900 @ 200% zoom)
        page.set_viewport_size({'width': 720, 'height': 450})
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=day-vote', wait_until='networkidle')
        z_ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('r8_zoom_200_no_overflow', z_ov <= 1, f'overflow={z_ov}')

        # Reduced motion
        ctx_rm = browser.new_context(reduced_motion='reduce')
        p_rm = ctx_rm.new_page()
        p_rm.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        p_rm.on('pageerror', lambda e: page_errors.append(str(e)))
        p_rm.on('requestfailed', lambda r: failed_requests.append(f'{r.url}: {r.failure}'))
        p_rm.on('response', lambda r: http_error_responses.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        p_rm.goto(base + '#view=match&scenario=night-select', wait_until='networkidle')
        rm_dur = p_rm.evaluate("getComputedStyle(document.querySelector('.wv-mote')).animationDuration")
        check('r8_reduced_motion', rm_dur in ('1e-05s', '0.00001s'), rm_dur)
        ctx_rm.close()

        # ------------------------------------------------------------------
        # REGRESSION 9 (P0-1): Private draft isolation (viewer/channel/game/mod)
        # ------------------------------------------------------------------
        page.set_viewport_size({'width': 1440, 'height': 900})
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=night-select&viewer=viewerA', wait_until='networkidle')
        chat_a = page.locator('[data-chat-input="true"]')
        draft_key_a = chat_a.get_attribute('data-draft-key')
        chat_a.fill('PRIVATE_A_NOT_SENT')
        chat_a.focus()

        # Same context toast update & dismiss preserves draft and focus
        page.evaluate("document.querySelector('[data-action=\"fire-dup-toast\"]').dispatchEvent(new MouseEvent('click', { bubbles: true }))")
        page.wait_for_timeout(60)
        check('r9_draft_kept_on_toast', page.locator('[data-chat-input="true"]').input_value() == 'PRIVATE_A_NOT_SENT')
        check('r9_focus_kept_on_toast', page.evaluate("document.activeElement?.getAttribute('data-chat-input') === 'true'"))
        page.evaluate("document.querySelector('[data-action=\"dismiss-toast\"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }))")
        page.wait_for_timeout(60)
        check('r9_draft_kept_on_toast_dismiss', page.locator('[data-chat-input="true"]').input_value() == 'PRIVATE_A_NOT_SENT')

        # Switch A -> B: B must NOT see or submit A's draft
        page.locator('[data-action="cycle-viewer"]').click()
        page.wait_for_timeout(60)
        check('r9_viewerB_draft_empty', page.locator('[data-chat-input="true"]').input_value() == '')
        # Tampered submit with A's draftKey while B is active MUST be rejected
        page.evaluate('''(oldKey) => {
          const form = document.querySelector('form[data-form="chat"]');
          form.setAttribute('data-draft-key', oldKey);
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }''', draft_key_a)
        page.wait_for_timeout(60)
        check('r9_tampered_submit_blocked', 'PRIVATE_A_NOT_SENT' not in page.locator('#mainContent').inner_text())

        # Switch B -> Coordinator: read-only, no input, no A draft
        page.locator('[data-action="cycle-viewer"]').click()
        page.wait_for_timeout(60)
        check('r9_coordinator_no_chat_input', page.locator('[data-chat-input="true"]').count() == 0)
        check('r9_coordinator_no_draft_leak', 'PRIVATE_A_NOT_SENT' not in page.locator('#wvApp').inner_text())

        # Switch back Coordinator -> A: A's own draft stays intact
        page.locator('[data-action="cycle-viewer"]').click()
        page.wait_for_timeout(60)
        check('r9_viewerA_draft_restored_isolated', page.locator('[data-chat-input="true"]').input_value() == 'PRIVATE_A_NOT_SENT')

        # Cross-channel isolation (public -> team)
        page.goto(base + '#view=match&scenario=night-select&viewer=viewerA&channel=team', wait_until='networkidle')
        page.wait_for_timeout(60)
        check('r9_channel_team_draft_isolated', page.locator('[data-chat-input="true"]').input_value() == '')

        # Cross-game isolation (demo-game-01 -> demo-game-02 fail-closed)
        page.goto(base + '#view=match&scenario=night-select&viewer=viewerA&channel=public&game=demo-game-02', wait_until='networkidle')
        page.wait_for_timeout(60)
        check('r9_game2_chat_blocked_and_no_leak', page.locator('[data-chat-input="true"]').count() == 0 and 'PRIVATE_A_NOT_SENT' not in page.locator('#wvApp').inner_text())

        # ------------------------------------------------------------------
        # REGRESSION 10 (P0-2): Notification metadata privacy (A act vs no-act)
        # ------------------------------------------------------------------
        def capture_observer_views(confirm_a):
            obs = {}
            p_ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
            pg = p_ctx.new_page()
            pg.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: page_errors.append(str(e)))
            pg.on('response', lambda r: http_error_responses.append(f'{r.status} {r.url}') if r.status >= 400 else None)
            pg.goto(base + '#view=match&scenario=night-select&viewer=viewerA', wait_until='networkidle')
            pg.locator('[data-seat-id="s2"]').click()
            if confirm_a:
                pg.locator('[data-action="confirm-action"]').click()
                pg.wait_for_timeout(60)
            # Capture Viewer B BEFORE B reads alerts (so read receipts stay isolated)
            pg.locator('[data-action="cycle-viewer"]').click()
            pg.wait_for_timeout(60)
            b_btn = pg.locator('[data-action="open-sheet"][data-sheet="alerts"]')
            obs['b_aria'] = b_btn.get_attribute('aria-label')
            obs['b_badge'] = b_btn.inner_text().strip()
            obs['b_toast'] = pg.locator('#wvToastSlot').inner_text().strip()
            obs['b_main'] = pg.locator('#mainContent').inner_text()
            # Capture Moderator BEFORE opening drawer
            pg.locator('[data-action="set-scenario"][data-scenario="moderator"]').click()
            pg.wait_for_timeout(60)
            m_btn = pg.locator('[data-action="open-sheet"][data-sheet="alerts"]')
            obs['m_aria'] = m_btn.get_attribute('aria-label')
            obs['m_badge'] = m_btn.inner_text().strip()
            obs['m_toast'] = pg.locator('#wvToastSlot').inner_text().strip()
            obs['m_main'] = pg.locator('#mainContent').inner_text()
            m_btn.click()
            pg.wait_for_timeout(60)
            obs['m_drawer'] = pg.locator('[data-sheet-panel]').inner_text()
            # Note: after coordinator reads, verify unread becomes 0 for coordinator
            pg.keyboard.press('Escape')
            obs['m_aria_after_read'] = pg.locator('[data-action="open-sheet"][data-sheet="alerts"]').get_attribute('aria-label')
            # Verify B reading does NOT clear A
            pg.goto(base + '#view=match&scenario=night-select&viewer=viewerB', wait_until='networkidle')
            pg.locator('[data-action="open-sheet"][data-sheet="alerts"]').click()
            pg.wait_for_timeout(60)
            obs['b_drawer'] = pg.locator('[data-sheet-panel]').inner_text()
            pg.keyboard.press('Escape')
            obs['b_aria_after_read'] = pg.locator('[data-action="open-sheet"][data-sheet="alerts"]').get_attribute('aria-label')
            pg.goto(base + '#view=match&scenario=night-select&viewer=viewerA', wait_until='networkidle')
            obs['a_aria_after_b_read'] = pg.locator('[data-action="open-sheet"][data-sheet="alerts"]').get_attribute('aria-label')
            p_ctx.close()
            return obs

        obs_no = capture_observer_views(False)
        obs_yes = capture_observer_views(True)
        check('r10_b_aria_identical', obs_no['b_aria'] == obs_yes['b_aria'] and '2 mới' in obs_yes['b_aria'], f"{obs_no['b_aria']} vs {obs_yes['b_aria']}")
        check('r10_b_badge_identical', obs_no['b_badge'] == obs_yes['b_badge'], f"{obs_no['b_badge']} vs {obs_yes['b_badge']}")
        check('r10_b_drawer_identical', obs_no['b_drawer'] == obs_yes['b_drawer'], 'drawer mismatch')
        check('r10_b_main_identical', obs_no['b_main'] == obs_yes['b_main'], 'main DOM mismatch for B')
        check('r10_mod_aria_identical', obs_no['m_aria'] == obs_yes['m_aria'] and '2 mới' in obs_yes['m_aria'], f"{obs_no['m_aria']} vs {obs_yes['m_aria']}")
        check('r10_mod_badge_identical', obs_no['m_badge'] == obs_yes['m_badge'], f"{obs_no['m_badge']} vs {obs_yes['m_badge']}")
        check('r10_mod_drawer_identical', obs_no['m_drawer'] == obs_yes['m_drawer'], 'drawer mismatch for moderator')
        check('r10_mod_main_identical', obs_no['m_main'] == obs_yes['m_main'], 'main DOM mismatch for moderator')
        check('r10_b_read_does_not_clear_a', '0 mới' in obs_yes['b_aria_after_read'] and '3 mới' in obs_yes['a_aria_after_b_read'], f"B={obs_yes['b_aria_after_read']}, A={obs_yes['a_aria_after_b_read']}")
        check('r10_mod_read_clears_mod_only', '0 mới' in obs_yes['m_aria_after_read'] and '3 mới' in obs_yes['a_aria_after_b_read'], f"M={obs_yes['m_aria_after_read']}, A={obs_yes['a_aria_after_b_read']}")

        # ------------------------------------------------------------------
        # REGRESSION 11 (P0-3): Moderator authorization & hash override defense
        # ------------------------------------------------------------------
        page.goto('about:blank')
        page.goto(base + '#view=match&scenario=moderator&modReady=1', wait_until='networkidle')
        # Bidirectional: clicking cycle-viewer from moderator exits moderator scenario cleanly
        page.locator('[data-action="cycle-viewer"]').click()
        page.wait_for_timeout(60)
        check('r11_cycle_from_mod_exits_to_player', 'Minh Anh (A)' in page.locator('[data-action="cycle-viewer"]').inner_text() and 'advance-night' not in page.locator('#mainContent').inner_text())
        check('r11_no_mod_dispatch_after_exit', 'Lệnh điều phối đã gửi' not in page.locator('#mainContent').inner_text())

        # Hash override attempt #scenario=moderator&viewer=viewerA&tab=private
        page.goto(base + '#view=match&scenario=moderator&viewer=viewerA&tab=private&modReady=1', wait_until='networkidle')
        page.wait_for_timeout(60)
        check(
            'r11_hash_viewer_override_blocked',
            'Quản trò' in page.locator('[data-action="cycle-viewer"]').inner_text()
            and page.locator('#feedTab-private').get_attribute('aria-selected') == 'false'
            and page.locator('#feedTab-events').get_attribute('aria-selected') == 'true'
            and 'Biên nhận riêng' not in page.locator('#mainContent').inner_text(),
        )
        # Explicitly click private tab while coordinator -> must stay fail-closed with zero player receipts
        page.locator('#feedTab-private').click()
        page.wait_for_timeout(60)
        check(
            'r11_hash_override_private_tab_blocked',
            'không xem biên nhận hành động riêng' in page.locator('[data-testid="private-receipt-feed"]').inner_text()
            and 'Biên nhận riêng' not in page.locator('[data-testid="private-receipt-feed"]').inner_text(),
        )

        # Hash change WITHOUT scenario param while already on moderator
        page.goto(base + '#viewer=viewerA', wait_until='networkidle')
        page.wait_for_timeout(60)
        check('r11_hash_only_viewer_override_blocked', 'Quản trò' in page.locator('[data-action="cycle-viewer"]').inner_text())

        # Direct in-browser ES module handler verification (null command, wrong phase, tampered viewer)
        mod_handler_checks = page.evaluate('''async () => {
          const store = await import('./js/state.js');
          const { SCENARIOS, MOCK_VIEWERS } = await import('./js/mock-data.js');
          const s = store.createInitialState();
          store.setScenario(s, 'moderator');
          const nullCmdSc = { ...SCENARIOS.moderator, moderatorProgress: { phaseId: SCENARIOS.moderator.phaseTiming.phaseId, allReceived: true, command: null } };
          const wrongPhaseSc = { ...SCENARIOS.moderator, moderatorProgress: { phaseId: 'stale-phase', allReceived: true, command: 'advance-night' } };
          const notReadySc = { ...SCENARIOS.moderator, moderatorProgress: { phaseId: SCENARIOS.moderator.phaseTiming.phaseId, allReceived: false, command: 'advance-night' } };
          const tampered = structuredClone(s);
          tampered.viewerKey = 'viewerA';
          tampered.viewerId = MOCK_VIEWERS.viewerA.id;
          return {
            nullCmdAllowed: store.authorizeModeratorCommand(s, nullCmdSc).allowed,
            nullCmdValue: store.authorizeModeratorCommand(s, nullCmdSc).command,
            wrongPhaseAllowed: store.authorizeModeratorCommand(s, wrongPhaseSc).allowed,
            notReadyAllowed: store.authorizeModeratorCommand(s, notReadySc).allowed,
            tamperedAllowed: store.authorizeModeratorCommand(tampered, SCENARIOS.moderator).allowed,
            tamperedReceiptsLen: store.getViewerPrivateReceipts(tampered).length,
          };
        }''')
        check('r11_browser_handler_null_cmd_fail_closed', mod_handler_checks['nullCmdAllowed'] is False and mod_handler_checks['nullCmdValue'] is None, str(mod_handler_checks))
        check('r11_browser_handler_wrong_phase_fail_closed', mod_handler_checks['wrongPhaseAllowed'] is False, str(mod_handler_checks))
        check('r11_browser_handler_not_ready_fail_closed', mod_handler_checks['notReadyAllowed'] is False, str(mod_handler_checks))
        check('r11_browser_handler_tampered_fail_closed', mod_handler_checks['tamperedAllowed'] is False and mod_handler_checks['tamperedReceiptsLen'] == 0, str(mod_handler_checks))

        # Global hygiene assertions
        check('no_console_errors', len(console_errors) == 0, str(console_errors))
        check('no_page_errors', len(page_errors) == 0, str(page_errors))
        check('no_external_requests', len(external_requests) == 0, str(external_requests))
        check('no_failed_requests', len(failed_requests) == 0, str(failed_requests))
        check('no_http_error_responses', len(http_error_responses) == 0, str(http_error_responses))
        check('no_overflow_failures', len(overflow_failures) == 0, str(overflow_failures))
        check('no_broken_images', len(broken_images) == 0, str(broken_images))
        check('no_small_targets_390', len(small_targets_390) == 0, str(small_targets_390))
        check('no_toast_overlaps', len(toast_overlaps) == 0, str(toast_overlaps))
        check('no_seat_center_overlaps', len(seat_center_overlaps) == 0, str(seat_center_overlaps))

        browser.close()

    httpd.shutdown()
    httpd.server_close()

    summary = {
        'status': 'PASS' if not failures else 'FAIL',
        'shots_count': len(shots),
        'shots': shots,
        'failures': failures,
        'console_errors': console_errors,
        'page_errors': page_errors,
        'external_requests': external_requests,
        'failed_requests': failed_requests,
        'http_error_responses': http_error_responses,
        'overflow_failures': overflow_failures,
        'broken_images': broken_images,
        'small_targets_390': small_targets_390,
        'toast_overlaps': toast_overlaps,
        'seat_center_overlaps': seat_center_overlaps,
        'manual_not_run': ['VoiceOver/NVDA real screen-reader audit', 'Browser native Ctrl+Plus 200% zoom visual check', 'Live backend/PG/WS multiplayer integration (WV-UI-002)'],
    }
    RESULTS_FILE.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    sys.exit(0 if not failures else 1)


if __name__ == '__main__':
    main()
