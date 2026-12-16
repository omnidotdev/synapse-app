---
"@omnidotdev/synapse-app": patch
---

Search engines now find the public pages through a sitemap and a robots.txt the app serves itself, so the map follows the site to whatever address it lives at. The page's description of itself is escaped on its way into the head, so no stray character can close the script that carries it.
