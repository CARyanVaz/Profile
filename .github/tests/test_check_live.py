"""Tests for tools/check_live.py (offline: no network). Run from the repo root: python .github/tests/test_check_live.py"""
import os, sys, unittest
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tools"))
import check_live as cl

GOOD = '<link rel="canonical" href="https://vazassociates.in/about/"><script>gtag("config","G-0994VNL5VY")</script>'


class T(unittest.TestCase):
    def test_sitemap_parse(self):
        self.assertEqual(cl.sitemap_urls("<url><loc>https://a/</loc></url><loc> https://b/ </loc>"), ["https://a/", "https://b/"])

    def test_good_page(self):
        self.assertEqual(cl.check_page_html("https://vazassociates.in/about/", GOOD), [])

    def test_missing_canonical_ga_and_noindex(self):
        r = cl.check_page_html("https://vazassociates.in/x/", '<meta name="robots" content="noindex">')
        self.assertEqual([l for l, _ in r], ["FAIL", "FAIL", "FAIL"])

    def test_canonical_mismatch_warns(self):
        r = cl.check_page_html("https://vazassociates.in/y/", GOOD)
        self.assertEqual([l for l, _ in r], ["WARN"])

    def test_contact_form(self):
        self.assertEqual(cl.check_contact_form('<form id="contact-form" data-email="a@b">'), [])
        self.assertEqual(cl.check_contact_form("<form>")[0][0], "FAIL")
        self.assertEqual(cl.check_contact_form('<form id="contact-form">')[0][0], "FAIL")

    def test_ssl_levels(self):
        self.assertEqual([cl.ssl_level(d) for d in (3, 10, 40)], ["FAIL", "WARN", "PASS"])


if __name__ == "__main__":
    unittest.main()
