---
"@omnidotdev/synapse-app": patch
---

Workspace settings now link to your Omni account to rename or delete a workspace. Saving a new name or deleting a workspace from Synapse always failed, because both called an identity route that does not exist
