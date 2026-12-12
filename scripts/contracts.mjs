import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const contracts = join(root, 'shared', 'contracts')
const manifestName = 'MANIFEST.json'

const readContracts = (directory) => {
  if (!lstatSync(directory).isDirectory()) throw new Error(`Not a contracts directory: ${directory}`)

  const files = new Map()
  const visit = (path, prefix = '') => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const name = `${prefix}${entry.name}`
      const entryPath = join(path, entry.name)
      if (entry.isDirectory()) visit(entryPath, `${name}/`)
      else if (entry.isFile()) files.set(name, readFileSync(entryPath))
      else throw new Error(`Expected a regular contract file or directory: ${entryPath}`)
    }
  }
  visit(directory)
  return files
}

const createManifest = files => Object.fromEntries([...files.keys()]
  .filter(name => name !== manifestName)
  .sort()
  .map(name => [name, createHash('sha256').update(files.get(name)).digest('hex')]))

const serializeManifest = manifest => Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`)

const checkManifest = (files) => {
  const bytes = files.get(manifestName)
  if (!bytes) throw new Error(`Missing ${manifestName}`)
  const manifest = JSON.parse(bytes.toString('utf8'))
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error(`${manifestName} must contain a file-to-hash object`)
  }

  const expected = createManifest(files)
  for (const [name, hash] of Object.entries(expected)) {
    if (!Object.hasOwn(manifest, name)) throw new Error(`Unlisted contract file: ${name}`)
    if (manifest[name] !== hash) throw new Error(`Contract hash differs from ${manifestName}: ${name}`)
  }
  for (const name of Object.keys(manifest)) {
    if (!Object.hasOwn(expected, name)) throw new Error(`Unexpected ${manifestName} entry: ${name}`)
  }
  if (!bytes.equals(serializeManifest(expected))) {
    throw new Error(`Non-canonical ${manifestName}. Run node scripts/contracts.mjs sync from Portal.`)
  }
}

const findPeer = () => {
  const override = process.env.SOLAGREE_PEER_REPO
  if (override) {
    const peer = realpathSync(resolve(override))
    if (peer === root) throw new Error('SOLAGREE_PEER_REPO points to the current checkout')
    return peer
  }

  const peers = new Set()
  for (const name of ['portal', 'website']) {
    const candidate = join(dirname(root), name)
    if (!lstatSync(candidate, { throwIfNoEntry: false })) continue
    const peer = realpathSync(candidate)
    if (peer !== root) peers.add(peer)
  }
  if (peers.size > 1) throw new Error('Multiple peer checkouts found. Set SOLAGREE_PEER_REPO.')
  return peers.values().next().value
}

/** Checks contract file hashes and compares bytes with the peer when available. */
export const checkContracts = ({ manifestOnly = false } = {}) => {
  const files = readContracts(contracts)
  checkManifest(files)

  const peer = manifestOnly ? undefined : findPeer()
  if (!peer) {
    console.log(manifestOnly ? 'manifest-only' : 'peer not found, manifest-only')
    return
  }

  const peerFiles = readContracts(join(peer, 'shared', 'contracts'))
  for (const [name, bytes] of files) {
    if (!peerFiles.has(name)) throw new Error(`Peer contract file missing: ${name}`)
    if (!bytes.equals(peerFiles.get(name))) throw new Error(`Peer contract file differs: ${name}`)
  }
  for (const name of peerFiles.keys()) {
    if (!files.has(name)) throw new Error(`Unexpected peer contract file: ${name}`)
  }
  console.log(`Contracts match peer ${peer}`)
}

const syncContracts = () => {
  const peer = findPeer()
  if (!peer) throw new Error('Peer checkout not found. Set SOLAGREE_PEER_REPO.')

  const peerShared = join(peer, 'shared')
  if (!lstatSync(peerShared).isDirectory()) throw new Error(`Not a shared directory: ${peerShared}`)
  const peerContracts = join(peerShared, 'contracts')

  // Keep the staging area on the peer filesystem and serialize writers to this peer.
  const staging = join(peerShared, '.contracts-sync')
  const next = join(staging, 'next')
  const previous = join(staging, 'previous')
  mkdirSync(staging)

  let localStaging
  let backedUp = false
  let installed = false
  let keepStaging = false
  try {
    const existing = lstatSync(peerContracts, { throwIfNoEntry: false })
    if (existing && !existing.isDirectory()) throw new Error(`Not a contracts directory: ${peerContracts}`)

    const files = readContracts(contracts)
    const manifest = serializeManifest(createManifest(files))
    files.set(manifestName, manifest)

    localStaging = mkdtempSync(join(dirname(contracts), '.contracts-manifest-'))
    const stagedManifest = join(localStaging, manifestName)
    writeFileSync(stagedManifest, manifest)
    for (const [name, bytes] of files) {
      const target = join(next, name)
      mkdirSync(dirname(target), { recursive: true })
      writeFileSync(target, bytes)
    }

    if (existing) {
      renameSync(peerContracts, previous)
      backedUp = true
    }
    renameSync(next, peerContracts)
    installed = true
    renameSync(stagedManifest, join(contracts, manifestName))
  } catch (error) {
    try {
      if (installed) renameSync(peerContracts, next)
      if (backedUp) renameSync(previous, peerContracts)
    } catch (rollbackError) {
      keepStaging = true
      throw new AggregateError([error, rollbackError], `Could not restore peer contracts. Recovery files are in ${staging}.`, { cause: rollbackError })
    }
    throw error
  } finally {
    if (!keepStaging) rmSync(staging, { recursive: true, force: true })
    if (localStaging) rmSync(localStaging, { recursive: true, force: true })
  }
  console.log(`Synced contracts to ${peer}`)
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2)
  try {
    if (command === 'check' && (args.length === 0 || (args.length === 1 && args[0] === '--manifest-only'))) {
      checkContracts({ manifestOnly: args.length > 0 })
    } else if (command === 'sync' && args.length === 0) {
      syncContracts()
    } else {
      throw new Error('Usage: node scripts/contracts.mjs check [--manifest-only] | sync')
    }
  } catch (error) {
    console.error(`Contracts: ${error.message}`)
    process.exitCode = 1
  }
}
