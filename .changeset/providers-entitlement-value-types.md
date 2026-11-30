---
"@omnidotdev/synapse-app": patch
---

Plan limits and features are read correctly whatever form the billing service sends them in: the billing page shows on/off features as Yes or No correctly, an explicit API key limit of 0 is respected, and an unreadable limit falls back to the free plan instead of lifting the cap.
