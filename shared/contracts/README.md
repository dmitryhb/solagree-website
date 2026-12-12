# Shared contracts

Edit contracts in Portal. Keep TypeScript independent of Nuxt and Node, and use relative imports with explicit `.ts` extensions for any TypeScript dependencies.

1. Run `node scripts/contracts.mjs sync` from Portal to regenerate `MANIFEST.json` and copy the folder to Website. The script looks for a sibling checkout. Set `SOLAGREE_PEER_REPO` to choose another checkout.
2. Commit the synced files in both repositories. Link the two PRs to each other.
3. Deploy Portal before Website.

Run `node scripts/contracts.mjs check` to verify every file against the SHA-256 manifest and compare the files, including the manifest, with a sibling checkout when available. Run `node scripts/contracts.mjs check --manifest-only` for an explicitly local check.
