# Preserve source event identity through imports and corrections

A source event is identified by its account, source, and source event identifier because overlapping exports can repeat valid activity while distinct events can have identical amounts. Preserve original evidence through corrections and route changed content under an existing identity to review. Commit matching transfer legs together and link each posted import row to its ledger event so interpretation and reconciliation remain possible after a correction.

Compare retries with the original payload. Store the receipt, row outcomes, and event links in the posting transaction. Each posted row references the stable ledger event and the exact revision posted by the import. Append corrections with their reasons. The receipt opens the original revision and offers a link to the current revision when it differs. Reopen an omission resolution when a correction changes the event that supported it.

Serialize ledger writes by workspace and revalidate the approved row outcomes inside the posting transaction. A committed batch returns its saved receipt on retry, while unique source event identity independently protects against overlapping uploads.

Use private import drafts to keep a reviewed upload stable across reloads. An unposted draft expires 24 hours after its first save. Check the fixed deadline when opening or posting and direct the investor to upload again after expiry. Run local cleanup hourly to delete expired unposted drafts and their temporary data. The next run includes drafts that expired during downtime. Coordinate cleanup and posting in the database. A committed receipt retains its own evidence and handles retries independently of the draft.
