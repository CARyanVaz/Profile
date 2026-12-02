"""Live checks of https://vazassociates.in (standard library only, read-only).
  python tools/check_live.py            daily checks: sitemap URLs return 200, sitemap, robots.txt, SSL expiry
  python tools/check_live.py --weekly   daily checks plus canonical, noindex, GA4 tag, contact form
Prints PASS / WARN / FAIL lines with a suggested correction. Exit code 1 if any FAIL.
Mobile and Core Web Vitals are not checked here (they need a PageSpeed API key; see the audit plan)."""
import re, socket, ssl, sys, time, urllib.request, urllib.error
from datetime import datetime, timezone

BASE = "https://vazassociates.in"
GA_ID = "G-0994VNL5VY"
UA = {"User-Agent": "vazassociates-live-check/1.0"}
SSL_WARN_DAYS, SSL_FAIL_DAYS = 21, 7


def fetch(url, retries=2):
    last = None
    for i in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.status, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, ""
        except Exception as e:  # network blip: retry
            last = e
            time.sleep(2)
    return 0, str(last)


def sitemap_urls(xml):
    return re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", xml)


def check_page_html(url, html):
    """Weekly page-level checks on one page's HTML. Returns list of (level, message)."""
    out = []
    m = re.search(r'<link[^>]+rel=["\']canonical["\'][^>]*>', html, re.I)
    href = re.search(r'href=["\']([^"\']+)', m.group(0)).group(1) if m else None
    if not href:
        out.append(("FAIL", f"{url}: no canonical link. Add <link rel=canonical>."))
    elif href.rstrip("/") != url.rstrip("/"):
        out.append(("WARN", f"{url}: canonical points to {href}. Confirm this is intended."))
    if re.search(r'<meta[^>]+name=["\']robots["\'][^>]*noindex', html, re.I):
        out.append(("FAIL", f"{url}: noindex on a page listed in the sitemap. Remove noindex or drop the page from the sitemap."))
    if GA_ID not in html:
        out.append(("FAIL", f"{url}: GA4 tag {GA_ID} missing. Add the standard gtag snippet."))
    return out


def check_contact_form(html):
    out = []
    if 'id="contact-form"' not in html:
        out.append(("FAIL", "contact page: form id=contact-form missing. Restore the form."))
    elif 'data-email="' not in html:
        out.append(("FAIL", "contact page: form has no data-email. Enquiries cannot be delivered."))
    return out


def ssl_days_left(host):
    ctx = ssl.create_default_context()
    with socket.create_connection((host, 443), timeout=20) as s:
        with ctx.wrap_socket(s, server_hostname=host) as t:
            exp = ssl.cert_time_to_seconds(t.getpeercert()["notAfter"])
    return int((exp - time.time()) // 86400)


def ssl_level(days):
    return "FAIL" if days < SSL_FAIL_DAYS else "WARN" if days < SSL_WARN_DAYS else "PASS"


def main(argv):
    weekly = "--weekly" in argv
    res = []
    st, xml = fetch(BASE + "/sitemap.xml")
    urls = sitemap_urls(xml) if st == 200 else []
    if st != 200 or not urls:
        res.append(("FAIL", f"sitemap.xml: status {st}, {len(urls)} URLs. Check the file is published."))
    else:
        res.append(("PASS", f"sitemap.xml reachable, {len(urls)} URLs"))
    st, txt = fetch(BASE + "/robots.txt")
    if st != 200:
        res.append(("FAIL", f"robots.txt: status {st}. Restore the file."))
    elif re.search(r"(?im)^\s*disallow:\s*/\s*$", txt):
        res.append(("FAIL", "robots.txt blocks the whole site (Disallow: /). Remove it."))
    else:
        res.append(("PASS", "robots.txt reachable, site not blocked"))
    try:
        d = ssl_days_left("vazassociates.in")
        res.append((ssl_level(d), f"SSL certificate: {d} days left" + ("" if d >= SSL_WARN_DAYS else ". Check certificate renewal in GitHub Pages settings.")))
    except Exception as e:
        res.append(("FAIL", f"SSL check failed: {e}"))
    bad = 0
    for u in urls:
        st, html = fetch(u)
        if st != 200:
            bad += 1
            res.append(("FAIL", f"{u}: status {st}. Fix or remove from the sitemap."))
        elif weekly:
            res += check_page_html(u, html)
            if u.rstrip("/").endswith("/contact"):
                res += check_contact_form(html)
    if urls and not bad:
        res.append(("PASS", f"all {len(urls)} sitemap URLs return 200"))
    for lvl in ("FAIL", "WARN", "PASS"):
        for l, m in res:
            if l == lvl:
                print(f"{l}  {m}")
    f = sum(1 for l, _ in res if l == "FAIL")
    w = sum(1 for l, _ in res if l == "WARN")
    p = sum(1 for l, _ in res if l == "PASS")
    print(f"\nLive check {'weekly' if weekly else 'daily'} {datetime.now(timezone.utc):%Y-%m-%d %H:%M} UTC: {p} passed, {w} warnings, {f} failed")
    return 1 if f else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
